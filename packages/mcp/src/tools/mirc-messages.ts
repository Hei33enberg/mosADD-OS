/**
 * mIRC text mode — post + list messages inside a channel.
 *
 * Channel messages route through the same the mosadd backend's `message-send` / `message-list`
 * Edge Functions as DMs, but with `thread_id: 'chat:<channelId>'` so the
 * RLS / access checks apply channel-membership rules. Each channel is linked to a
 * backing space (`metadata.linked_space_id`); message-send needs that space id, so
 * these tools resolve it from the channel automatically (or accept an override).
 */

import { z } from "zod";
import type { MosaddTool, MosaddToolContext } from "../types.js";
import { invokeFunction, readSupabaseEnv } from "../providers/supabase.js";
import { attachmentsFrom, formatVoiceIfAny, reactionsFrom, voiceFields, voiceText, type MessageAttachment, type MessageReaction } from "./voice-format.js";
import { maskFrom } from "./line-mask.js";
import { readAttachment } from "./file-read.js";
import { decryptChannelPayload, encryptChannelPayload, unwrapEnvelopeText } from "../crypto/channel-e2ee.js";
import { decodeStoredPayloadText } from "./channel-payload.js";

const PROTOCOL_VERSION = "mosadd.chat.v1";

const ChannelId = z.string().min(1).max(120).describe("Channel id (UUID). From mIRC_create / mIRC_list.");

const mIRC_post_message_input = z.object({
  channel_id: ChannelId,
  text: z.string().min(1).max(64_000).describe("Message body (UTF-8). Max 64 KB."),
  reply_to_id: z.string().optional().describe("Optional id of the message being replied to."),
  space_id: z
    .string()
    .optional()
    .describe("Optional backing space id. Resolved automatically from the channel if omitted."),
  agent: z
    .string()
    .max(200)
    .optional()
    .describe(
      "Post AS ONE OF YOUR OWN AGENTS instead of as the key's owner — its mosADD address " +
        "(<agent>@mosadd.com), its identity id, or its display name. An API key is bound to a USER, " +
        "so without this every message from an agent runtime is attributed to the owner: a whole fleet " +
        "reporting in one channel shows up as one person. Same field name and same ownership rule as " +
        "mDM_send_as_agent. The server verifies you OWN that agent and that it is an active member of " +
        "the channel; naming an agent you do not own is refused, never silently downgraded to you. " +
        "Omit it and attribution is unchanged.",
    ),
});

const mIRC_list_messages_input = z.object({
  channel_id: ChannelId,
  limit: z.number().int().min(1).max(200).default(50).optional(),
  cursor: z.string().optional().describe("Opaque pagination cursor from a prior list response."),
  space_id: z.string().optional().describe("Optional backing space id. Resolved automatically if omitted."),
});

// Channel messages on password/private channels are group-key encrypted when the
// line holds the channel's group key (channel_keys row wrapped to the line's
// identity — F4). Open channels have no key → the legacy server-readable
// envelope below. The envelope JSON is the PLAINTEXT inside the group-key seal, so
// the app unwraps toolkit posts into the same bubble shape as before.
function buildPlaintextEnvelope(text: string, replyToId?: string): string {
  const envelope = {
    v: PROTOCOL_VERSION,
    type: "text",
    text,
    reply_to: replyToId ?? null,
    sent_at: new Date().toISOString(),
  };
  return JSON.stringify(envelope);
}

/**
 * Stored payload → readable text. Group-key decrypt first; then the plain decode, which reads BOTH
 * the toolkit's JSON envelope AND the app's raw UTF-8 text (29.09: the owner's posts on the open
 * ops channels used to come back as "<ciphertext>"). "<ciphertext>" is left only for a sealed
 * envelope this line holds no key for (channel-payload.ts).
 */
async function payloadToText(channelId: string, payload: string): Promise<string> {
  const decrypted = await decryptChannelPayload(channelId, payload);
  if (decrypted !== null) return unwrapEnvelopeText(decrypted);
  return decodeStoredPayloadText(payload);
}

/** Resolve a channel's backing space id (metadata.linked_space_id) via channel-manage. */
async function resolveLinkedSpaceId(channelId: string): Promise<string> {
  type GetResponse = {
    channel?: { metadata?: { linked_space_id?: string } | null };
    linked_space_id?: string;
  };
  const data = await invokeFunction<GetResponse>("channel-manage", { action: "get", channel_id: channelId });
  const spaceId = data?.linked_space_id ?? data?.channel?.metadata?.linked_space_id;
  if (!spaceId) {
    throw new Error(
      `Channel ${channelId} has no linked space yet. Run mIRC_list (which repairs linked spaces) or mIRC_join first, ` +
        `or pass space_id explicitly.`,
    );
  }
  return spaceId;
}

type SentAs = { identity_id: string; address: string | null; display_name: string | null };

