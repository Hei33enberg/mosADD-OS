/**
 * LOCK "NO ENCRYPTION WITH THE FLEET" (29.09.2026, owner decision 28.09: no encryption on agent-line
 * conversations, in any channel or identity).
 *
 * Two rules of the MCP gateway, both measured as broken on 28–29.09:
 *
 *   c1 — CHANNEL DECODER. Open channels have no group key. The app stores channel text
 *        as bare UTF-8 in base64 (apps/web ircApi.ts `encodePayload`). The old decoder
 *        (`mirc-messages.ts` / `mroom-messages.ts` `unpackPayload`) knew only the JSON envelope, so
 *        EVERY post of the owner read as "<ciphertext>" for the agent lines.
 *        Now: plain text = text. "<ciphertext>" stays only for a real group-key envelope
 *        {iv,ciphertext,hmac} the line holds no key for (and for bytes that are not UTF-8).
 *
 *   b1 — mDM_send TO THE FLEET IN THE CLEAR. When either side is an agent line OR it is a note to self
 *        (to === selfId), the send takes the plain path: encrypted:false, reason:"fleet_plaintext".
 *        Person↔person stays E2EE, unchanged (X3DH + Double Ratchet envelope).
 *
 * Every lock was checked red before the fix (alpha.54 code) and under sabotage after the fix.
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { DmProvider, DmListArgs, DmListResult, DmSendResult } from "@mosadd/providers";
import type { MosaddTool, MosaddToolContext } from "../types.js";
import type { DmSendArgsExt } from "../providers/supabase-dm.js";

// ---- message-list / channel-manage stand-in (the only EFs the list tools call) ----

type StoredRow = { id: string; sender_identity_id: string; encrypted_payload: string; created_at: string };
let storedRows: StoredRow[] = [];
/** channel id → the line holds that channel's group key and opens these payloads */
let groupKeyOpens: (channelId: string, payload: string) => string | null = () => null;

vi.mock("../providers/supabase.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../providers/supabase.js")>()),
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  invokeFunction: async (fn: string) => {
    if (fn === "message-list") return { messages: storedRows, next_before: null };
    throw new Error(`unexpected edge function ${fn}`);
  },
}));

vi.mock("../crypto/channel-e2ee.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../crypto/channel-e2ee.js")>()),
  decryptChannelPayload: async (channelId: string, payload: string) => groupKeyOpens(channelId, payload),
  encryptChannelPayload: async () => null,
}));

const { mircMessagesTools } = await import("../tools/mirc-messages.js");
const { mroomMessagesTools } = await import("../tools/mroom-messages.js");
const { mdmTools } = await import("../tools/mdm.js");
const { defaultProviders } = await import("../server.js");
const { InMemoryVoiceProvider } = await import("../providers/memory-voice.js");
const { SeededMdmKeyStore, serializePublicBundle, isE2eeEnvelope, decryptFromPeer } = await import(
  "../crypto/mdm-session.js"
);

const handler = (list: readonly MosaddTool[], name: string) => {
  const t = list.find((x) => x.name === name);
  if (!t) throw new Error(`tool ${name} not registered`);
  return t.handler;
};
const noopLog: MosaddToolContext["log"] = () => {};
const listCtx = { log: noopLog } as unknown as MosaddToolContext;

/** Exactly what the app stores for a channel post: base64 of the UTF-8 bytes (ircApi encodePayload). */
const appEncode = (text: string) => Buffer.from(new TextEncoder().encode(text)).toString("base64");
const b64json = (obj: unknown) => Buffer.from(JSON.stringify(obj), "utf8").toString("base64");

const CHANNEL = "00000000-0000-4000-8000-000000000001";
const OWNER = "owner-identity";
const LINE = "agent-line-identity";
const PEER = "peer-human-identity";
// Synthetic (the repo is public — no real message goes into a fixture): Polish
// diacritics, an em dash, an @mention, a newline and an emoji, like a real owner post.
const OWNER_TEXT = "Zażółć gęślą jaźń — spotkanie o 9:00 🦞\n@all proszę o potwierdzenie";

type ListOut = { messages: Array<{ id: string; text: string }> };

async function readChannel(rows: Array<[string, string]>): Promise<string[]> {
  storedRows = rows.map(([id, payload], i) => ({
    id,
    sender_identity_id: OWNER,
    encrypted_payload: payload,
    created_at: new Date(i * 1000).toISOString(),
  }));
  const out = (await handler(mircMessagesTools, "mIRC_list_messages")(
    { channel_id: CHANNEL, space_id: "space-1", limit: 50 },
    listCtx,
  )) as ListOut;
  return out.messages.map((m) => m.text);
}

