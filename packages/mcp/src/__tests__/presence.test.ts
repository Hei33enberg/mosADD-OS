/**
 * comms_session_attach — the liveness contract.
 *
 * This tool decides WHO answers the owner: a live agent session, or the 24/7 cloud stand-in.
 * Both answering, or the stand-in answering in a live session's name, is the exact failure that
 * cost the founder his trust in the agent (see the file header in tools/presence.ts). So the
 * things pinned here are the ones that would silently re-open it:
 *
 *   1. attaching writes the liveness row the stand-in reads, under the CALLER'S identity;
 *   2. the hold renews itself on a timer — the model is not asked to remember a clock;
 *   3. the timer is unref()ed, so a held line can never keep a dead session's process alive;
 *   4. re-attaching replaces the beat instead of stacking a second one;
 *   5. release DELETES the row (no backdated timestamp lying in a table other code reads).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const IDENTITY_ID = "b228b6ae-dda6-4823-9882-40ea91ed1530";
const USER_ID = "b1b6c60a-f5c5-47bd-8772-9e4e387994ad";
const TEST_SESSION = "test-host:11111111-2222-3333-4444-555555555555";
const AGENT_ID = "0489d4c6-8727-442f-bf83-68747a469492";

/** Calls recorded by the fake Supabase client, so assertions read like the wire traffic. */
const calls = {
  upserts: [] as Record<string, unknown>[],
  deletes: [] as string[],
  rpcs: [] as { name: string; args: Record<string, unknown> }[],
};

/**
 * Minimal query-builder stand-in: every method returns the builder, `maybeSingle()` resolves the
 * identity row, and the builder is thenable so `await delete().eq()` works like PostgREST's.
 */
function makeBuilder(table: string) {
  const builder: Record<string, unknown> = {};
  let pendingDelete = false;
  const self = () => builder;
  Object.assign(builder, {
    select: self,
    is: self,
    or: self,
    upsert: (row: Record<string, unknown>) => {
      calls.upserts.push({ table, ...row });
      return Promise.resolve({ error: null });
    },
    delete: () => {
      pendingDelete = true;
      return builder;
    },
    // ⛔ KASOWANIE MA TERAZ DWA WARUNKI: (konto, sesja). Atrapa musi dać się złożyć w łańcuch
    // `.delete().eq(user).eq(session)`, więc zwracany obiekt jest JEDNOCZEŚNIE budowniczym i
    // obietnicą — inaczej test przechodziłby tylko dlatego, że atrapa nie umie tego, co produkcja.
    eq: (_col: string, val: string) => {
      if (pendingDelete) {
        calls.deletes.push(val);
        return Object.assign(
          { eq: (_c2: string, v2: string) => { calls.deletes.push(v2); return Promise.resolve({ error: null }); } },
          { then: (res: (v: { error: null }) => unknown) => Promise.resolve({ error: null }).then(res) },
        );
      }
      return builder;
    },
    // resolveOwnedAgentLine path: .or(...).limit(2) → the caller's ONE owned agent.
    limit: () =>
      Promise.resolve({
        data: [{ id: AGENT_ID, m0ssad_email: "agent-one@mosadd.com", display_name: "AGENT ONE" }],
        error: null,
      }),
    maybeSingle: () => Promise.resolve({ data: { id: IDENTITY_ID, display_name: "mosADD CTO" }, error: null }),
  });
  return builder;
}

vi.mock("../providers/supabase.js", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  // Token-renewal hooks (2026-12-08). "jwt" is not a decodable JWT, so the keep-alive never tries to
  // renew it here — renewal itself is pinned in presence-token.test.ts.
  hasRequestEnv: () => false,
  refreshProcessUserJwt: () => Promise.resolve(null),
  // Stała tożsamość sesji — deklaracja linii jest odtąd kluczowana po (konto, sesja), żeby
  // generałowie wpięci tym samym kluczem nie odbierali sobie linii nawzajem.
  sessionId: () => TEST_SESSION,
  getSupabase: () => ({
    auth: { getUser: () => Promise.resolve({ data: { user: { id: USER_ID } }, error: null }) },
    from: (table: string) => makeBuilder(table),
    // release/as_agent path: presence.ts woła mosadd_gateway_binding_release/claim przez rpc —
    // atrapa nagrywa wywołania, żeby asercje czytały się jak prawdziwy wire.
    rpc: (name: string, args: Record<string, unknown>) => {
      calls.rpcs.push({ name, args });
      return Promise.resolve({ error: null, data: { took_over: false, previous_session_id: null } });
    },
  }),
}));