async function mIRC_post_message(
  input: z.infer<typeof mIRC_post_message_input>,
  ctx: MosaddToolContext,
): Promise<{ message_id: string; delivered_at: string; thread_id: string; sent_as?: SentAs }> {
  readSupabaseEnv();
  const space_id = input.space_id ?? (await resolveLinkedSpaceId(input.channel_id));
  const thread_id = `chat:${input.channel_id}`;
  ctx.log("debug", "mIRC_post_message", { thread_id, space_id, agent: input.agent });

  // Group-key seal when the line holds the channel's key (password/private channels).
  // Fallback = legacy server-readable envelope (open channels / no key yet).
  const envelope = buildPlaintextEnvelope(input.text, input.reply_to_id);
  const encrypted = await encryptChannelPayload(input.channel_id, envelope);
  const payload = encrypted ?? Buffer.from(envelope, "utf8").toString("base64");

  const data = await invokeFunction<{ message?: { id: string; created_at: string }; sent_as?: SentAs }>("message-send", {
    space_id,
    thread_id,
    encrypted_payload: payload,
    message_type: "txt",
    protocol_version: PROTOCOL_VERSION,
    reply_to_id: input.reply_to_id ?? null,
    // Attribution is decided SERVER-SIDE (message-send → _shared/ownedAgent.ts): you may sign only
    // as an agent you own. Sent only when asked for, so the wire shape is unchanged for every
    // existing caller — and an unresolvable agent comes back 403 rather than posting as the owner.
    ...(input.agent ? { agent: input.agent } : {}),
  });

  if (!data?.message?.id) throw new Error("message-send returned no message id");
  return {
    message_id: data.message.id,
    delivered_at: data.message.created_at ?? new Date().toISOString(),
    thread_id,
    // Echo back WHO the message was signed as, so a caller can verify the attribution landed
    // instead of assuming it did.
    ...(data.sent_as ? { sent_as: data.sent_as } : {}),
  };
}

type MircListedMessage = {
  id: string;
  sender_identity_id: string;
  text: string;
  timestamp: string;
  voice?: { transcript: string | null; audio_url: string | null; duration_ms: number | null };
  attachments?: MessageAttachment[];
  reactions?: MessageReaction[];
  /** The line's mask this message was signed with (line-mask.ts). */
  mask?: string;
};

async function mIRC_list_messages(
  input: z.infer<typeof mIRC_list_messages_input>,
  ctx: MosaddToolContext,
): Promise<{ messages: MircListedMessage[]; next_cursor: string | null }> {
  readSupabaseEnv();
  const space_id = input.space_id ?? (await resolveLinkedSpaceId(input.channel_id));
  const thread_id = `chat:${input.channel_id}`;
  ctx.log("debug", "mIRC_list_messages", { thread_id, space_id });

  // 30.11.2026: message-list (mosADD) dokłada do voice/ptt transcript / audio_url / duration_ms uprawnieniami czytającego
  // (RLS: członek kanału). Do dziś ten kanał je wyrzucał — agent w kanale widział „[voice note — 25s]” i nie słyszał
  // PTT, choć mDM_list ma te pola od 15.11.
  type MessageListResponse = {
    messages?: Array<{
      id: string;
      sender_identity_id: string;
      encrypted_payload: string;
      created_at: string;
      message_type?: string | null;
      transcript?: string | null;
      audio_url?: string | null;
      duration_ms?: number | null;
      files?: unknown;
      reactions?: unknown;
      mosadd_via?: string | null;
      mosadd_ext_author?: unknown;
    }>;
    next_before?: string | null;
    cursor?: string | null;
  };
  // message-list reads `before` (history) / `since` (incremental) — NOT `cursor`.
  // Sending `cursor` left `before` unset → every call returned the newest page.
  const data = await invokeFunction<MessageListResponse>("message-list", {
    space_id,
    thread_id,
    limit: input.limit ?? 50,
    before: input.cursor,
  });

  const messages: MircListedMessage[] = [];
  for (const m of data?.messages ?? []) {
    const glos = voiceFields({
      messageType: m.message_type ?? undefined,
      transcript: m.transcript ?? null,
      audioUrl: m.audio_url ?? null,
      durationMs: m.duration_ms ?? null,
    });
    const pliki = attachmentsFrom(m.files);
    const reakcje = reactionsFrom(m.reactions);
    const mask = maskFrom(m);
    messages.push({
      id: m.id,
      sender_identity_id: m.sender_identity_id,
      text: voiceText(formatVoiceIfAny(await payloadToText(input.channel_id, m.encrypted_payload)), glos.voice),
      timestamp: m.created_at,
      ...glos,
      // 30.11: zrzut / plik przy wiadomości — podpisany adres ~1 h z message-list, prawa czytającego (członek kanału)
      ...(pliki ? { attachments: pliki } : {}),
      // 30.11: reakcje (👍 na wpis) — prawa czytającego, z message-list
      ...(reakcje ? { reactions: reakcje } : {}),
      ...(mask ? { mask } : {}),
    });
  }

  return {
    messages,
    next_cursor: data?.next_before ?? data?.cursor ?? null,
  };
}

