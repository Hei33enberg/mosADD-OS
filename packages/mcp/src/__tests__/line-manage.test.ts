/**
 * line_manage (MCP step 7, audit 06.12 #10): the agent creates, switches, renames and pairs the user's agent / robot
 * lines through the same edge functions the app calls; retire waits for the owner's approval (fail-closed today).
 *
 * SABOTAGE: let retire call agent-retire, or drop the required-field check for toggle → red.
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

  it("retire is refused until the owner's approval gate is live — agent-retire is never called", async () => {
    const r = (await run({ action: "retire", identity_id: LINIA })) as Record<string, unknown>;
    expect(r.status).toBe("refused");
    expect(String(r.message)).toMatch(/Nothing was changed/);
    expect(calls).toHaveLength(0);
  });

  it("the server's refusal reaches the agent as an error", async () => {
    reply = { error: "robot_identity_not_found" };
    await expect(run({ action: "pair_robot_code", identity_id: LINIA })).rejects.toThrow(/robot_identity_not_found/);
  });
});
