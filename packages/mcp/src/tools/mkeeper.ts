/**
 * mKEEPER — the user's TO-DO board (mosadd_kept), the same rows the KEEPER board in the app shows.
 *
 * MCP audit 06.12 (D43.418, krok 4 #6): mKEEPER had 3 of 15 app functions reachable by an agent. This tool closes
 * the task half: an agent reads the board, adds a task (also from a message), takes / finishes / returns it,
 * records where it was handed over, and drops it.
 *
 * ⛔ SAME RULES AS THE APP (apps/web/src/lib/keptApi.ts in the mosADD app repo) — one truth, not a second copy:
 *  - rows live in `mosadd_kept`, RLS = owner only; the gateway calls with the user's JWT, so an agent sees exactly
 *    what its owner sees and nothing else;
 *  - `from_message` CHECKS for an existing row with that source_message_id first, it never upserts: the unique key
 *    is a PARTIAL index and PostgREST cannot use it as an ON CONFLICT arbiter (the upsert would fail silently);
 *  - `updated_at` is stamped explicitly on every status change (the column has a default only on INSERT).
 * ⛔ NO HARD DELETE FROM AN AGENT. Deleting a row is irreversible; the app keeps it behind the person's own tap.
 *    `drop` sets status `dropped` (reversible — `set_status` brings it back). The audit marks delete "with consent".
 * ⛔ `route` RECORDS the hand-over (who / which channel / which address) and moves an `inbox` row to `doing`.
 *    Delivery itself is the agent's own send (mDM_send / mIRC_post_message / mAYL_send) — same order as the app:
 *    record AFTER a successful send, so a failed send never shows as "handed over".
 */

import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { MosaddTool } from "../types.js";
import { getSupabase, invokeFunction, readSupabaseEnv } from "../providers/supabase.js";

const KOLUMNY =
  "id, body, source, source_message_id, status, routed_to, routed_at, routed_kind, routed_ref, routed_space_id, created_at, due_at, updated_at";

const STATUS = ["inbox", "doing", "done", "dropped"] as const;
const UUID = z.string().uuid();