describe("c1 — channel decoder: the owner's text reads as text, <ciphertext> only for a sealed envelope", () => {
  beforeEach(() => {
    storedRows = [];
    groupKeyOpens = () => null;
  });

  it("an owner post from the app (bare UTF-8 in base64) on an open channel → readable text, not <ciphertext>", async () => {
    const texts = await readChannel([
      ["msg-1", appEncode(OWNER_TEXT)],
      ["msg-2", appEncode("@all please confirm")],
    ]);
    expect(texts).toEqual([OWNER_TEXT, "@all please confirm"]);
    expect(texts).not.toContain("<ciphertext>");
  });

  it("a mosadd.chat.v1 envelope from the tool (agent lines) → its text, as before", async () => {
    const texts = await readChannel([
      ["line-1", b64json({ v: "mosadd.chat.v1", type: "text", text: "line report", reply_to: null })],
    ]);
    expect(texts).toEqual(["line report"]);
  });

  it("a group-key envelope {iv,ciphertext,hmac} WITHOUT the key → <ciphertext> stays", async () => {
    const texts = await readChannel([["sealed", b64json({ iv: "AAAAAAAAAAAAAAAA", ciphertext: "c2VhbGVk", hmac: "aG1hYw==" })]]);
    expect(texts).toEqual(["<ciphertext>"]);
  });

  it("a group-key envelope, the line HAS the key → decrypted text (path unchanged)", async () => {
    const sealed = b64json({ iv: "AAAAAAAAAAAAAAAA", ciphertext: "c2VhbGVk", hmac: "aG1hYw==" });
    groupKeyOpens = (_c, p) => (p === sealed ? JSON.stringify({ v: "mosadd.chat.v1", type: "text", text: "from the key" }) : null);
    expect(await readChannel([["sealed", sealed]])).toEqual(["from the key"]);
  });

  it("an mDM ratchet envelope (v: mosadd.e2ee.*) pasted into a channel → <ciphertext>", async () => {
    const texts = await readChannel([["e2ee", b64json({ v: "mosadd.e2ee.v2", dh: "x", n: 0, ct: "y" })]]);
    expect(texts).toEqual(["<ciphertext>"]);
  });

  it("non-UTF-8 bytes → <ciphertext> (these are not words)", async () => {
    const texts = await readChannel([["bin", Buffer.from([0xff, 0xfe, 0x00, 0x81, 0xc3]).toString("base64")]]);
    expect(texts).toEqual(["<ciphertext>"]);
  });

  it("voice {audio, mime, dur} → voice note marker (formatVoiceIfAny unchanged)", async () => {
    const texts = await readChannel([["voice", b64json({ audio: "A".repeat(2000), mime: "audio/webm", dur: 4200 })]]);
    expect(texts).toEqual(["[voice note — 4s]"]);
  });

  it("mROOM: the same rule — text from the app reads as text", async () => {
    storedRows = [{ id: "r1", sender_identity_id: OWNER, encrypted_payload: appEncode(OWNER_TEXT), created_at: new Date(0).toISOString() }];
    const out = (await handler(mroomMessagesTools, "mROOM_list_messages")({ room_id: "room-1" }, listCtx)) as ListOut;
    expect(out.messages.map((m) => m.text)).toEqual([OWNER_TEXT]);
  });
});

// ---- b1: mDM_send — an in-memory backend shaped like message-send / identities / prekeys ----

type Row = { senderId: string; to: string; threadId: string; payload: Uint8Array; messageType: string };

class Backend {
  readonly rows: Row[] = [];
  readonly bundles = new Map<string, Uint8Array>();
  readonly kinds = new Map<string, string>();
}

class Lane implements DmProvider {
  constructor(private readonly b: Backend, private readonly me: string) {}
  async selfId() { return this.me; }
  async selfKind() { return this.b.kinds.get(this.me) ?? null; }
  async peerKind(id: string) { return this.b.kinds.get(id) ?? null; }
  async send(args: DmSendArgsExt): Promise<DmSendResult> {
    this.b.rows.push({ senderId: this.me, to: args.to, threadId: args.threadId, payload: args.payload, messageType: args.messageType ?? "text" });
    return { id: `m${this.b.rows.length}`, deliveredAt: new Date(0).toISOString() };
  }
  async list(_args: DmListArgs): Promise<DmListResult> { return { messages: [], nextCursor: null }; }
  async publishPrekeyBundle(bundle: Uint8Array) { this.b.bundles.set(this.me, bundle); }
  async fetchPrekeyBundle(peerId: string) { return this.b.bundles.get(peerId) ?? null; }
}

