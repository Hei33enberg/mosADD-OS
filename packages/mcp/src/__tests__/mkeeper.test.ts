/**
 * mKEEPER_tasks + mKEEPER_notes (MCP audit D43.418, krok 4 #6–7, 2026-12-07).
 *
 * Pinned against the app's own rules (apps/web/src/lib/keptApi.ts, ircApi.ts, hooks/useDmThreads.ts in the app repo):
 *  - the owner id comes from the user JWT (`sub`), the source of an agent-written task is "agent";
 *  - from_message CHECKS first and never inserts a second row for the same message (partial unique index — no upsert);
 *  - every status change stamps updated_at (the column defaults only on INSERT);
 *  - an agent never hard-deletes a task: drop = status "dropped";
 *  - route moves inbox → doing and records kind/ref/label (space only for a channel);
 *  - the main notebook page is dm:<me>:<me>, new pages hang under it as kind=notebook;
 *  - a text block goes to mRAG as source_type "note" with the block id, like the app.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

type Wywolanie = { tabela: string; kroki: [string, unknown[]][] };
const wywolania: Wywolanie[] = [];
const doPamieci: Record<string, unknown>[] = [];
/** What the next query on a table resolves to (FIFO per table). */
const odpowiedzi: Record<string, { data: unknown; error: null | { message: string } }[]> = {};

