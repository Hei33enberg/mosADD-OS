/**
 * line_manage (MCP step 7, audit 06.12 #10): the agent creates, switches, renames and pairs the user's agent / robot
 * lines through the same edge functions the app calls; retire goes through the owner's approval on the phone (askApproval).
 *
 * SABOTAGE: call agent-retire before / without the approval, or drop the required-field check for toggle → red.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MosaddToolContext } from "../types.js";

const calls: Array<{ fn: string; body: unknown }> = [];
let reply: Record<string, unknown> = { ok: true };

vi.mock("../providers/supabase.js", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readSupabaseEnv: () => ({ url: "https://x.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  invokeFunction: async (fn: string, body: unknown) => { calls.push({ fn, body }); return reply; },
  getSupabase: () => ({
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { display_name: "Scout" } }) }) }) }),
  }),
}));
vi.mock("../providers/self-identity.js", () => ({ selfIdentityId: async () => "ja-123" }));

const { lineTools, LINE_ACTIONS } = await import("../tools/line.js");
const tool = lineTools.find((t) => t.name === "line_manage")!;
const ctx = { log: () => {} } as unknown as MosaddToolContext;
const LINIA = "6f1c2d3e-4a5b-4c6d-8e9f-0a1b2c3d4e5f";
const run = (w: Record<string, unknown>) => tool.handler(w as never, ctx);

beforeEach(() => { calls.length = 0; reply = { ok: true }; });

describe("line_manage", () => {
  it("is registered with exactly the audit's five actions", () => {
    expect(tool).toBeTruthy();
    expect([...LINE_ACTIONS]).toEqual(["create", "toggle", "rename", "retire", "pair_robot_code"]);
    expect(tool.inputSchema.safeParse({ action: "delete", identity_id: LINIA }).success).toBe(false);
  });

  it("each action goes to the app's own edge function with the app's body", async () => {
    await run({ action: "create", name: " Scout ", kind: "robot", address: "Scout-1", role: "watches the door" });
    await run({ action: "toggle", identity_id: LINIA, enabled: false });
    await run({ action: "rename", identity_id: LINIA, address: "scout-2" });
    await run({ action: "pair_robot_code", identity_id: LINIA });
    expect(calls).toEqual([
      { fn: "agent-create", body: { name: "Scout", kind: "robot", visibility: "private", address: "scout-1", role: "watches the door" } },
      { fn: "mosadd-agent-toggle", body: { identity_id: LINIA, enabled: false } },
      { fn: "mosadd-agent-rename", body: { agent_identity_id: LINIA, address: "scout-2" } },
      { fn: "robot-pair", body: { action: "mint", identity_id: LINIA } },
    ]);
  });

  it("a request missing what the action needs never reaches the server", async () => {
    await expect(run({ action: "toggle", identity_id: LINIA })).rejects.toThrow(/enabled/);
    await expect(run({ action: "rename", identity_id: LINIA })).rejects.toThrow(/address/);
    await expect(run({ action: "create" })).rejects.toThrow(/name/);
    await expect(run({ action: "pair_robot_code" })).rejects.toThrow(/identity_id/);
    expect(calls).toHaveLength(0);
  });

  it("retire without an approval gate in the host is refused — agent-retire is never called", async () => {
    const r = (await run({ action: "retire", identity_id: LINIA })) as Record<string, unknown>;
    expect(r.status).toBe("refused");
    expect(String(r.message)).toMatch(/Nothing was changed/);
    expect(calls).toHaveLength(0);
  });

  it("retire asks the owner (line.retire, the line's name) and acts only on approved", async () => {
    const prosby: Array<Record<string, unknown>> = [];
    let odpowiedz: Record<string, unknown> = { status: "pending", approvalId: "zg-1", expiresAt: "2026-12-07T21:00:00Z" };
    const zBrama = { log: () => {}, requestApproval: async (req: Record<string, unknown>) => { prosby.push(req); return odpowiedz; } } as unknown as MosaddToolContext;
    const czekaj = (await tool.handler({ action: "retire", identity_id: LINIA } as never, zBrama)) as Record<string, unknown>;
    expect(czekaj.status).toBe("pending");
    expect(czekaj.approval_id).toBe("zg-1");
    expect(prosby[0]).toMatchObject({ action: "line.retire", actor: { identityId: "ja-123" }, subject: { kind: "line", id: LINIA, label: "Scout" } });
    expect(calls).toHaveLength(0);
    odpowiedz = { status: "denied", reason: "no" };
    const nie = (await tool.handler({ action: "retire", identity_id: LINIA, approval_id: "zg-1" } as never, zBrama)) as Record<string, unknown>;
    expect(nie.status).toBe("refused");
    expect(calls).toHaveLength(0);
    odpowiedz = { status: "approved", approvalId: "zg-1" };
    await tool.handler({ action: "retire", identity_id: LINIA, approval_id: "zg-1" } as never, zBrama);
    expect(prosby[2]).toMatchObject({ approvalId: "zg-1" });
    expect(calls).toEqual([{ fn: "agent-retire", body: { identity_id: LINIA } }]);
  });

  it("the server's refusal reaches the agent as an error", async () => {
    reply = { error: "robot_identity_not_found" };
    await expect(run({ action: "pair_robot_code", identity_id: LINIA })).rejects.toThrow(/robot_identity_not_found/);
  });
});