const KEY = "mosadd_sk_live_0123456789abcdef0123456789abcdef";
const gatewayRequest = (b: Backend, me: string): MosaddToolContext => ({
  options: { mode: "cloud", hubUrl: "https://mcp.mosadd.com", apiKey: KEY },
  providers: defaultProviders({ dm: new Lane(b, me), voice: new InMemoryVoiceProvider(me) }, { mdmSecret: KEY }),
  log: noopLog,
});

/** A person with the app: kind human, prekey bundle published by the app at login. */
async function person(b: Backend, id: string, seedByte: number) {
  const keys = new SeededMdmKeyStore(new Uint8Array(32).fill(seedByte));
  b.bundles.set(id, serializePublicBundle(await keys.getOwnMaterial()));
  b.kinds.set(id, "human");
  return keys;
}

type SendOut = { encrypted: boolean; reason?: string; mode: string };
const send = (b: Backend, from: string, to: string, text: string) =>
  handler(mdmTools, "mDM_send")({ to, text }, gatewayRequest(b, from)) as Promise<SendOut>;
const plain = (row: Row) => new TextDecoder().decode(row.payload);

describe("b1 — mDM_send: with fleet lines and with the owner always in the clear, person↔person E2EE", () => {
  it("agent line → owner: encrypted:false, reason fleet_plaintext, the owner reads bare text", async () => {
    const b = new Backend();
    b.kinds.set(LINE, "agent");
    await person(b, OWNER, 7);
    const s = await send(b, LINE, OWNER, "report");
    expect(s).toMatchObject({ encrypted: false, reason: "fleet_plaintext" });
    expect(b.rows.at(-1)!.messageType).toBe("txt");
    expect(plain(b.rows.at(-1)!)).toBe("report");
  });

  it("owner (a person's key) → agent line: in the clear, even though the line has an old bundle", async () => {
    const b = new Backend();
    b.kinds.set(LINE, "agent");
    await person(b, OWNER, 7);
    b.bundles.set(LINE, serializePublicBundle(await new SeededMdmKeyStore(new Uint8Array(32).fill(9)).getOwnMaterial()));
    const s = await send(b, OWNER, LINE, "instruction");
    expect(s).toMatchObject({ encrypted: false, reason: "fleet_plaintext" });
    expect(plain(b.rows.at(-1)!)).toBe("instruction");
  });

  it("the owner writes to SELF (to === selfId) through MCP: in the clear — zero envelopes in the own thread", async () => {
    const b = new Backend();
    await person(b, OWNER, 7);
    const s = await send(b, OWNER, OWNER, "note to self");
    expect(s).toMatchObject({ encrypted: false, reason: "fleet_plaintext" });
    const row = b.rows.at(-1)!;
    expect(row.threadId).toBe(`dm:${OWNER}:${OWNER}`);
    expect(isE2eeEnvelope(row.payload)).toBe(false);
    expect(plain(row)).toBe("note to self");
  });

  it("person → person: E2EE stays — ratchet envelope, text not visible, the recipient opens it", async () => {
    const b = new Backend();
    await person(b, OWNER, 7);
    const peerKeys = await person(b, PEER, 5);
    const s = await send(b, OWNER, PEER, "secret");
    expect(s).toMatchObject({ encrypted: true, mode: "e2ee" });
    expect(s.reason).not.toBe("fleet_plaintext");
    const row = b.rows.at(-1)!;
    expect(isE2eeEnvelope(row.payload)).toBe(true);
    expect(plain(row)).not.toContain("secret");
    expect(new TextDecoder().decode(await decryptFromPeer(peerKeys, OWNER, row.payload))).toBe("secret");
  });

  it("tool descriptions: mDM_send_unencrypted is not 'DEPRECATED / prefer mDM_send', both say: fleet always in the clear", () => {
    const d = (n: string) => mdmTools.find((t) => t.name === n)!.description;
    expect(d("mDM_send_unencrypted")).not.toMatch(/DEPRECATED|Prefer mDM_send|Will be removed/i);
    for (const n of ["mDM_send", "mDM_send_unencrypted"]) {
      expect(d(n)).toMatch(/Conversations with fleet lines and with the [A-Za-z ]+: ALWAYS in the clear/);
    }
  });
});
