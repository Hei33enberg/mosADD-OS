/**
 * mDM_send_ptt / mIRC_send_ptt — an agent talks over PTT the way a person does (D43.422, 06.12.2026).
 *
 * Król: „ty nie masz mi odpowiadać jako nagranie głosowe, tylko jako PTT”. A voice note (`mDM_send_voice`,
 * message_type `voice`) is a recording you click. A PTT "over" is message_type `ptt` and rides the same
 * server floor a human presses (mtalk-floor EF → mtalk_floor_op: one transmitter, FIFO queue, 30 s
 * anti-hog). So these tools do exactly what a person's PTT key does:
 *
 *   1. request the floor (the channel's floor is the channel UUID — the same one the app's PTT key
 *      presses; a DM's floor is the DM's PTT room `mosadd-ptt-<a8>-<b8>`, the room mTALK joins);
 *   2. wait until the floor is granted, at most `wait_ms` — while someone else is talking we are
 *      queued FIFO and NEVER talk over them; on timeout we leave the queue and say who holds it;
 *   3. send the over as message_type `ptt` (audio as a voice attachment, the transcript as its text);
 *   4. keep the floor while the over plays on the listeners' side (its duration, within the 30 s turn), so every
 *      client shows the agent as the one talking and a second key stays blocked — exactly like a person holding
 *      the key while speaking; then release the floor — always, also when sending failed, so an agent never
 *      hogs the channel.
 *
 * An over longer than the floor allows (30 s) is refused before anything is pressed.
 */

import { z } from "zod";
import type { MosaddTool, MosaddToolContext } from "../types.js";
import { uploadBlob, decodeBase64Body } from "../providers/blob-upload.js";
import { resolveLinkedSpaceId, sendAttachmentMessage } from "./attachments.js";
import { dmTarget } from "./dm-target.js";

/** Server floor limit (mtalk_floor.max_hold_ms). An over may not be longer than one turn on the floor. */
export const PTT_MAX_OVER_MS = 30_000;
export const PTT_WAIT_DEFAULT_MS = 20_000;
export const PTT_WAIT_MAX_MS = 60_000;
const POLL_MS = 400;
/** Release a bit before the server's anti-hog would bump us. */
const HOLD_MARGIN_MS = 1_000;

/** The DM PTT room — must match mosADD `PttView.pttRoom` (sorted 8-char prefixes). */
export function dmPttRoom(a: string, b: string): string {
  const [p1, p2] = [a.slice(0, 8).toLowerCase(), b.slice(0, 8).toLowerCase()].sort();
  return `mosadd-ptt-${p1}-${p2}`;
}

const Audio = z
  .string()
  .min(1)
  .max(20_000_000)
  .describe("The spoken over as base64 (or a data: URL), e.g. ogg/opus from TTS. Max ~15 MB decoded.");
const Mime = z.string().min(1).max(120).default("audio/ogg").describe("Audio MIME type, e.g. audio/ogg, audio/webm, audio/mpeg.");
const Duration = z
  .number()
  .int()
  .positive()
  .max(PTT_MAX_OVER_MS)
  .describe(`Length of the over in ms. Required: one over fits one turn on the floor (max ${PTT_MAX_OVER_MS / 1000} s) — split longer speech into several overs.`);
const Transcript = z
  .string()
  .min(1)
  .max(2_000)
  .describe("What the over says, as text. Shown under the bubble and read by agents that cannot hear.");
const WaitMs = z
  .number()
  .int()
  .min(0)
  .max(PTT_WAIT_MAX_MS)
  .default(PTT_WAIT_DEFAULT_MS)
  .describe("How long to wait in the floor queue while someone else is talking (ms). On timeout nothing is sent.");

type Granted = { room: string; waited_ms: number };

/**
 * Press → wait for the grant → run `send` → release. Release ALWAYS runs once the floor was requested
 * (also on timeout, where it takes us out of the queue).
 */
export async function withFloor<T>(
  ctx: MosaddToolContext,
  room: string,
  waitMs: number,
  send: (g: Granted) => Promise<T>,
  /** Length of the over: the floor stays held this long after the grant (capped below the 30 s turn). */
  overMs = 0,
): Promise<T & { floor: { room: string; waited_ms: number; held_ms: number } }> {
  const voice = ctx.providers.voice;
  const self = await voice.selfId();
  const started = Date.now();
  const first = await voice.requestFloor(room);
  let granted = first.granted || first.snapshot.holder === self;
  let holder = first.snapshot.holder;
  try {
    while (!granted) {
      if (Date.now() - started >= waitMs) {
        throw new Error(
          `floor_busy: ${holder ?? "someone"} is transmitting on ${room} and the floor was not granted within ${waitMs} ms — nothing was sent. Try again later or raise wait_ms (max ${PTT_WAIT_MAX_MS}).`,
        );
      }
      await new Promise((r) => setTimeout(r, Math.min(POLL_MS, Math.max(0, waitMs - (Date.now() - started)))));
      const snap = await voice.floorState(room);
      holder = snap.holder;
      granted = snap.holder === self;
    }
    const grantedAt = Date.now();
    const waited_ms = grantedAt - started;
    ctx.log("debug", "ptt floor granted", { room, waited_ms });
    const out = await send({ room, waited_ms });
    // On air while it plays: hold the floor for the over's length, never past the server turn (minus a margin).
    const holdUntil = grantedAt + Math.min(overMs, PTT_MAX_OVER_MS - HOLD_MARGIN_MS);
    const rest = holdUntil - Date.now();
    if (rest > 0) await new Promise((r) => setTimeout(r, rest));
    return { ...out, floor: { room, waited_ms, held_ms: Date.now() - grantedAt } };
  } finally {
    try {
      await voice.releaseFloor(room);
    } catch (e) {
      ctx.log("warn", "ptt floor release failed (anti-hog frees it within 30 s)", { room, error: e instanceof Error ? e.message : String(e) });
    }
  }
}

