/**
 * refreshProcessUserJwt (2026-12-08): stdio with a hub key re-exchanges it for a fresh token. Until then
 * the only exchange happened at boot, so an stdio session older than the token sent an expired JWT.
 * Never inside a hosted-gateway request (that would write the gateway's process.env for one tenant).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { refreshProcessUserJwt, runWithSupabaseEnv } from "../providers/supabase.js";

const ENV_KEYS = ["MOSADD_API_KEY", "MOSADD_USER_JWT", "MOSADD_SUPABASE_URL", "MOSADD_SUPABASE_ANON_KEY", "MOSADD_HUB_URL"];
const saved: Record<string, string | undefined> = {};

describe("refreshProcessUserJwt", () => {
  beforeEach(() => {
    for (const k of ENV_KEYS) { saved[k] = process.env[k]; delete process.env[k]; }
    process.env.MOSADD_SUPABASE_URL = "https://api.example";
    process.env.MOSADD_SUPABASE_ANON_KEY = "anon";
    process.env.MOSADD_USER_JWT = "stary-token";
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    for (const k of ENV_KEYS) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; }
  });

  it("with a hub key: exchanges it, puts the new token in process.env and returns it", async () => {
    process.env.MOSADD_API_KEY = "mosadd_sk_live_test";
    const fetchMock = vi.fn(() => Promise.resolve(new Response(JSON.stringify({ access_token: "nowy-token", url: "https://api.example", anon_key: "anon" }), { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);
    const env = await refreshProcessUserJwt();
    expect(env?.userJwt).toBe("nowy-token");
    expect(process.env.MOSADD_USER_JWT).toBe("nowy-token");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.mosadd.com/functions/v1/hub-key-exchange");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer mosadd_sk_live_test");
  });

  it("refused key (revoked) → null, the old token is left as it was", async () => {
    process.env.MOSADD_API_KEY = "mosadd_sk_live_odwolany";
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response('{"error":"key_revoked"}', { status: 401 }))));
    expect(await refreshProcessUserJwt()).toBeNull();
    expect(process.env.MOSADD_USER_JWT).toBe("stary-token");
  });

  it("no hub key → null without any network call", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await refreshProcessUserJwt()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("inside a hosted-gateway request → null, process.env untouched (multi-tenancy)", async () => {
    process.env.MOSADD_API_KEY = "mosadd_sk_live_bramy";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const out = await runWithSupabaseEnv({ url: "u", anonKey: "a", userJwt: "tenant" }, () => refreshProcessUserJwt());
    expect(out).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(process.env.MOSADD_USER_JWT).toBe("stary-token");
  });
});