/** `sub` of the user JWT — the owner id the app writes into `owner_user_id`. RLS re-checks it server-side. */
export function ownerFromJwt(jwt: string | undefined): string {
  const part = String(jwt ?? "").split(".")[1];
  if (!part) throw new Error("mKEEPER_tasks: no user session — connect with a mosADD key first.");
  const json = JSON.parse(Buffer.from(part.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")) as { sub?: string };
  if (!json.sub) throw new Error("mKEEPER_tasks: the session has no user id.");
  return json.sub;
}

const AKCJE = ["list", "add", "from_message", "set_status", "route", "drop"] as const;

/** Flat object (the gateway publishes `.shape` as the JSON schema); which fields an action needs is checked below. */
const input = z.object({
  action: z.enum(AKCJE).describe("list | add | from_message | set_status | route | drop"),
  id: UUID.optional().describe("Task id (set_status, route, drop)."),
  body: z.string().min(1).max(4000).optional().describe("Task text, in the user's words (add, from_message)."),
  message_id: UUID.optional().describe("from_message: the chat message the task comes from (lets the person jump back to it)."),
  status: z.enum(STATUS).optional().describe("set_status: inbox = to do, doing = taken, done = finished, dropped = let go (reversible)."),
  statuses: z.array(z.enum(STATUS)).optional().describe("list: only these states. Omit for everything except dropped."),
  include_dropped: z.boolean().optional().describe("list: also return dropped tasks (default false)."),
  limit: z.number().int().min(1).max(200).optional().describe("list: default 50, newest first."),
  kind: z.enum(["agent", "channel", "mail"]).optional().describe("route: who got it — an agent (mDM), a channel (mIRC) or an e-mail address (mAYL)."),
  ref: z.string().min(1).max(320).optional().describe("route: identity id of the agent, channel id, or e-mail address."),
  label: z.string().min(1).max(120).optional().describe("route: readable name shown on the board, e.g. '#growth' or 'Kasia'."),
  space_id: UUID.optional().describe("route to a channel: its linked space id (never the channel's own id)."),
});

const POTRZEBNE: Record<(typeof AKCJE)[number], readonly string[]> = {
  list: [],
  add: ["body"],
  from_message: ["message_id", "body"],
  set_status: ["id", "status"],
  route: ["id", "kind", "ref", "label"],
  drop: ["id"],
};

/** Missing fields for the action, by name — so the agent gets a fixable error, not a null from the database. */
export function brakujacePola(w: Record<string, unknown>): string[] {
  return (POTRZEBNE[w.action as (typeof AKCJE)[number]] ?? []).filter((k) => w[k] === undefined || w[k] === "");
}

type Wejscie = z.infer<typeof input>;

async function handler(w: Wejscie): Promise<unknown> {
  const brak = brakujacePola(w);
  if (brak.length) throw new Error(`mKEEPER_tasks: action=${w.action} needs ${brak.join(", ")}.`);
  const env = readSupabaseEnv();
  const kept = () => getSupabase(env).from("mosadd_kept");
  const zmiana = async (id: string, pola: Record<string, unknown>) => {
    const { data, error } = await kept().update({ ...pola, updated_at: new Date().toISOString() }).eq("id", id).select(KOLUMNY).maybeSingle();
    if (error) throw new Error(`mKEEPER_tasks: ${error.message}`);
    if (!data) throw new Error("mKEEPER_tasks: no such task on your board.");
    return { task: data };
  };

  switch (w.action) {
    case "list": {
      let q = kept().select(KOLUMNY).order("created_at", { ascending: false }).limit(w.limit ?? 50);
      if (w.statuses?.length) q = q.in("status", w.statuses);
      else if (!w.include_dropped) q = q.neq("status", "dropped");
      const { data, error } = await q;
      if (error) throw new Error(`mKEEPER_tasks: ${error.message}`);
      return { tasks: data ?? [] };
    }
    case "add":
    case "from_message": {
      const body = (w.body ?? "").trim();
      if (!body) throw new Error("mKEEPER_tasks: empty task.");
      const zrodlo = w.action === "from_message" ? w.message_id ?? null : null;
      if (zrodlo) {
        const { data: juz, error: e1 } = await kept().select(KOLUMNY).eq("source_message_id", zrodlo).limit(1).maybeSingle();
        if (e1) throw new Error(`mKEEPER_tasks: ${e1.message}`);
        if (juz) return { task: juz, already_kept: true };
      }
      const { data, error } = await kept()
        .insert({ owner_user_id: ownerFromJwt(env.userJwt), body, source: "agent", source_message_id: zrodlo })
        .select(KOLUMNY)
        .single();
      if (error) throw new Error(`mKEEPER_tasks: ${error.message}`);
      return { task: data };
    }
    case "set_status":
      return zmiana(w.id!, { status: w.status });
    case "drop":
      return zmiana(w.id!, { status: "dropped" });
    case "route": {
      const { data: wiersz, error: e1 } = await kept().select("status").eq("id", w.id!).maybeSingle();
      if (e1) throw new Error(`mKEEPER_tasks: ${e1.message}`);
      if (!wiersz) throw new Error("mKEEPER_tasks: no such task on your board.");
      const status = (wiersz as { status: string }).status === "inbox" ? "doing" : (wiersz as { status: string }).status;
      return zmiana(w.id!, {
        status,
        routed_to: w.label,
        routed_at: new Date().toISOString(),
        routed_kind: w.kind,
        routed_ref: w.ref,
        routed_space_id: w.kind === "channel" ? w.space_id ?? null : null,
      });
    }
  }
}

// ═══════════════════════════════ mKEEPER_notes — strony i bloki notatnika ═══════════════════════════════
//
// Audit 06.12 krok 4 #7. Same storage as the app (apps/web/src/lib/ircApi.ts listBlocks/createBlock/updateBlock/
// deleteBlock + hooks/useDmThreads.ts createThread/archiveThread in the mosADD app repo):
//  - the main notebook page is the self thread `dm:<me>:<me>`; every other page is a `dm_threads` row with
//    kind='notebook' and base_thread_id = that self thread (thread_id = `<base>:thread:<uuid>`);
//  - blocks are rows of `note_blocks` (plain text — the notebook is not an E2EE chat), ordered by `sort`;
//  - text blocks are indexed into mRAG exactly like the app does (source_type 'note', source_id = block id);
//  - delete is SOFT (`deleted_at`), like the app — the row stays, it only drops out of the notebook.

const TYPY_BLOKU = ["heading", "text", "todo", "divider"] as const;
const AKCJE_NOTATEK = ["pages", "create_page", "archive_page", "blocks", "add_block", "edit_block", "delete_block"] as const;

const notesInput = z.object({
  action: z.enum(AKCJE_NOTATEK).describe("pages | create_page | archive_page | blocks | add_block | edit_block | delete_block"),
  thread_id: z.string().min(1).max(300).optional().describe("Page id from action=pages (blocks, add_block). The main page is listed first."),
  page_id: UUID.optional().describe("archive_page: the page's row id from action=pages (the main page cannot be archived)."),
  label: z.string().min(1).max(120).optional().describe("create_page: page name."),
  block_id: UUID.optional().describe("edit_block, delete_block."),
  type: z.enum(TYPY_BLOKU).optional().describe("add_block / edit_block: heading, text (default), todo (a tickable line) or divider."),
  content: z.string().max(20000).optional().describe("add_block / edit_block: block text."),
  checked: z.boolean().optional().describe("todo blocks: ticked or not."),
});

type WejscieNotatek = z.infer<typeof notesInput>;

const POTRZEBNE_NOTATKI: Record<(typeof AKCJE_NOTATEK)[number], readonly string[]> = {
  pages: [],
  create_page: ["label"],
  archive_page: ["page_id"],
  blocks: ["thread_id"],
  add_block: ["thread_id"],
  edit_block: ["block_id"],
  delete_block: ["block_id"],
};

export function brakujacePolaNotatek(w: Record<string, unknown>): string[] {
  return (POTRZEBNE_NOTATKI[w.action as (typeof AKCJE_NOTATEK)[number]] ?? []).filter((k) => w[k] === undefined || w[k] === "");
}

/** The person's own identity (kind person first) — the app writes it as created_by and builds the self thread from it. */
async function mojaTozsamosc(sb: ReturnType<typeof getSupabase>, uid: string): Promise<string> {
  const { data, error } = await sb.from("identities").select("id, kind").eq("user_id", uid);
  if (error) throw new Error(`mKEEPER_notes: ${error.message}`);
  const lista = (data ?? []) as { id: string; kind: string | null }[];
  const ja = lista.find((r) => r.kind === "person") ?? lista[0];
  if (!ja) throw new Error("mKEEPER_notes: this account has no identity yet — open mosADD once first.");
  return ja.id;
}

function doPamieci(blockId: string, tekst: string | null | undefined, threadId: string, typ: string | undefined) {
  const t = String(tekst ?? "").trim();
  if (!t || typ === "divider") return;
  void invokeFunction("rag-ingest-events", { source_type: "note", source_id: blockId, content_text: t, thread_id: threadId, metadata: { block_type: typ ?? "text" } }).catch(() => undefined);
}

async function notesHandler(w: WejscieNotatek): Promise<unknown> {
  const brak = brakujacePolaNotatek(w);
  if (brak.length) throw new Error(`mKEEPER_notes: action=${w.action} needs ${brak.join(", ")}.`);
  const env = readSupabaseEnv();
  const sb = getSupabase(env);
  const blad = (e: { message: string } | null) => { if (e) throw new Error(`mKEEPER_notes: ${e.message}`); };

  switch (w.action) {
    case "pages": {
      const ja = await mojaTozsamosc(sb, ownerFromJwt(env.userJwt));
      const glowna = `dm:${ja}:${ja}`;
      const { data, error } = await sb.from("dm_threads").select("id, thread_id, label, color, pin_order, created_at")
        .eq("base_thread_id", glowna).eq("kind", "notebook").is("archived_at", null)
        .order("pin_order", { ascending: true, nullsFirst: false }).order("created_at", { ascending: true });
      blad(error);
      return { pages: [{ id: null, thread_id: glowna, label: null, main: true }, ...(data ?? [])] };
    }
    case "create_page": {
      const ja = await mojaTozsamosc(sb, ownerFromJwt(env.userJwt));
      const glowna = `dm:${ja}:${ja}`;
      const { data, error } = await sb.from("dm_threads").insert({
        thread_id: `${glowna}:thread:${randomUUID()}`, base_thread_id: glowna,
        creator_identity_id: ja, peer_identity_id: ja, label: (w.label ?? "").trim() || null, kind: "notebook",
      }).select("id, thread_id, label, created_at").single();
      blad(error);
      return { page: data };
    }
    case "archive_page": {
      const { data, error } = await sb.from("dm_threads").update({ archived_at: new Date().toISOString() })
        .eq("id", w.page_id!).eq("kind", "notebook").select("id").maybeSingle();
      blad(error);
      if (!data) throw new Error("mKEEPER_notes: no such page in your notebook.");
      return { archived: true, page_id: w.page_id };
    }
    case "blocks": {
      const { data, error } = await sb.from("note_blocks").select("id, thread_id, parent_id, sort, type, content, checked, created_at, updated_at")
        .eq("thread_id", w.thread_id!).is("deleted_at", null).order("sort", { ascending: true });
      blad(error);
      return { blocks: data ?? [] };
    }
    case "add_block": {
      const ja = await mojaTozsamosc(sb, ownerFromJwt(env.userJwt));
      const typ = w.type ?? "text";
      const { data, error } = await sb.from("note_blocks").insert({
        thread_id: w.thread_id!, type: typ, content: w.content ?? null, checked: typ === "todo" ? !!w.checked : false,
        sort: Date.now(), parent_id: null, assignee_identity_id: null, created_by: ja,
      }).select("id, thread_id, sort, type, content, checked, created_at").single();
      blad(error);
      const b = data as { id: string; content: string | null; thread_id: string; type: string };
      doPamieci(b.id, b.content, b.thread_id, b.type);
      return { block: data };
    }
    case "edit_block": {
      const zmiana: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (w.content !== undefined) zmiana.content = w.content;
      if (w.checked !== undefined) zmiana.checked = w.checked;
      if (w.type !== undefined) zmiana.type = w.type;
      if (Object.keys(zmiana).length === 1) throw new Error("mKEEPER_notes: edit_block needs content, checked or type.");
      const { data, error } = await sb.from("note_blocks").update(zmiana).eq("id", w.block_id!).is("deleted_at", null)
        .select("id, thread_id, type, content, checked, updated_at").maybeSingle();
      blad(error);
      if (!data) throw new Error("mKEEPER_notes: no such block in your notebook.");
      const b = data as { id: string; content: string | null; thread_id: string; type: string };
      if (w.content !== undefined) doPamieci(b.id, b.content, b.thread_id, b.type);
      return { block: data };
    }
    case "delete_block": {
      const { data, error } = await sb.from("note_blocks").update({ deleted_at: new Date().toISOString() })
        .eq("id", w.block_id!).is("deleted_at", null).select("id").maybeSingle();
      blad(error);
      if (!data) throw new Error("mKEEPER_notes: no such block in your notebook.");
      return { deleted: true, block_id: w.block_id };
    }
  }
}

export const mkeeperTools: MosaddTool[] = [
  {
    name: "mKEEPER_tasks",
    title: "TO-DO board (mKEEPER)",
    description:
      "The user's TO-DO board — the same tasks the KEEPER board in the mosADD app shows. action=list reads it (newest first, dropped hidden unless asked); add writes a task; from_message keeps a chat message as a task (calling it twice for the same message returns the existing task); set_status moves a task between inbox / doing / done / dropped; route records who the task was handed to (send it first with mDM_send, mIRC_post_message or mAYL_send, then call route); drop lets a task go (reversible with set_status). Permanent deletion stays with the person in the app.",
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    requires: "network",
    inputSchema: input as unknown as z.ZodType<unknown>,
    handler: (w) => handler(w as Wejscie),
  },
  {
    name: "mKEEPER_notes",
    title: "Notebook pages and blocks (mKEEPER)",
    description:
      "The user's notebook — the same pages and blocks the mKEEPER notebook in the mosADD app shows. action=pages lists pages (the main page first); create_page adds a page; archive_page hides one (not the main page); blocks reads a page's blocks in order; add_block writes a heading / text / todo / divider line; edit_block changes text, type or the todo tick; delete_block removes a block from the notebook (soft delete, like the app). Text blocks are indexed into mRAG like in the app.",
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    requires: "network",
    inputSchema: notesInput as unknown as z.ZodType<unknown>,
    handler: (w) => notesHandler(w as WejscieNotatek),
  },
];