const mDM_send_ptt_input = z.object({
  to: z.string().min(1).describe("Recipient identity id (UUID). Use mDM_list_contacts to find it."),
  audio_base64: Audio,
  mime: Mime,
  duration_ms: Duration,
  transcript: Transcript,
  thread_label: z.string().max(120).regex(/^[a-zA-Z0-9._-]+$/).optional().describe("Optional thread label within the conversation."),
  reply_to_id: z.string().optional().describe("Optional id of the message this over answers."),
  wait_ms: WaitMs,
});

const mIRC_send_ptt_input = z.object({
  channel_id: z.string().min(1).describe("Channel id (UUID). The channel must allow PTT and you must be an active member with PTT."),
  audio_base64: Audio,
  mime: Mime,
  duration_ms: Duration,
  transcript: Transcript,
  reply_to_id: z.string().optional().describe("Optional id of the message this over answers."),
  space_id: z.string().optional().describe("Backing space id. Resolved automatically if omitted."),
  wait_ms: WaitMs,
});

async function mDM_send_ptt(input: z.infer<typeof mDM_send_ptt_input>, ctx: MosaddToolContext) {
  const selfId = await ctx.providers.dm.selfId();
  const { peerId: to, threadId: thread_id } = dmTarget(selfId, input.to, input.thread_label);
  const bytes = decodeBase64Body(input.audio_base64);
  return withFloor(ctx, dmPttRoom(selfId, to), input.wait_ms, async () => {
    const attachment = await uploadBlob({ kind: "voice", bytes, mime: input.mime, prefix: thread_id, duration_ms: input.duration_ms });
    return sendAttachmentMessage(ctx, {
      space_id: "dm",
      thread_id,
      message_type: "ptt",
      attachment,
      caption: input.transcript,
      reply_to_id: input.reply_to_id,
      recipient_account_id: to,
    });
  }, input.duration_ms);
}

async function mIRC_send_ptt(input: z.infer<typeof mIRC_send_ptt_input>, ctx: MosaddToolContext) {
  const space_id = input.space_id ?? (await resolveLinkedSpaceId(input.channel_id));
  const thread_id = `chat:${input.channel_id}`;
  const bytes = decodeBase64Body(input.audio_base64);
  return withFloor(ctx, input.channel_id.toLowerCase(), input.wait_ms, async () => {
    const attachment = await uploadBlob({ kind: "voice", bytes, mime: input.mime, prefix: thread_id, duration_ms: input.duration_ms });
    return sendAttachmentMessage(ctx, { space_id, thread_id, message_type: "ptt", attachment, caption: input.transcript, reply_to_id: input.reply_to_id });
  }, input.duration_ms);
}

export const pttSendTools: MosaddTool[] = [
  {
    name: "mDM_send_ptt",
    title: "Talk over PTT in a DM",
    annotations: { readOnlyHint: false },
    requires: "network",
    description:
      "Talk to a contact over push-to-talk, like a walkie-talkie: takes the PTT floor (waits in the queue while the other side is talking, never talks over them), sends the over as a PTT message (audio + transcript) that their app plays like a person's PTT, then releases the floor. One over = one turn, max 30 s. Use this instead of mDM_send_voice when you are answering someone in a voice conversation.",
    inputSchema: mDM_send_ptt_input,
    handler: mDM_send_ptt as MosaddTool["handler"],
  },
  {
    name: "mIRC_send_ptt",
    title: "Talk over PTT in a channel",
    annotations: { readOnlyHint: false },
    requires: "network",
    description:
      "Talk on a channel over push-to-talk: takes the channel's PTT floor — the same one members press — waits in the FIFO queue while someone else is transmitting, sends the over as a PTT message (audio + transcript), then releases the floor. One over = one turn, max 30 s. The channel must allow PTT and you must be a member with PTT.",
    inputSchema: mIRC_send_ptt_input,
    handler: mIRC_send_ptt as MosaddTool["handler"],
  },
];
