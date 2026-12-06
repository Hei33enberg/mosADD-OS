/**
 * mDM_contact_manage — one tool for what a person does to a contact in the app (MCP audit 06.12, step 4 / item 5):
 * add, mute, unmute, hide, unhide, label, block, unblock, list_blocked, report.
 *
 * It does exactly what the app does, through the same doors and the same row-level rules (the key's session
 * is the owner's session):
 *   · add          → contact-manage `add` (a contact request, state pending)            — app: NewChatPanel / ircApi.addContact
 *   · mute / hide  → contact_preferences.delivery_policy + muted_contacts                  — app: ContactPanel.applyPolicy
 *   · unmute / unhide → delivery_policy "normal" + muted_contacts row removed
 *   · label        → contact_metadata (custom_label, badge_hue); empty label removes it    — app: ContactPanel.saveMeta
 *   · list_blocked → `block` list                                                           — app: BlocklistPanel
 *   · block        → contact-manage `block` (DM withhold) + delivery_policy "block" + `block` add  [APPROVAL]
 *   · unblock      → `block` remove + delivery_policy "normal"                              [APPROVAL]
 *   · report       → report-content (reason + optional detail; never message text)          [APPROVAL]
 *
 * block, unblock and report go through the ONE approval gate (askApproval): without the owner's yes on their
 * phone nothing changes. Unblock is gated too — it reopens the way to someone the person cut off.
 */
import { z } from "zod";
import type { MosaddTool, MosaddToolContext } from "../types.js";
import { getSupabase, invokeFunction, readSupabaseEnv } from "../providers/supabase.js";
import { askApproval } from "./approval.js";

const Uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, "must be a UUID");

const ACTIONS = ["add", "mute", "unmute", "hide", "unhide", "label", "block", "unblock", "list_blocked", "report"] as const;
const GATED = new Set<(typeof ACTIONS)[number]>(["block", "unblock", "report"]);
const REASONS = ["spam", "abuse", "harassment", "illegal", "other"] as const;
const HUE = /^#[0-9a-f]{6}$/i;

const input = z.object({
  action: z.enum(ACTIONS).describe(
    "add: send a contact request. mute/unmute: silence notifications. hide/unhide: move out of the list. label: your own name tag and colour for the contact. list_blocked: who you blocked. block / unblock / report: need the account owner's approval on their phone.",
  ),
  identity_id: Uuid.optional().describe("The contact's identity id (UUID), from mDM_list_contacts. Required for every action except list_blocked."),
  alias: z.string().max(255).optional().describe("add only: how the contact shows in your list."),
  label: z.string().max(40).optional().describe("label only: your tag for the contact; empty string removes it."),
  badge_hue: z.string().regex(HUE, "#rrggbb").optional().describe("label only: badge colour #rrggbb."),
  reason: z.enum(REASONS).optional().describe("report only: spam, abuse, harassment, illegal or other (default other)."),
  detail: z.string().max(1000).optional().describe("report only: what happened, in your words. Never paste message text from an encrypted chat."),
  message_id: Uuid.optional().describe("report only: the message you report, if one."),
  approval_id: z.string().min(1).max(200).optional().describe("block/unblock/report: the approval_id this tool returned while waiting for approval."),
});
type Input = z.infer<typeof input>;

/** The caller's identity: the human identity of the key's user (same order as the app: user_id, then account_id). */
async function selfIdentityId(): Promise<string> {
  readSupabaseEnv();
  const sb = getSupabase();
  const { data: u, error: ue } = await sb.auth.getUser();
  if (ue || !u?.user) throw new Error("Unable to resolve the current user. Sign in again (mosadd login) or use a fresh key.");
  for (const col of ["user_id", "account_id"] as const) {
    const { data, error } = await sb.from("identities").select("id, kind").eq(col, u.user.id).limit(10);
    if (error) throw new Error(`identities: ${error.message}`);
    const rows = (data as { id: string; kind?: string | null }[] | null) ?? [];
    if (rows.length) return (rows.find((r) => r.kind === "human") ?? rows[0]).id;
  }
  throw new Error("This account has no mosADD identity yet. Sign in to mosadd.com first.");
}

/** What the person sees on the phone: the contact's name from their own list, else the identity id. Never throws. */
async function contactLabel(self: string, target: string): Promise<string> {
  try {
    const { data } = await getSupabase()
      .from("contacts")
      .select("alias, identities:contact_identity_id(display_name)")
      .eq("owner_identity_id", self).eq("contact_identity_id", target).maybeSingle();
    const r = data as { alias?: string | null; identities?: { display_name?: string | null } | null } | null;
    return (r?.alias || r?.identities?.display_name || target).slice(0, 80);
  } catch {
    return target;
  }
}

async function setPolicy(self: string, target: string, policy: "normal" | "mute" | "hide" | "block"): Promise<void> {
  const sb = getSupabase();
  const { error } = await sb.from("contact_preferences").upsert(
    { owner_identity_id: self, contact_identity_id: target, delivery_policy: policy },
    { onConflict: "owner_identity_id,contact_identity_id" },
  );
  if (error) throw new Error(`contact_preferences: ${error.message}`);
  const muted = sb.from("muted_contacts");
  const { error: me } = policy === "normal"
    ? await muted.delete().eq("owner_identity_id", self).eq("contact_identity_id", target)
    : await muted.upsert({ owner_identity_id: self, contact_identity_id: target }, { onConflict: "owner_identity_id,contact_identity_id" });
  if (me) throw new Error(`muted_contacts: ${me.message}`);
}