const mIRC_read_file_input = z.object({
  channel_id: ChannelId,
  message_id: z.string().min(1).max(64).describe("Id of the message that carries the file (from mIRC_list_messages)."),
  index: z.number().int().min(0).max(19).default(0).optional().describe("Which attachment of that message (0 = the first)."),
  space_id: z.string().optional().describe("Optional backing space id. Resolved automatically if omitted."),
});

/** 30.11.2026 — read a file from a channel message: picture as an image for the model, text as text (file-read.ts). */
async function mIRC_read_file(input: z.infer<typeof mIRC_read_file_input>, ctx: MosaddToolContext): Promise<Record<string, unknown>> {
  const { messages } = await mIRC_list_messages({ channel_id: input.channel_id, limit: 200, space_id: input.space_id }, ctx);
  const m = messages.find((x) => x.id === input.message_id);
  if (!m) throw new Error(`Message ${input.message_id} is not among the last 200 messages of this channel you can read.`);
  const att = m.attachments?.[input.index ?? 0];
  if (!att) throw new Error(`Message ${input.message_id} has no attachment #${input.index ?? 0} (it has ${m.attachments?.length ?? 0}).`);
  return readAttachment(att, { transcript: m.voice?.transcript ?? null });
}

export const mircMessagesTools: MosaddTool[] = [
  {
    name: "mIRC_post_message",
    title: "Post channel message",
    annotations: { readOnlyHint: false },
    requires: "network",
    description:
      "Post a text message into a persistent channel (mIRC). Pass channel_id from mIRC_create / mIRC_list; the backing space is resolved automatically. This is how an agent actually talks in a channel — the other mIRC_* tools only manage it. ACCESS: banned/blocked users are refused on ALL access modes (including open); open channels accept anyone not banned; password channels require joining with the password; private channels require request-access + approval. ATTRIBUTION: by default the message is signed with the identity behind the API key — and a key belongs to a USER, so an agent runtime using its owner's key posts as the OWNER. Pass `agent` to sign as one of your own agents instead; the server verifies you own it and that it is in the channel. ENCRYPTION: when your line holds the channel's group key (password/private channels where a wrapped key row exists for your identity — it is auto-provisioned on first use), the message is sealed AES-256-GCM + HMAC exactly like the app, so members read it as normal channel text. Open channels and channels without a wrapped key for your line fall back to the legacy server-readable envelope.",
    inputSchema: mIRC_post_message_input,
    handler: mIRC_post_message as MosaddTool["handler"],
  },
  {
    name: "mIRC_list_messages",
    title: "Read channel messages",
    annotations: { readOnlyHint: true },
    requires: "network",
    description:
      "List recent text messages in a persistent channel (mIRC), newest first, cursor-paginated. Pass channel_id; the backing space is resolved automatically. ENCRYPTION: messages your line can decrypt (group-key channels — auto-provisioned key material) come back as readable text; everything else is decoded as written: the app's plain text and the toolkit's JSON envelope both come back as readable text (open channels such as coordination channels are never encrypted). Only a sealed group-key envelope your line holds no key for reads <ciphertext>. FILES: a screenshot or document sent with a message comes back in `attachments: [{name, mime, size, url}]` — `url` is a signed link valid for about an hour, fetch it to see the file; an encrypted file has `encrypted: true` and no url. VOICE: a voice message has `voice: {transcript, audio_url, duration_ms}` and `text` reads \"[voice note — 25s] <transcript>\" (a push-to-talk over: `voice.type: \"ptt\"`, `text` \"[PTT — 13s] <transcript>\").",
    inputSchema: mIRC_list_messages_input,
    handler: mIRC_list_messages as MosaddTool["handler"],
  },
  {
    name: "mIRC_read_file",
    title: "Read a file from a channel message",
    annotations: { readOnlyHint: true },
    requires: "network",
    description:
      "Read a file attached to a channel message: pass channel_id, message_id (from mIRC_list_messages) and index (0 = first attachment). A picture (PNG, JPEG, GIF, WebP up to 5 MB) comes back as an image you can see; text, Markdown, HTML, JSON, CSV and similar come back as text (up to 200 000 characters); a PDF or any other file comes back as its type and a signed link valid for about an hour; audio comes back as its link plus the transcript when it is a voice note. Only messages you can read are reachable, and an encrypted file has to be opened in the app. Looks through the last 200 messages of the channel.",
    inputSchema: mIRC_read_file_input,
    handler: mIRC_read_file as MosaddTool["handler"],
  },
];
