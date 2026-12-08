/**
 * comms_session_attach keep-alive vs. an EXPIRING token (2026-12-08).
 *
 * Measured on M1: the keep-alive captured the attach-time JWT and beat with it every 60 s forever.
 * After 3600 s every beat came back "JWT expired" (a client re-sending a dead token every minute),
 * the error was swallowed and the line silently fell to the cloud stand-in. Pinned here:
 *
 *   1. stdio with a hub key: after 61 minutes the beat STILL lands — the token was renewed before
 *      it expired, and no beat ever carried an expired token;
 *   2. hosted gateway (no process-level renewal): a later tool call's fresh per-request token is
 *      adopted by the running keep-alive;
 *   3. an expired token that cannot be renewed is never sent (beat paused, not spammed), and a
 *      failed renewal backs off instead of re-exchanging every minute;
 *   4. env.refresh(), when the caller supplies one, is what renews the token.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const IDENTITY_ID = "b228b6ae-dda6-4823-9882-40ea91ed1530";
const USER_ID = "b1b6c60a-f5c5-47bd-8772-9e4e387994ad";

const b64u = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
/** A JWT-shaped token whose `exp` is `ms` from the (fake) now. */
const jwt = (ms: number, n = 0) =>
  `${b64u({ alg: "HS256", typ: "JWT" })}.${b64u({ sub: USER_ID, role: "authenticated", exp: Math.floor((Date.now() + ms) / 1000), n })}.sig`;
const expOf = (t: string) => JSON.parse(Buffer.from(t.split(".")[1], "base64").toString()).exp * 1000;

const state = {
  inGateway: false,
  readEnv: null as unknown as { url: string; anonKey: string; userJwt: string; refresh?: () => Promise<unknown> },
  refreshCalls: 0,
  refreshResult: null as null | (() => { url: string; anonKey: string; userJwt: string }),
  /** every beat as the server saw it: which token, accepted or refused */
  beats: [] as { token: string; at: number; ok: boolean }[],
};

vi.mock("../providers/supabase.js", () => ({
  readSupabaseEnv: () => state.readEnv,
  hasRequestEnv: () => state.inGateway,
  refreshProcessUserJwt: () => {
    state.refreshCalls++;
    return Promise.resolve(state.refreshResult ? state.refreshResult() : null);
  },
  sessionId: () => "test-host:session",
  getSupabase: (env: { userJwt: string }) => ({
    auth: { getUser: () => Promise.resolve({ data: { user: { id: USER_ID } }, error: null }) },
    from: () => {
      const b: Record<string, unknown> = {};
      const self = () => b;
      Object.assign(b, {
        select: self, eq: self, is: self, or: self,
        maybeSingle: () => Promise.resolve({ data: { id: IDENTITY_ID, display_name: "line", kind: "agent" }, error: null }),
        // The server: a token past its exp is refused exactly like PostgREST does.
        upsert: () => {
          const ok = expOf(env.userJwt) > Date.now();
          state.beats.push({ token: env.userJwt, at: Date.now(), ok });
          return Promise.resolve({ error: ok ? null : { message: "JWT expired" } });
        },
      });
      return b;
    },
    rpc: () => Promise.resolve({ error: null, data: {} }),
  }),
}));

const logs: { level: string; msg: string }[] = [];
const ctx = { log: (level: string, msg: string) => logs.push({ level, msg }) } as never;
const { presenceTools, autoBeatFromActivity, __clearAttachmentsForTest } = await import("../tools/presence.js");
const attach = presenceTools[0];
const MIN = 60_000;