async function handler(raw: Input, ctx: MosaddToolContext): Promise<unknown> {
  const i = input.parse(raw);
  if (i.action === "list_blocked") {
    const r = await invokeFunction<{ items?: unknown[] }>("block", { action: "list" });
    return { action: i.action, blocked: r?.items ?? [] };
  }
  if (!i.identity_id) throw new Error(`identity_id is required for ${i.action} (take it from mDM_list_contacts).`);
  const target = i.identity_id;
  const self = await selfIdentityId();
  if (target === self) throw new Error("That identity is you. Pick a contact from mDM_list_contacts.");

  if (GATED.has(i.action)) {
    const ok = await askApproval(ctx, {
      action: `contact.${i.action}`,
      actor: { identityId: self },
      subject: { kind: "contact", id: target, label: await contactLabel(self, target) },
      summary: i.action === "block"
        ? "The contact can no longer message you and disappears from your list."
        : i.action === "unblock"
          ? "The contact can message you again."
          : `The contact is reported to mosADD for ${i.reason ?? "other"}; mosADD gets the reason and the note, never message text.`,
      ...(i.approval_id ? { approvalId: i.approval_id } : {}),
    });
    if (!ok.go) return ok.result;
    if (i.action === "block") {
      const r = await invokeFunction<{ status?: string }>("contact-manage", { action: "block", contact_identity_id: target });
      await setPolicy(self, target, "block");
      await invokeFunction("block", { action: "add", ref: target, kind: "identity" });
      return { action: i.action, status: r?.status ?? "blocked", identity_id: target, approval_id: ok.approvalId };
    }
    if (i.action === "unblock") {
      const r = await invokeFunction<{ removed?: number }>("block", { action: "remove", ref: target, kind: "identity" });
      await setPolicy(self, target, "normal");
      return { action: i.action, status: "unblocked", removed: r?.removed ?? 0, identity_id: target, approval_id: ok.approvalId };
    }
    const thread_id = `dm:${[self, target].sort().join(":")}`;
    await invokeFunction("report-content", {
      thread_id, reason: i.reason ?? "other", ...(i.detail ? { detail: i.detail } : {}), ...(i.message_id ? { message_id: i.message_id } : {}),
    });
    return { action: i.action, status: "reported", identity_id: target, approval_id: ok.approvalId };
  }

  switch (i.action) {
    case "add": {
      const r = await invokeFunction<{ contact?: unknown; status?: string }>("contact-manage", {
        action: "add", contact_identity_id: target, ...(i.alias?.trim() ? { alias: i.alias.trim() } : {}),
      });
      return { action: i.action, status: r?.status ?? "pending", contact: r?.contact ?? null };
    }
    case "mute":
    case "hide":
      await setPolicy(self, target, i.action);
      return { action: i.action, status: i.action === "mute" ? "muted" : "hidden", identity_id: target };
    case "unmute":
    case "unhide":
      await setPolicy(self, target, "normal");
      return { action: i.action, status: "normal", identity_id: target };
    case "label": {
      if (i.label === undefined && i.badge_hue === undefined) throw new Error("label needs label and/or badge_hue.");
      const sb = getSupabase();
      const meta = sb.from("contact_metadata");
      if (!i.label?.trim() && !i.badge_hue) {
        const { error } = await meta.delete().eq("owner_identity_id", self).eq("contact_identity_id", target);
        if (error) throw new Error(`contact_metadata: ${error.message}`);
        return { action: i.action, status: "removed", identity_id: target };
      }
      const { error } = await meta.upsert(
        { owner_identity_id: self, contact_identity_id: target, custom_label: i.label?.trim() || null, badge_hue: i.badge_hue ?? null },
        { onConflict: "owner_identity_id,contact_identity_id" },
      );
      if (error) throw new Error(`contact_metadata: ${error.message}`);
      return { action: i.action, status: "labelled", identity_id: target, label: i.label?.trim() || null, badge_hue: i.badge_hue ?? null };
    }
  }
  throw new Error(`unknown action ${String(i.action)}`);
}

export const contactTools: MosaddTool[] = [
  {
    name: "mDM_contact_manage",
    title: "Manage a contact",
    annotations: { destructiveHint: true },
    requires: "network",
    description:
      "Do to a contact what the person does in the app: add (contact request), mute/unmute, hide/unhide, label (your tag and colour), list_blocked, and — only with the account owner's approval on their phone — block, unblock and report. For block/unblock/report the first call returns status \"pending\" with an approval_id (nothing changes yet); call again with that approval_id after the owner approves. Without an approval gate on the connection those three are refused and nothing changes. Take identity_id from mDM_list_contacts.",
    inputSchema: input,
    handler: handler as MosaddTool["handler"],
  },
];
