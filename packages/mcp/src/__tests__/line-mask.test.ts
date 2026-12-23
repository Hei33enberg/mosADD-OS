/**
 * Line masks: the gateway names the mask, the line stays the sender.
 *
 *   1. SupabaseEnv.mask travels as `x-mosadd-mask`; without a mask the header is absent;
 *   2. two concurrent requests of one process never share a mask (per-request store);
 *   3. mIRC_list_messages and mDM_list return `mask` for a message signed with one, and nothing otherwise;
 *   4. tool input cannot choose the mask.
 *
 * SABOTAGE: drop the header line in providers/supabase.ts → 1 and 2 red; `mask: maskFrom(m)` removed in
 * supabase-dm.ts → 3 (mDM) red; the `mosadd_via !== "agent"` check removed in line-mask.ts → 3 red.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getSupabase, runWithSupabaseEnv } from "../providers/supabase.js";
import { SupabaseDmProvider } from "../providers/supabase-dm.js";
import { mircMessagesTools } from "../tools/mirc-messages.js";
import type { MosaddTool } from "../types.js";

const ENV = { url: "https://example.supabase.co", anonKey: "anon", userJwt: "jwt", sessionKey: "s1" };
const CHANNEL = "d0193de5-7a77-45d0-82e6-673effcc0077";
const SPACE = "5a000000-0000-4000-8000-000000000001";
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const row = (id: string, extra: Record<string, unknown>) => ({
  id, sender_identity_id: "line", thread_id: "dm:a:b", encrypted_payload: b64("hi"), created_at: "2026-12-23T20:00:00Z", message_type: "txt", ...extra,
});
const MASKED = { mosadd_via: "agent", mosadd_ext_author: { okno: "mask", nazwa: "hub" } };
const ROWS = [
  row("masked", MASKED),
  row("plain", { mosadd_via: "agent", mosadd_ext_author: null }),
  row("bridge", { mosadd_via: "telegram", mosadd_ext_author: { okno: "telegram", nazwa: "hub" } }),
  row("person", { mosadd_via: "app", mosadd_ext_author: { okno: "mask", nazwa: "hub" } }),
];

let calls: Array<{ url: string; mask: string | null; body: Record<string, unknown> }> = [];
beforeEach(() => {
  calls = [];
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    calls.push({ url, mask: new Headers(init?.headers).get("x-mosadd-mask"), body: JSON.parse(String(init?.body ?? "{}")) });
    const answer = url.includes("message-list") ? { messages: ROWS } : { message: { id: "m1", created_at: "2026-12-23T20:00:00Z" }, linked_space_id: SPACE };
    return new Response(JSON.stringify(answer), { status: 200, headers: { "content-type": "application/json" } });
  });
});
afterEach(() => vi.unstubAllGlobals());

const send = (mask?: string | null) =>
  runWithSupabaseEnv({ ...ENV, mask }, () => getSupabase().functions.invoke("message-send", { body: {} }));
const tool = (name: string) => mircMessagesTools.find((t) => t.name === name) as MosaddTool;
const ctx = { log: () => {} } as never;

describe("line masks", () => {
  it("1: the worn mask travels as a header, no mask means no header", async () => {
    await send("hub");
    await send(null);
    await send();
    expect(calls.map((c) => c.mask)).toEqual(["hub", null, null]);
  });

  it("2: concurrent requests keep their own mask", async () => {
    await Promise.all([send("hub"), send("mail"), send(null)]);
    expect(calls.map((c) => c.mask).sort()).toEqual(["hub", "mail", null].sort());
  });

  it("3a: mIRC_list_messages names the mask only on a masked message of a line", async () => {
    const r = (await runWithSupabaseEnv(ENV, () =>
      tool("mIRC_list_messages").handler({ channel_id: CHANNEL, space_id: SPACE }, ctx))) as { messages: Array<Record<string, unknown>> };
    expect(r.messages.map((m) => [m.id, m.mask])).toEqual([["masked", "hub"], ["plain", undefined], ["bridge", undefined], ["person", undefined]]);
    expect(r.messages[1]).not.toHaveProperty("mask");
  });

  it("3b: the DM provider carries the mask to mDM_list", async () => {
    const r = await runWithSupabaseEnv(ENV, () => new SupabaseDmProvider().list({ threadId: "dm:a:b" }));
    expect(r.messages.map((m) => (m as { mask?: string }).mask)).toEqual(["hub", undefined, undefined, undefined]);
  });

  it("4: a mask in the tool input is not sent", async () => {
    await runWithSupabaseEnv({ ...ENV, mask: "hub" }, () =>
      tool("mIRC_post_message").handler({ channel_id: CHANNEL, space_id: SPACE, text: "x", mask: "shield" }, ctx));
    const post = calls.find((c) => c.url.includes("message-send"))!;
    expect(post.mask).toBe("hub");
    expect(JSON.stringify(post.body)).not.toContain("shield");
  });
});
