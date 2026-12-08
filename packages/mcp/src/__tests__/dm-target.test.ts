/**
 * `to` = A THREAD ID (incident 2026-12-08 12:09Z).
 *
 * An agent passed a DM thread id as `to` (`mDM_send_unencrypted({ to: "dm:<a>:<b>" })`). The tool sorted the two
 * strings into `dm:<self>:dm:<a>:<b>`, wrote there and answered "delivered" — nobody saw the message.
 * Locked here, on the real tool handlers (send, send_unencrypted, list, send_file, send_ptt, voice_note):
 *   (a) `to` = a DM thread the caller is part of → the message goes to THAT thread, `to` on the wire = the other party;
 *   (b) a DM thread the caller is not part of → refused, nothing sent;
 *   (c) a malformed DM thread / a channel thread → refused with a readable reason, nothing sent;
 *   regression: `to` = an identity id builds the same thread as before.
 *
 * SABOTAGE (2026-12-08): dm-target.ts `if (!/^dm:/i.test(raw))` → `if (true)` (no thread resolution) = 8 red: (a), (b),
 * (c); drop the party check (`me !== al && me !== bl`) = 2 red: (b); drop the channel guard = 2 red: (c).
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { DmProvider, DmListArgs, DmListResult, DmSendResult } from "@mosadd/providers";
import type { MosaddTool, MosaddToolContext } from "../types.js";
import type { DmSendArgsExt } from "../providers/supabase-dm.js";

const sentEf: Array<{ fn: string; body: Record<string, unknown> }> = [];
vi.mock("../providers/supabase.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../providers/supabase.js")>()),
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  invokeFunction: async (fn: string, body: Record<string, unknown>) => {
    if (fn === "message-send") {
      sentEf.push({ fn, body });
      return { message: { id: `m-${sentEf.length}`, created_at: "2026-12-08T13:00:00Z" } };
    }
    throw new Error(`unexpected edge function ${fn}`);
  },
}));
vi.mock("../providers/blob-upload.js", () => ({
  decodeBase64Body: (s: string) => Buffer.from(s, "base64"),
  uploadBlob: async (a: { kind: string; mime: string; prefix: string }) => ({
    kind: a.kind, bucket: "voice-messages", path: `uid/${a.prefix}/x`, mime: a.mime, duration_ms: null, key_ref: null,
  }),
}));

const { dmTarget, dmThreadId } = await import("../tools/dm-target.js");
const { mdmTools } = await import("../tools/mdm.js");
const { attachmentTools } = await import("../tools/attachments.js");
const { pttSendTools } = await import("../tools/ptt-send.js");
const { mdmVoiceTools } = await import("../tools/mdm-voice.js");
const { defaultProviders } = await import("../server.js");
const { InMemoryVoiceProvider } = await import("../providers/memory-voice.js");

// Ids shaped like production (UUIDs). LINE sorts AFTER "dm:" ("e…" > "d…"), OWNER before it.
const LINE = "e1a3a2de-a56d-40d9-a200-8a8d06a2102c";
const OWNER = "4cd1894d-b878-4fe4-b221-084419f7d225";
const OTHER = "69c67548-a989-4a58-a2ad-27810caa6ad4";
const THREAD = `dm:${[LINE, OWNER].sort().join(":")}`;

type Row = { to: string; threadId: string; listed?: boolean };
let rows: Row[] = [];
let listed: string[] = [];

class Lane implements DmProvider {
  constructor(private readonly me: string) {}
  async selfId() { return this.me; }
  async selfKind() { return this.me === LINE ? "agent" : "human"; }
  async peerKind() { return "human"; }
  async send(args: DmSendArgsExt): Promise<DmSendResult> {
    rows.push({ to: args.to, threadId: args.threadId });
    return { id: `m${rows.length}`, deliveredAt: new Date(0).toISOString() };
  }
  async list(args: DmListArgs): Promise<DmListResult> { listed.push(args.threadId); return { messages: [], nextCursor: null }; }
  async publishPrekeyBundle() {}
  async fetchPrekeyBundle() { return null; }
}
const KEY = "mosadd_sk_live_0123456789abcdef0123456789abcdef";
const ctxAs = (me: string): MosaddToolContext => ({
  options: { mode: "cloud", hubUrl: "https://mcp.mosadd.com", apiKey: KEY },
  providers: defaultProviders({ dm: new Lane(me), voice: new InMemoryVoiceProvider(me) }, { mdmSecret: KEY }),
  log: () => {},
});
const run = (list: readonly MosaddTool[], name: string, input: Record<string, unknown>, me = LINE) => {
  const t = list.find((x) => x.name === name);
  if (!t) throw new Error(`tool ${name} not registered`);
  return t.handler((t.inputSchema as { parse: (x: unknown) => unknown }).parse(input), ctxAs(me)) as Promise<Record<string, unknown>>;
};
const b64 = Buffer.from("OggS").toString("base64");

beforeEach(() => { rows = []; listed = []; sentEf.length = 0; });

describe("dmTarget — the rule", () => {
  it("(a) a thread you are part of → its other party and that very thread (own label kept, explicit label wins)", () => {
    expect(dmTarget(LINE, THREAD)).toEqual({ peerId: OWNER, threadId: THREAD, fromThread: true });
    expect(dmTarget(OWNER, THREAD).peerId).toBe(LINE);
    expect(dmTarget(LINE, `${THREAD}:thread:${OTHER}`).threadId).toBe(`${THREAD}:thread:${OTHER}`);
    expect(dmTarget(LINE, `${THREAD}:asap`, "nbn-lp").threadId).toBe(`${THREAD}:nbn-lp`);
    expect(dmTarget(LINE, `dm:${LINE}:${LINE}`)).toMatchObject({ peerId: LINE, fromThread: true });
  });
  it("(b) a thread you are not part of → DM_THREAD_NOT_YOURS", () => {
    expect(() => dmTarget(LINE, `dm:${[OWNER, OTHER].sort().join(":")}`)).toThrow(/DM_THREAD_NOT_YOURS/);
  });
  it("(c) malformed dm thread / channel thread → readable refusal naming the next tool", () => {
    for (const bad of [`dm:${LINE}`, `dm:${LINE}:dm:${OWNER}:${LINE}`, "dm:self", `dm:${LINE}:${OWNER}:dm`]) {
      expect(() => dmTarget(LINE, bad), bad).toThrow(/DM_RECIPIENT_NOT_IDENTITY[\s\S]*mDM_list_contacts/);
    }
    expect(() => dmTarget(LINE, `chat:${OTHER}`)).toThrow(/DM_RECIPIENT_IS_A_CHANNEL[\s\S]*mIRC_post_message/);
  });
  it("regression: an identity id builds the same sorted thread as before (other lanes' ids untouched)", () => {
    expect(dmTarget(LINE, OWNER)).toEqual({ peerId: OWNER, threadId: dmThreadId(LINE, OWNER), fromThread: false });
    expect(dmTarget("alice", "bob", "work").threadId).toBe("dm:alice:bob:work");
  });
});

describe("the real mDM tools", () => {
  it("(a) mDM_send_unencrypted to = thread → that thread, `to` on the wire = the owner, result names the thread", async () => {
    const out = await run(mdmTools, "mDM_send_unencrypted", { to: THREAD, text: "report" });
    expect(rows).toEqual([{ to: OWNER, threadId: THREAD }]);
    expect(out.thread_id).toBe(THREAD);
    expect(rows.some((r) => r.threadId.slice(3).includes("dm:"))).toBe(false);
  });

  it("(a) mDM_send (fleet plain lane) and mDM_list / mDM_read_file thread resolve the same way", async () => {
    const out = await run(mdmTools, "mDM_send", { to: THREAD, text: "report", thread_label: "nbn-lp" });
    expect(rows).toEqual([{ to: OWNER, threadId: `${THREAD}:nbn-lp` }]);
    expect(out.thread_id).toBe(`${THREAD}:nbn-lp`);
    await run(mdmTools, "mDM_list", { contact_id: THREAD });
    expect(listed).toEqual([THREAD]);
  });

  it("(a) mDM_send_file, mDM_send_ptt, mDM_voice_note: recipient_account_id / to = the owner, thread = that thread", async () => {
    await run(attachmentTools, "mDM_send_file", { to: THREAD, file_base64: b64, filename: "a.txt", mime: "text/plain" });
    await run(pttSendTools, "mDM_send_ptt", { to: THREAD, audio_base64: b64, duration_ms: 200, transcript: "odbiór" });
    expect(sentEf.map((s) => [s.body.thread_id, s.body.recipient_account_id])).toEqual([[THREAD, OWNER], [THREAD, OWNER]]);
    await run(mdmVoiceTools, "mDM_voice_note", { to: THREAD, audio_url: "https://example.test/a.ogg" });
    expect(rows).toEqual([{ to: OWNER, threadId: THREAD }]);
  });

  it("(b) a thread you are not part of → the tool throws, nothing is sent anywhere", async () => {
    const foreign = `dm:${[OWNER, OTHER].sort().join(":")}`;
    await expect(run(mdmTools, "mDM_send_unencrypted", { to: foreign, text: "x" })).rejects.toThrow(/DM_THREAD_NOT_YOURS/);
    await expect(run(mdmTools, "mDM_send", { to: foreign, text: "x" })).rejects.toThrow(/DM_THREAD_NOT_YOURS/);
    await expect(run(attachmentTools, "mDM_send_file", { to: foreign, file_base64: b64, filename: "a", mime: "text/plain" })).rejects.toThrow(/DM_THREAD_NOT_YOURS/);
    expect(rows).toEqual([]);
    expect(sentEf).toEqual([]);
  });

  it("(c) the 12:09Z shape and a channel id → refused, nothing sent", async () => {
    await expect(run(mdmTools, "mDM_send_unencrypted", { to: `dm:${LINE}:dm:${OWNER}:${LINE}`, text: "x" })).rejects.toThrow(/DM_RECIPIENT_NOT_IDENTITY/);
    await expect(run(mdmTools, "mDM_send_unencrypted", { to: `chat:${OTHER}`, text: "x" })).rejects.toThrow(/mIRC_post_message/);
    expect(rows).toEqual([]);
  });

  it("regression: to = identity id → the sorted pair thread, exactly as before", async () => {
    const out = await run(mdmTools, "mDM_send_unencrypted", { to: OWNER, text: "x" });
    expect(rows).toEqual([{ to: OWNER, threadId: THREAD }]);
    expect(out.thread_id).toBe(THREAD);
  });
});
