/**
 * Supabase provider for the alpha MCP server.
 *
 * Local BYOK mode: user supplies their own Supabase URL + anon key + user JWT
 * via env vars. The MCP server creates a per-request Supabase client and
 * invokes the mosadd Edge Functions on the user's behalf.
 *
 * In Phase 2 this is replaced by the hosted gateway (mcp.mosadd.com) which
 * holds keys server-side via the BYOK broker.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { loadSession, isSessionExpired } from "../config.js";

/**
 * Tożsamość TEGO procesu — stała przez całe życie sesji, nowa przy każdym starcie.
 *
 * ⛔ NIE MOŻE być pochodną konta ani hosta. Dwie sesje generałów potrafią stać na tej samej
 * maszynie i pod tym samym kontem (box floty), więc identyfikator z hosta zlepiłby je z powrotem
 * w jedną — czyli odtworzył dokładnie ten błąd, który to naprawia. Nazwa hosta zostaje tylko jako
 * czytelny przedrostek do diagnostyki; o rozróżnieniu decyduje losowy ogon.
 */
let cachedSessionId: string | null = null;
export function sessionId(): string {
  // ⛔ BRAMA HOSTOWANA ≠ PROCES (audyt 2026-08-27). Na mcp.mosadd.com jeden proces lambdy obsługuje
  // WIELU najemców, a kolejne wywołania tej samej rozmowy potrafią trafić w RÓŻNE procesy — więc
  // tożsamość per-proces byłaby tam jednocześnie wspólna (wyciek między najemcami) i niestała
  // (fałszywe 409 przy każdym przełączeniu instancji). W kontekście bramy prawda żyje w ALS:
  // brama wyznacza stabilny `sessionKey` per klucz API; brak klucza = puste "" (semantyka legacy,
  // zero roszczeń per-sesja). Losowy identyfikator per-proces zostaje TYLKO dla stdio.
  const perRequest = requestEnv.getStore();
  if (perRequest) return perRequest.sessionKey ?? "";
  if (cachedSessionId) return cachedSessionId;
  let host = "mcp";
  try { host = (hostname() || "mcp").slice(0, 24); } catch { /* bez nazwy hosta też działa */ }
  cachedSessionId = `${host}:${randomUUID()}`;
  return cachedSessionId;
}

export interface SupabaseEnv {
  url: string;
  anonKey: string;
  userJwt?: string;
  /** Stabilna tożsamość sesji dla bramy hostowanej (per klucz API) — patrz sessionId(). */
  sessionKey?: string;
  /**
   * Name of the mask the caller's line wears, set by the hosted gateway from the hub — never from tool
   * input. It labels the message; the line stays the sender. A malformed name is refused by message-send.
   */
  mask?: string | null;
  /**
   * Optional: hands back a FRESH env (new access token) for the same caller. A background job that
   * outlives the request — the comms_session_attach keep-alive — calls it before the token expires.
   * The hosted gateway may supply it from its session cache; stdio refreshes via refreshProcessUserJwt().
   */
  refresh?: () => Promise<SupabaseEnv>;
}

/**
 * Per-request session context for the hosted HTTP gateway (mcp.mosadd.com).
 *
 * stdio runs one user per process, so credentials live in process.env. The
 * hosted gateway serves MANY users from one process — sharing process.env would
 * leak user A's JWT into user B's concurrent request. The gateway instead
 * resolves the caller's session (Bearer api key → hub-key-exchange) and runs the
 * whole request inside `runWithSupabaseEnv(env, …)`; `readSupabaseEnv()` reads
 * this store first and falls back to process.env, so stdio is unaffected.
 */
const requestEnv = new AsyncLocalStorage<SupabaseEnv>();

/** Run `fn` (and every tool call it triggers) with a per-request Supabase session. */
export function runWithSupabaseEnv<T>(env: SupabaseEnv, fn: () => T): T {
  return requestEnv.run(env, fn);
}

/**
 * True while a hosted-gateway request is running (per-request env in the store). A timer that fires
 * outside a request must then NEVER fall back to process.env — that would be the gateway's own
 * credentials, not this caller's. stdio has no store, so there process.env IS the caller.
 */
export function hasRequestEnv(): boolean {
  return requestEnv.getStore() !== undefined;
}

const DEFAULT_KEY_EXCHANGE = "https://api.mosadd.com/functions/v1/hub-key-exchange";