describe("comms_session_attach keep-alive — expiring token", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    state.inGateway = false;
    state.refreshCalls = 0;
    state.refreshResult = null;
    state.beats = [];
    logs.length = 0;
  });
  afterEach(() => {
    __clearAttachmentsForTest();
    vi.useRealTimers();
  });

  it("stdio + hub key: after 61 minutes the beat still lands, and no beat ever carried an expired token", async () => {
    state.readEnv = { url: "u", anonKey: "a", userJwt: jwt(60 * MIN, 1) };
    let n = 2;
    state.refreshResult = () => ({ url: "u", anonKey: "a", userJwt: jwt(60 * MIN, n++) });
    await attach.handler({ label: "stdio" }, ctx);
    await vi.advanceTimersByTimeAsync(61 * MIN);
    const last = state.beats.at(-1)!;
    expect(last.at).toBeGreaterThanOrEqual(state.beats[0].at + 61 * MIN);
    expect(last.ok).toBe(true);
    expect(state.beats.every((b) => b.ok)).toBe(true);
    expect(state.beats).toHaveLength(62); // first beat + one per minute, none skipped
    expect(state.refreshCalls).toBe(1); // renewed once, ~5 min before exp — not every minute
  });

  it("hosted gateway: a later tool call's fresh token is adopted by the running keep-alive", async () => {
    state.inGateway = true;
    state.readEnv = { url: "u", anonKey: "a", userJwt: jwt(60 * MIN, 1) };
    await attach.handler({ label: "gateway" }, ctx);
    const pierwszyExp = expOf(state.readEnv.userJwt);
    await vi.advanceTimersByTimeAsync(30 * MIN);
    state.readEnv = { url: "u", anonKey: "a", userJwt: jwt(60 * MIN, 2) }; // the gateway's refreshed session
    await autoBeatFromActivity(ctx);
    await vi.advanceTimersByTimeAsync(31 * MIN);
    // The TIMER (not the activity beat itself) keeps beating past the attach-time token's expiry.
    expect(state.beats.filter((b) => b.at > pierwszyExp && b.ok).length).toBeGreaterThanOrEqual(1);
    expect(state.beats.at(-1)!.ok).toBe(true);
    expect(state.beats.every((b) => b.ok)).toBe(true);
    expect(state.refreshCalls).toBe(0); // the gateway never touches process-level renewal
  });

  it("an expired token that cannot be renewed is never sent; the beat resumes when a fresh token arrives", async () => {
    state.inGateway = true;
    state.readEnv = { url: "u", anonKey: "a", userJwt: jwt(60 * MIN, 1) };
    await attach.handler({ label: "idle" }, ctx);
    await vi.advanceTimersByTimeAsync(90 * MIN);
    expect(state.beats.filter((b) => !b.ok)).toHaveLength(0); // nothing sent past exp
    expect(logs.filter((l) => /beat paused/.test(l.msg))).toHaveLength(1); // said once, not every minute
    state.readEnv = { url: "u", anonKey: "a", userJwt: jwt(60 * MIN, 3) };
    const aktywnosc = Date.now();
    await autoBeatFromActivity(ctx);
    await vi.advanceTimersByTimeAsync(3 * MIN);
    // Resumed by the TIMER with the adopted token — beats after the activity minute, not only the activity beat.
    expect(state.beats.filter((b) => b.at >= aktywnosc + MIN && b.ok).length).toBeGreaterThanOrEqual(2);
    expect(state.beats.at(-1)!.ok).toBe(true);
  });

  it("a failed renewal (revoked hub key) backs off instead of re-exchanging every minute", async () => {
    state.readEnv = { url: "u", anonKey: "a", userJwt: jwt(60 * MIN, 1) };
    state.refreshResult = null; // the hub refuses the key
    await attach.handler({ label: "revoked" }, ctx);
    await vi.advanceTimersByTimeAsync(120 * MIN);
    expect(state.beats.filter((b) => !b.ok)).toHaveLength(0);
    // renewal window opens at 55 min; with a 15-min back-off that is ~5 tries in 65 min, not ~65
    expect(state.refreshCalls).toBeGreaterThanOrEqual(1);
    expect(state.refreshCalls).toBeLessThanOrEqual(6);
  });

  it("env.refresh(), when supplied, renews the token", async () => {
    state.inGateway = true;
    let n = 10;
    const refresh = vi.fn(() => Promise.resolve({ url: "u", anonKey: "a", userJwt: jwt(60 * MIN, n++) }));
    state.readEnv = { url: "u", anonKey: "a", userJwt: jwt(60 * MIN, 1), refresh };
    await attach.handler({ label: "with-refresh" }, ctx);
    await vi.advanceTimersByTimeAsync(61 * MIN);
    expect(refresh).toHaveBeenCalled();
    expect(state.beats.at(-1)!.ok).toBe(true);
    expect(state.beats.every((b) => b.ok)).toBe(true);
  });
});
