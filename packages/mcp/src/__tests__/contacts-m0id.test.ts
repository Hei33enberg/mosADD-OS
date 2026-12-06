/**
 * mDM_list_contacts carries each contact's m0id (identities.raid, the hash of the identity's public key), so a channel can
 * admit only senders with an m0id and take tool approvals only from approved m0ids (GATE KEEPER contract, mo.keeper/v1).
 * A backend without the column must still list contacts (m0id null) — the query is retried without it.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MosaddToolContext } from "../types.js";

const SELF = "00000000-0000-4000-8000-000000000001";
const ALICE = "11111111-1111-4111-8111-111111111111";
let raidColumn = true;
let selects: string[] = [];

vi.mock("../providers/supabase.js", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  readSupabaseEnv: () => ({ url: "https://x.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  getSupabase: () => ({
    auth: { getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }) },
    from: (table: string) => {
      let sel = "";
      const q = {
        select: (s: string) => { sel = s; if (table === "contacts") selects.push(s); return q; },
        eq: () => q,
        maybeSingle: async () => ({ data: { id: SELF }, error: null }),
        limit: async () => {
          if (/raid/.test(sel) && !raidColumn) return { data: null, error: { message: "column identities_1.raid does not exist" } };
          return {
            data: [{ contact_identity_id: ALICE, state: "accepted", identities: { account_id: "acc", display_name: "Alice", ...(raidColumn ? { raid: "csm7nbfrcayqev4f" } : {}) } }],
            error: null,
          };
        },
      };
      return q;
    },
  }),
}));

const { mdmTools } = await import("../tools/mdm.js");
const listContacts = mdmTools.find((t) => t.name === "mDM_list_contacts")!;
const ctx = { log: () => {} } as unknown as MosaddToolContext;

beforeEach(() => { raidColumn = true; selects = []; });

describe("mDM_list_contacts — m0id", () => {
  it("returns the contact's m0id", async () => {
    const r = (await listContacts.handler({ limit: 10 }, ctx)) as { contacts: Array<{ m0id: string | null }> };
    expect(r.contacts[0].m0id).toBe("csm7nbfrcayqev4f");
    expect(selects[0]).toMatch(/raid/);
  });

  it("still lists contacts when the backend has no raid column (m0id null)", async () => {
    raidColumn = false;
    const r = (await listContacts.handler({ limit: 10 }, ctx)) as { contacts: Array<{ identity_id: string; m0id: string | null }> };
    expect(r.contacts[0].identity_id).toBe(ALICE);
    expect(r.contacts[0].m0id).toBeNull();
    expect(selects).toHaveLength(2);
  });
});