/**
 * stdio with a hub key (MOSADD_API_KEY): exchange the key for a fresh access token and put it in
 * process.env, exactly like bin/mcp.ts does at boot. Until 2026-12-08 that boot exchange was the ONLY
 * one, so an stdio session older than the token (3600 s) kept sending an expired JWT — measured on the
 * keep-alive: `agent_bridge_heartbeat` answered "JWT expired" every 60 s, forever.
 * Returns null when there is no key or the exchange fails (revoked key, network) — the caller backs off.
 */
export async function refreshProcessUserJwt(): Promise<SupabaseEnv | null> {
  const apiKey = process.env.MOSADD_API_KEY;
  if (!apiKey || hasRequestEnv()) return null;
  const endpoint = process.env.MOSADD_HUB_URL
    ? `${process.env.MOSADD_HUB_URL.replace(/\/$/, "")}/hub-key-exchange`
    : DEFAULT_KEY_EXCHANGE;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: "{}",
    });
    if (!res.ok) return null;
    const d = (await res.json()) as { url?: string; anon_key?: string; access_token?: string };
    if (!d.access_token) return null;
    if (d.url) process.env.MOSADD_SUPABASE_URL = d.url;
    if (d.anon_key) process.env.MOSADD_SUPABASE_ANON_KEY = d.anon_key;
    process.env.MOSADD_USER_JWT = d.access_token;
    return readSupabaseEnv();
  } catch {
    return null;
  }
}

export class MissingSupabaseEnvError extends Error {
  constructor(missing: string[]) {
    super(
      `Missing Supabase credentials: ${missing.join(", ")}. ` +
        `Run \`mosadd login\`, or set MOSADD_SUPABASE_URL, MOSADD_SUPABASE_ANON_KEY and MOSADD_USER_JWT.`,
    );
    this.name = "MissingSupabaseEnvError";
  }
}

export function readSupabaseEnv(): SupabaseEnv {
  // Hosted HTTP gateway: a per-request session set via runWithSupabaseEnv wins
  // over any process-global env (multi-tenant safety). stdio has no store → falls
  // through to the env/login resolution below.
  const perRequest = requestEnv.getStore();
  if (perRequest) return perRequest;

  // Canonical env vars are MOSADD_*; the legacy M0SSAD_* names are still
  // honored (deprecated) so anyone who set them before the brand sweep keeps
  // working. Env vars take precedence; fall back to the session saved by
  // `mosadd login`.
  const env = (canonical: string, legacy: string): string | undefined =>
    process.env[canonical] ?? process.env[legacy];
  const userJwtEnv = env("MOSADD_USER_JWT", "M0SSAD_USER_JWT");

  const session = loadSession();
  const url = env("MOSADD_SUPABASE_URL", "M0SSAD_SUPABASE_URL") ?? session?.url;
  const anonKey = env("MOSADD_SUPABASE_ANON_KEY", "M0SSAD_SUPABASE_ANON_KEY") ?? session?.anonKey;
  const userJwt = userJwtEnv ?? session?.accessToken;

  const missing: string[] = [];
  if (!url) missing.push("MOSADD_SUPABASE_URL");
  if (!anonKey) missing.push("MOSADD_SUPABASE_ANON_KEY");
  if (missing.length) throw new MissingSupabaseEnvError(missing);

  // Surface an expired `mosadd login` token early with an actionable message.
  if (!userJwtEnv && session && isSessionExpired(session)) {
    throw new Error("Your mosadd session has expired. Run `mosadd login` again to refresh it.");
  }
  return { url: url!, anonKey: anonKey!, userJwt };
}

export function getSupabase(env: SupabaseEnv = readSupabaseEnv()): SupabaseClient {
  return createClient(env.url, env.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    // ⛔ x-mosadd-origin: EVERY call from the toolkit / MCP gateway carries this marker (2026-08-25,
    // after agent sessions were found speaking as their owner). Agent sessions plugged in the OWNER's
    // key and posted on channels from the owner's own bubble — the server had NO WAY to tell the gateway
    // from the app, because hub-key-exchange returns an ordinary user JWT. This header tells them apart:
    // message-send refuses a channel post from a PERSON's identity when it came through the gateway, with
    // a message telling the caller to plug in its OWN line's key. The mosadd.com app never sends this header.
    global: {
      headers: {
        ...(env.userJwt ? { Authorization: `Bearer ${env.userJwt}` } : {}),
        "x-mosadd-origin": "hub-gateway",
        // The header only when the session HAS an identity — an empty "" (gateway without sessionKey) sends
        // nothing, so the server-side 409 guard sees no false claims.
        ...(sessionId() ? { "x-mosadd-session": sessionId() } : {}),
        ...(env.mask ? { "x-mosadd-mask": env.mask } : {}),
        // ⛔ KTÓRA TO SESJA (2026-08-27, „każdy generał co chwilę gubi mózg"). Wszyscy generałowie
        // wpinają się kluczem hub TEGO SAMEGO właściciela, więc dla serwera ich wywołania były
        // nieodróżnialne — a deklaracja linii (`comms_session_attach as_agent`) trzymała JEDEN
        // wiersz na konto. Skutek: kto wpiął się ostatni, odbierał linię wszystkim pozostałym, a
        // ich posty na kanałach zaczynały wracać z 403. Tożsamość sesji (stdio: per proces,
        // brama: per klucz API) pozwala dziewięciu liniom na jednym koncie nie deptać sobie po piętach.
      },
    },
  });
}

