/**
 * mAYL_manage (MCP step 6, audit 06.12 item 9): the agent does to its mail what a person does in the app —
 * read/unread, star, spam, snooze, attachments — through the owner-scoped mp0st-manage function.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MosaddToolContext } from "../types.js";

const calls: Array<{ fn: string; body: unknown }> = [];
let reply: Record<string, unknown> = { ok: true };

vi.mock("../providers/supabase.js", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readSupabaseEnv: () => ({ url: "https://x.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  invokeFunction: async (fn: string, body: unknown) => { calls.push({ fn, body }); return reply; },
}));

const { mailTools } = await import("../tools/mail.js");
const manage = mailTools.find((t) => t.name === "mAYL_manage")!;
const ctx = { log: () => {} } as unknown as MosaddToolContext;
const MAIL = "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";

beforeEach(() => { calls.length = 0; reply = { ok: true }; });

describe("mAYL_manage", () => {
  it("is registered, not destructive, and offers exactly the app's actions", () => {
    expect(manage).toBeTruthy();
    expect(manage.annotations).toMatchObject({ destructiveHint: false });
    const akcje = (manage.inputSchema as any).shape.action.options;
    expect(akcje).toEqual(["mark_read", "mark_unread", "star", "unstar", "spam", "not_spam", "snooze", "unsnooze", "attachment_get"]);
    expect(manage.inputSchema.safeParse({ message_id: MAIL, action: "delete" }).success).toBe(false);
  });

  it("each action goes to mp0st-manage with the message and the action", async () => {
    for (const action of ["mark_read", "star", "spam", "unsnooze", "attachment_get"]) {
      await manage.handler({ message_id: MAIL, action } as never, ctx);
    }
    expect(calls.map((c) => c.fn)).toEqual(Array(5).fill("mp0st-manage"));
    expect(calls[0].body).toEqual({ message_id: MAIL, action: "mark_read", until: null, attachment_id: null });
  });

  it("snooze needs a time; the server's refusal reaches the agent as an error", async () => {
    await expect(manage.handler({ message_id: MAIL, action: "snooze" } as never, ctx)).rejects.toThrow(/until/);
    expect(calls).toHaveLength(0);
    await manage.handler({ message_id: MAIL, action: "snooze", until: "2026-12-08T08:00:00Z" } as never, ctx);
    expect((calls[0].body as any).until).toBe("2026-12-08T08:00:00Z");
    reply = { error: "not_found_or_not_owner" };
    await expect(manage.handler({ message_id: MAIL, action: "star" } as never, ctx)).rejects.toThrow(/not_found_or_not_owner/);
  });
});