function jwtZ(sub: string) {
  const b = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${b({ alg: "none" })}.${b({ sub })}.x`;
}

function budowniczy(tabela: string) {
  const w: Wywolanie = { tabela, kroki: [] };
  wywolania.push(w);
  const koniec = () => Promise.resolve(odpowiedzi[tabela]?.shift() ?? { data: null, error: null });
  const b: Record<string, unknown> = {};
  for (const m of ["select", "insert", "update", "delete", "eq", "neq", "in", "is", "order", "limit"]) {
    b[m] = (...a: unknown[]) => { w.kroki.push([m, a]); return b; };
  }
  b.single = () => { w.kroki.push(["single", []]); return koniec(); };
  b.maybeSingle = () => { w.kroki.push(["maybeSingle", []]); return koniec(); };
  b.then = (ok: (v: unknown) => unknown, zle: (e: unknown) => unknown) => koniec().then(ok, zle);
  return b;
}

vi.mock("../providers/supabase.js", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", anonKey: "anon", userJwt: jwtZ("user-1") }),
  getSupabase: () => ({ from: (t: string) => budowniczy(t) }),
  invokeFunction: (_fn: string, body: Record<string, unknown>) => { doPamieci.push({ fn: _fn, ...body }); return Promise.resolve({}); },
}));

const { mkeeperTools, ownerFromJwt, brakujacePola, brakujacePolaNotatek } = await import("../tools/mkeeper.js");
const tasks = mkeeperTools.find((t) => t.name === "mKEEPER_tasks")!;
const notes = mkeeperTools.find((t) => t.name === "mKEEPER_notes")!;
const ctx = { log: () => {} } as never;
const T = (i: Record<string, unknown>) => tasks.handler(tasks.inputSchema.parse(i), ctx) as Promise<Record<string, unknown>>;
const N = (i: Record<string, unknown>) => notes.handler(notes.inputSchema.parse(i), ctx) as Promise<Record<string, unknown>>;
const krok = (w: Wywolanie, m: string) => w.kroki.find(([k]) => k === m)?.[1];
const ID = "11111111-1111-4111-8111-111111111111";
const MSG = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  wywolania.length = 0;
  doPamieci.length = 0;
  for (const k of Object.keys(odpowiedzi)) delete odpowiedzi[k];
});

describe("mKEEPER_tasks", () => {
  it("add: owner from the JWT, source agent, trimmed body", async () => {
    odpowiedzi.mosadd_kept = [{ data: { id: ID, body: "Kupić mleko" }, error: null }];
    await T({ action: "add", body: "  Kupić mleko  " });
    expect(krok(wywolania[0], "insert")?.[0]).toEqual({ owner_user_id: "user-1", body: "Kupić mleko", source: "agent", source_message_id: null });
  });

  it("from_message: the same message twice gives the existing task, no second insert", async () => {
    odpowiedzi.mosadd_kept = [{ data: { id: ID, body: "x" }, error: null }];
    const r = await T({ action: "from_message", message_id: MSG, body: "x" });
    expect(r.already_kept).toBe(true);
    expect(wywolania.some((w) => krok(w, "insert"))).toBe(false);
    expect(krok(wywolania[0], "eq")).toEqual(["source_message_id", MSG]);
  });

  it("set_status stamps updated_at; drop sets dropped and never deletes", async () => {
    odpowiedzi.mosadd_kept = [{ data: { id: ID }, error: null }, { data: { id: ID }, error: null }];
    await T({ action: "set_status", id: ID, status: "done" });
    const zm = krok(wywolania[0], "update")?.[0] as Record<string, unknown>;
    expect(zm.status).toBe("done");
    expect(typeof zm.updated_at).toBe("string");
    await T({ action: "drop", id: ID });
    expect((krok(wywolania[1], "update")?.[0] as Record<string, unknown>).status).toBe("dropped");
    expect(wywolania.some((w) => krok(w, "delete"))).toBe(false);
  });

  it("route: inbox → doing, records the hand-over; space only for a channel", async () => {
    odpowiedzi.mosadd_kept = [{ data: { status: "inbox" }, error: null }, { data: { id: ID }, error: null }];
    await T({ action: "route", id: ID, kind: "mail", ref: "kasia@example.invalid", label: "Kasia", space_id: MSG });
    const zm = krok(wywolania[1], "update")?.[0] as Record<string, unknown>;
    expect(zm).toMatchObject({ status: "doing", routed_kind: "mail", routed_ref: "kasia@example.invalid", routed_to: "Kasia", routed_space_id: null });
  });

  it("a missing field is named, not sent to the database", async () => {
    await expect(T({ action: "set_status", id: ID })).rejects.toThrow(/needs status/);
    expect(wywolania).toHaveLength(0);
    expect(brakujacePola({ action: "route", id: ID })).toEqual(["kind", "ref", "label"]);
  });

  it("ownerFromJwt refuses a missing session", () => {
    expect(ownerFromJwt(jwtZ("abc"))).toBe("abc");
    expect(() => ownerFromJwt(undefined)).toThrow(/no user session/);
  });
});

describe("mKEEPER_notes", () => {
  it("pages: the main page dm:<me>:<me> first, then the notebook pages under it", async () => {
    odpowiedzi.identities = [{ data: [{ id: "agent-9", kind: "agent" }, { id: "me-1", kind: "person" }], error: null }];
    odpowiedzi.dm_threads = [{ data: [{ id: ID, thread_id: "dm:me-1:me-1:thread:x", label: "Plan" }], error: null }];
    const r = await N({ action: "pages" });
    const strony = r.pages as { thread_id: string; main?: boolean }[];
    expect(strony[0]).toMatchObject({ thread_id: "dm:me-1:me-1", main: true });
    expect(strony[1].thread_id).toBe("dm:me-1:me-1:thread:x");
    const w = wywolania.find((x) => x.tabela === "dm_threads")!;
    expect(w.kroki.filter(([k]) => k === "eq").map(([, a]) => a)).toEqual([["base_thread_id", "dm:me-1:me-1"], ["kind", "notebook"]]);
  });

  it("create_page: a kind=notebook thread under the self thread", async () => {
    odpowiedzi.identities = [{ data: [{ id: "me-1", kind: "person" }], error: null }];
    odpowiedzi.dm_threads = [{ data: { id: ID }, error: null }];
    await N({ action: "create_page", label: "Zakupy" });
    const wiersz = krok(wywolania.find((x) => x.tabela === "dm_threads")!, "insert")?.[0] as Record<string, unknown>;
    expect(wiersz).toMatchObject({ base_thread_id: "dm:me-1:me-1", creator_identity_id: "me-1", peer_identity_id: "me-1", label: "Zakupy", kind: "notebook" });
    expect(String(wiersz.thread_id)).toMatch(/^dm:me-1:me-1:thread:[0-9a-f-]{36}$/);
  });

  it("add_block: written by me, text indexed into mRAG as a note", async () => {
    odpowiedzi.identities = [{ data: [{ id: "me-1", kind: "person" }], error: null }];
    odpowiedzi.note_blocks = [{ data: { id: ID, content: "Mleko", thread_id: "dm:me-1:me-1", type: "todo" }, error: null }];
    await N({ action: "add_block", thread_id: "dm:me-1:me-1", type: "todo", content: "Mleko" });
    expect(krok(wywolania.find((x) => x.tabela === "note_blocks")!, "insert")?.[0]).toMatchObject({ type: "todo", content: "Mleko", checked: false, created_by: "me-1" });
    await Promise.resolve();
    expect(doPamieci[0]).toMatchObject({ fn: "rag-ingest-events", source_type: "note", source_id: ID, content_text: "Mleko" });
  });

  it("delete_block is soft (deleted_at), never a row delete", async () => {
    odpowiedzi.note_blocks = [{ data: { id: ID }, error: null }];
    await N({ action: "delete_block", block_id: ID });
    expect(Object.keys(krok(wywolania[0], "update")?.[0] as object)).toEqual(["deleted_at"]);
    expect(wywolania.some((w) => krok(w, "delete"))).toBe(false);
  });

  it("a missing field is named", async () => {
    await expect(N({ action: "blocks" })).rejects.toThrow(/needs thread_id/);
    expect(brakujacePolaNotatek({ action: "create_page" })).toEqual(["label"]);
  });
});