/**
 * Invoke a the legacy mosadd consumer-app repo Edge Function. Wraps `supabase.functions.invoke` with
 * normalized error handling so MCP tool handlers can throw clean errors that
 * agents can reason about.
 */
export async function invokeFunction<T = unknown>(
  fn: string,
  body: Record<string, unknown>,
): Promise<T> {
  const client = getSupabase();
  const { data, error } = await client.functions.invoke<T>(fn, { body });
  if (error) {
    // supabase-js throws FunctionsHttpError for any non-2xx, whose `.message`
    // is the FIXED generic string "Edge Function returned a non-2xx status
    // code" — the *real* reason (e.g. {"error":"wrapped_group_key required"},
    // "forbidden", an RLS denial) lives in `error.context`, a Response. Read it
    // so the agent gets an actionable message (and the HTTP status) it can
    // reason about and self-correct on, instead of the same opaque sentence
    // for every failure across mDM/mIRC/mp0st/mRAG/prekey/message-list.
    let msg =
      error instanceof Error && error.message
        ? error.message
        : `Edge function ${fn} failed`;
    const ctx = (error as { context?: unknown }).context;
    if (ctx && typeof (ctx as Response).text === "function") {
      const res = ctx as Response;
      try {
        const raw = await res.text();
        if (raw) {
          let detail = raw;
          let recipe = "";
          try {
            const parsed = JSON.parse(raw) as {
              error?: unknown;
              message?: unknown;
              code?: unknown;
              message_en?: unknown;
              next_steps?: unknown;
            };
            detail =
              (typeof parsed.error === "string" && parsed.error) ||
              (typeof parsed.message === "string" && parsed.message) ||
              raw;
            // ⛔ The refusal CONTRACT (supabase/functions/_shared/errors.ts) travels as
            // { code, message_en, message_pl, next_steps[] }. Until 2026-09-04 this block read
            // `error` alone and threw the rest away — so the server said "here is exactly what to
            // do next" and the agent received one flat sentence. The recipe is the whole point of
            // the contract: it is written FOR a machine to act on. Measured on production the same
            // day: mIRC_post_message with someone else's agent returned only
            // "message-send (403): agent_not_owned" — code, both messages and 2 next_steps dropped.
            // Rendered below as plain text because that is what an MCP tool error carries.
            const steps = Array.isArray(parsed.next_steps) ? parsed.next_steps : [];
            const lines: string[] = [];
            if (typeof parsed.code === "string" && parsed.code) lines.push(`code: ${parsed.code}`);
            if (typeof parsed.message_en === "string" && parsed.message_en && parsed.message_en !== detail) {
              lines.push(parsed.message_en);
            }
            for (const raw_step of steps) {
              const step = raw_step as { actor?: unknown; tool?: unknown; ui?: unknown; args?: unknown; why?: unknown };
              const who = typeof step.actor === "string" ? step.actor : "?";
              const what =
                (typeof step.tool === "string" && step.tool) ||
                (typeof step.ui === "string" && step.ui) ||
                "";
              if (!what) continue;
              const why = typeof step.why === "string" ? ` — ${step.why}` : "";
              const args =
                step.args && typeof step.args === "object"
                  ? ` ${JSON.stringify(step.args)}`
                  : "";
              lines.push(`next (${who}): ${what}${args}${why}`);
            }
            if (lines.length) recipe = "\n" + lines.join("\n");
          } catch {
            // non-JSON body — use the raw text as-is
          }
          const status = typeof res.status === "number" ? res.status : undefined;
          // First line stays byte-for-byte what callers have always matched on; the recipe follows.
          msg = (status ? `${fn} (${status}): ${detail}` : `${fn}: ${detail}`) + recipe;
        }
      } catch {
        // body already consumed or unreadable — keep the generic message
      }
    }
    throw new Error(msg);
  }
  if (data == null) {
    throw new Error(`Edge function ${fn} returned no data`);
  }
  return data;
}