const ctx = { log: () => {} } as never;

/** Import after the mock is registered, so the module under test picks it up. */
const { presenceTools, __clearAttachmentsForTest } = await import("../tools/presence.js");
const attach = presenceTools[0];

async function call(input: Record<string, unknown>) {
  return (await attach.handler(input, ctx)) as Record<string, unknown>;
}

describe("comms_session_attach", () => {
  beforeEach(() => {
    calls.upserts = [];
    calls.deletes = [];
    vi.useFakeTimers();
  });
  afterEach(() => {
    __clearAttachmentsForTest();
    vi.useRealTimers();
  });

  it("is registered as a network tool under the comms_ capability group", () => {
    expect(attach.name).toBe("comms_session_attach");
    expect(attach.requires).toBe("network");
  });

  it("claims the line for the CALLER'S identity, with a label the owner can read", async () => {
    const out = await call({ label: "CTO — Claude Code" });
    expect(out.attached).toBe(true);
    expect(out.identity_id).toBe(IDENTITY_ID);
    expect(calls.upserts).toHaveLength(1);
    expect(calls.upserts[0]).toMatchObject({
      table: "agent_bridge_heartbeat",
      identity_id: IDENTITY_ID,
      host: "CTO — Claude Code",
      mode: "mcp-session",
    });
  });

  it("renews the hold on its own — the model is never asked to keep time", async () => {
    await call({});
    expect(calls.upserts).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls.upserts).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls.upserts).toHaveLength(3);
    // Every beat is a fresh timestamp, not a replay of the first one.
    expect(calls.upserts[2].last_seen_at).not.toBe(calls.upserts[0].last_seen_at);
  });

  it("never keeps a finished session's process alive (timer is unref'ed)", async () => {
    const unref = vi.fn();
    const spy = vi.spyOn(globalThis, "setInterval").mockReturnValue({ unref } as never);
    await call({});
    expect(unref).toHaveBeenCalledOnce();
    spy.mockRestore();
  });

  it("re-attaching replaces the beat instead of stacking a second one", async () => {
    await call({ label: "first" });
    await call({ label: "second" });
    calls.upserts = [];
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls.upserts).toHaveLength(1);
    expect(calls.upserts[0].host).toBe("second");
  });

  it("release DELETES the row and stops beating — the stand-in resumes at once", async () => {
    await call({});
    const out = await call({ release: true });
    expect(out.attached).toBe(false);
    // Zwolnienie kasuje puls linii (po identity) i puszcza deklarację TEJ sesji RPC-em
    // (konto ORAZ sesja po stronie SQL — nie kasujemy po samym koncie, bo to zabierało
    // linię wszystkim innym generałom na tym samym kluczu).
    expect(calls.deletes).toEqual([IDENTITY_ID]);
    expect(calls.rpcs).toEqual([{ name: "mosadd_gateway_binding_release", args: { p_session_id: TEST_SESSION } }]);
    calls.upserts = [];
    await vi.advanceTimersByTimeAsync(180_000);
    expect(calls.upserts).toHaveLength(0);
  });

  it("as_agent declares the line: binding upsert + beat on the AGENT's identity, not the key's", async () => {
    const out = await call({ as_agent: "agent-one@mosadd.com", label: "agent one — Cowork" });
    expect(out.attached).toBe(true);
    expect(out.identity_id).toBe(AGENT_ID);
    expect((out.speaking_as as { address: string }).address).toBe("agent-one@mosadd.com");
    // The signing declaration message-send reads — arbitrated in SQL:
    // claimed through the RPC, not a raw upsert.
    expect(calls.rpcs).toContainEqual({
      name: "mosadd_gateway_binding_claim",
      args: {
        p_session_id: TEST_SESSION,
        p_agent_identity_id: AGENT_ID,
        p_agent_address: "agent-one@mosadd.com",
        p_host: "agent one — Cowork",
      },
    });
    // …and the AGENT's liveness row, so ITS cloud stand-in defers to this session.
    expect(calls.upserts).toContainEqual(
      expect.objectContaining({
        table: "agent_bridge_heartbeat",
        identity_id: AGENT_ID,
        host: "agent one — Cowork",
      }),
    );
    // The key's own line is NOT claimed — attaching as an agent must not silence the owner's lane.
    expect(calls.upserts.some((u) => u.table === "agent_bridge_heartbeat" && u.identity_id === IDENTITY_ID)).toBe(false);
  });
});
