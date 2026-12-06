/**
 * mDM_contact_manage (MCP audit 06.12, step 4): add / mute / hide / label act at once; block, unblock and report
 * ONLY through the approval gate, fail-closed. Pinned here, because each would quietly regress:
 *   1. no gate on the connection → block/unblock/report refused, ZERO writes (no contact-manage, block, report-content, table);
 *   2. gate says pending → nothing written, the agent gets approval_id; gate throws or denies → refused, nothing written;
 *   3. gate approves → the same doors as the app (contact-manage block + delivery_policy block + blocklist; report-content);
 *   4. add / mute / hide / label never ask the gate and write what the app writes.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApprovalRequest, ApprovalResult, MosaddTool } from "../types.js";

const JA = "11111111-1111-4111-8111-111111111111";
const ONA = "22222222-2222-4222-8222-222222222222";

const fns: { fn: string; body: Record<string, unknown> }[] = [];
const rows: { table: string; op: string; value?: unknown; filters: [string, unknown][] }[] = [];

function chain(table: string) {
  const rec: { table: string; op: string; value?: unknown; filters: [string, unknown][] } = { table, op: "select", filters: [] };
  const q: Record<string, unknown> = {
    select: () => q,
    upsert: (value: unknown) => { rec.op = "upsert"; rec.value = value; rows.push(rec); return q; },
    delete: () => { rec.op = "delete"; rows.push(rec); return q; },
    eq: (c: string, v: unknown) => { rec.filters.push([c, v]); return q; },
    limit: () => q,
    maybeSingle: async () => ({ data: table === "contacts" ? { alias: "Ania", identities: { display_name: "Anna K." } } : null, error: null }),
    then: (res: (v: unknown) => unknown) => res({ data: table === "identities" ? [{ id: JA, kind: "human" }] : null, error: null }),
  };
  return q;
}

vi.mock("../providers/supabase.js", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  getSupabase: () => ({ auth: { getUser: async () => ({ data: { user: { id: "u-1" } }, error: null }) }, from: (t: string) => chain(t) }),
  invokeFunction: async (fn: string, body: Record<string, unknown>) => {
    fns.push({ fn, body });
    if (fn === "contact-manage") return { status: body.action === "block" ? "blocked" : "pending", contact: { id: "c1" } };
    if (fn === "block") return body.action === "list" ? { items: [{ ref: ONA, kind: "identity" }] } : { ok: true, removed: 1 };
    return { ok: true };
  },
}));

const { contactTools } = await import("../tools/contacts.js");
const tool = contactTools.find((t: MosaddTool) => t.name === "mDM_contact_manage")!;
const writes = () => fns.filter((f) => !(f.fn === "block" && f.body.action === "list")).length + rows.filter((r) => r.table !== "contacts").length;

function ctx(gate?: (req: ApprovalRequest) => Promise<ApprovalResult>) {
  return { log: () => {}, ...(gate ? { requestApproval: gate } : {}) } as never;
}

describe("mDM_contact_manage", () => {
  beforeEach(() => { fns.length = 0; rows.length = 0; });

  for (const action of ["block", "unblock", "report"] as const) {
    it(`${action}: no approval gate on the connection → refused, nothing written (fail-closed)`, async () => {
      const r = (await tool.handler({ action, identity_id: ONA, reason: "spam" }, ctx())) as { status: string; message: string };
      expect(r.status).toBe("refused");
      expect(r.message).toMatch(/approval/);
      expect(r.message).toMatch(/Nothing was changed/);
      expect(writes()).toBe(0);
    });
  }

  it("block: gate pending → nothing written, agent gets approval_id; the phone shows the contact's name", async () => {
    const seen: ApprovalRequest[] = [];
    const r = (await tool.handler({ action: "block", identity_id: ONA }, ctx(async (req) => {
      seen.push(req); return { status: "pending", approvalId: "zg-1", url: "https://mosadd.com/z/zg-1", expiresAt: "2026-12-07T01:00:00Z" };
    }))) as { status: string; approval_id: string };
    expect(r).toMatchObject({ status: "pending", approval_id: "zg-1" });
    expect(writes()).toBe(0);
    expect(seen[0]).toMatchObject({ action: "contact.block", actor: { identityId: JA }, subject: { kind: "contact", id: ONA, label: "Ania" } });
  });

  it("block: gate throws or denies → refused, nothing written", async () => {
    const a = (await tool.handler({ action: "block", identity_id: ONA }, ctx(async () => { throw new Error("down"); }))) as { status: string };
    const b = (await tool.handler({ action: "block", identity_id: ONA }, ctx(async () => ({ status: "denied", reason: "no" })))) as { status: string };
    expect([a.status, b.status]).toEqual(["refused", "refused"]);
    expect(writes()).toBe(0);
  });

  it("block: approved (second call with approval_id) → contact-manage block, delivery_policy block, blocklist", async () => {
    const seen: ApprovalRequest[] = [];
    const r = (await tool.handler({ action: "block", identity_id: ONA, approval_id: "zg-1" }, ctx(async (req) => {
      seen.push(req); return { status: "approved", approvalId: "zg-1" };
    }))) as { status: string };
    expect(seen[0].approvalId).toBe("zg-1");
    expect(r.status).toBe("blocked");
    expect(fns).toContainEqual({ fn: "contact-manage", body: { action: "block", contact_identity_id: ONA } });
    expect(fns).toContainEqual({ fn: "block", body: { action: "add", ref: ONA, kind: "identity" } });
    expect(rows.find((x) => x.table === "contact_preferences")?.value).toMatchObject({ owner_identity_id: JA, contact_identity_id: ONA, delivery_policy: "block" });
  });

  it("report: approved → report-content with a dm thread and the reason, never message text", async () => {
    await tool.handler({ action: "report", identity_id: ONA, reason: "harassment", detail: "keeps writing at night" }, ctx(async () => ({ status: "approved", approvalId: "z2" })));
    const call = fns.find((f) => f.fn === "report-content")!;
    expect(call.body).toMatchObject({ thread_id: `dm:${[JA, ONA].sort().join(":")}`, reason: "harassment", detail: "keeps writing at night" });
    expect(call.body).not.toHaveProperty("snippet");
  });

  it("add, mute, hide, label never ask the gate and write what the app writes", async () => {
    const gate = vi.fn(async () => ({ status: "denied", reason: "should not be asked" }) as ApprovalResult);
    await tool.handler({ action: "add", identity_id: ONA, alias: "Ania" }, ctx(gate));
    await tool.handler({ action: "mute", identity_id: ONA }, ctx(gate));
    await tool.handler({ action: "hide", identity_id: ONA }, ctx(gate));
    await tool.handler({ action: "label", identity_id: ONA, label: "school", badge_hue: "#20c568" }, ctx(gate));
    expect(gate).not.toHaveBeenCalled();
    expect(fns[0]).toEqual({ fn: "contact-manage", body: { action: "add", contact_identity_id: ONA, alias: "Ania" } });
    const prefs = rows.filter((x) => x.table === "contact_preferences").map((x) => (x.value as { delivery_policy: string }).delivery_policy);
    expect(prefs).toEqual(["mute", "hide"]);
    expect(rows.filter((x) => x.table === "muted_contacts" && x.op === "upsert")).toHaveLength(2);
    expect(rows.find((x) => x.table === "contact_metadata")?.value).toMatchObject({ custom_label: "school", badge_hue: "#20c568" });
  });

  it("refuses to act on yourself and needs identity_id", async () => {
    await expect(tool.handler({ action: "mute", identity_id: JA }, ctx())).rejects.toThrow(/you/);
    await expect(tool.handler({ action: "mute" }, ctx())).rejects.toThrow(/identity_id/);
  });
});
