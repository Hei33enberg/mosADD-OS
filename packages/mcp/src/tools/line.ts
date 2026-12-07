/**
 * line_manage — the agent manages the user's agent and robot lines like a person does in the app (MCP audit 06.12,
 * step 4 #10; MCP step 7).
 *
 * Until now four things on the m0s drawer were app-only: a new agent / robot, switching a line on and off, removing
 * it, and the robot pairing code. Every action here calls the SAME edge function the app calls
 * (apps/web/src/hooks/useTunele.ts and components/agent/AddAgentWizard.tsx in the mosADD app repo), with the user's
 * JWT, so ownership is checked server-side exactly as for the person:
 *
 *   create          → agent-create         { name, kind, address?, role?, visibility: "private" }  (key returned ONCE)
 *   toggle          → mosadd-agent-toggle  { identity_id, enabled }
 *   rename          → mosadd-agent-rename  { agent_identity_id, address }  (the address before @mosadd.com)
 *   pair_robot_code → robot-pair           { action: "mint", identity_id }  (single-use code, 10 minutes)
 *   retire          → agent-retire         { identity_id }  ONLY after the owner approves on the phone (askApproval,
 *                     action "line.retire"). Retiring revokes the line's keys and takes it out of every channel. No gate
 *                     in the host, a gate that throws, "pending" or "denied" → nothing changes (fail-closed).
 *
 * ⛔ Required fields are checked BEFORE any call: a half-filled request never reaches the server.
 */

import { z } from "zod";
import type { MosaddTool, MosaddToolContext } from "../types.js";
import { getSupabase, invokeFunction, readSupabaseEnv } from "../providers/supabase.js";
import { selfIdentityId } from "../providers/self-identity.js";
import { askApproval } from "./approval.js";

export const LINE_ACTIONS = ["create", "toggle", "rename", "retire", "pair_robot_code"] as const;
type Akcja = (typeof LINE_ACTIONS)[number];

const input = z.object({
  action: z
    .enum(LINE_ACTIONS)
    .describe(
      "create: a new agent or robot line (needs `name`; returns its key ONCE). toggle: switch a line on or off (needs `identity_id`, `enabled`). rename: change a line's address (needs `identity_id`, `address`). retire: remove a line — needs the owner's approval on the phone. pair_robot_code: a single-use code that pairs a physical robot with one of your robot lines (needs `identity_id`; valid 10 minutes).",
    ),
  identity_id: z
    .string()
    .uuid()
    .optional()
    .describe("The line's identity id (from mDM_list_my_agents). For toggle, rename, retire, pair_robot_code."),
  name: z.string().min(1).max(60).optional().describe("For create: the line's display name."),
  kind: z.enum(["agent", "robot"]).optional().describe("For create: agent (default) or robot."),
  address: z
    .string()
    .min(1)
    .max(30)
    .optional()
    .describe(
      "For create (optional) and rename (required): the address before @mosadd.com — 1 or 3–30 lowercase letters, digits and hyphens.",
    ),
  role: z.string().max(200).optional().describe("For create (optional): one sentence on what this line does."),
  enabled: z.boolean().optional().describe("For toggle: true switches the line on, false switches it off."),
  approval_id: z
    .string()
    .optional()
    .describe("For retire: the approval_id returned by the first call, once the owner has approved on their phone."),
});

type Wejscie = z.infer<typeof input>;

const POTRZEBNE: Record<Akcja, readonly (keyof Wejscie)[]> = {
  create: ["name"],
  toggle: ["identity_id", "enabled"],
  rename: ["identity_id", "address"],
  retire: ["identity_id"],
  pair_robot_code: ["identity_id"],
};

/** Fields the action needs but the request lacks. Exported for the test. */
export function brakujacePolaLinii(w: Partial<Wejscie>): string[] {
  const akcja = w.action as Akcja | undefined;
  if (!akcja || !POTRZEBNE[akcja]) return [];
  return POTRZEBNE[akcja].filter((k) => w[k] === undefined || w[k] === null || w[k] === "");
}

/** What the owner sees on the phone: the line's name (or address), never a bare id when we can help it. */
async function lineLabel(id: string): Promise<string> {
  try {
    const { data } = await getSupabase().from("identities").select("display_name, m0ssad_email").eq("id", id).maybeSingle();
    const r = data as { display_name?: string | null; m0ssad_email?: string | null } | null;
    return (r?.display_name || r?.m0ssad_email || id).slice(0, 80);
  } catch {
    return id;
  }
}

async function zawolaj(fn: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await invokeFunction<Record<string, unknown> & { error?: unknown }>(fn, body);
  if (res && typeof res.error === "string") throw new Error(res.error);
  return res ?? {};
}

async function handler(w: Wejscie, ctx: MosaddToolContext): Promise<Record<string, unknown>> {
  const brak = brakujacePolaLinii(w);
  if (brak.length) throw new Error(`line_manage ${w.action} needs: ${brak.join(", ")}. Nothing was changed.`);

  readSupabaseEnv();
  if (w.action === "retire") {
    const ok = await askApproval(ctx, {
      action: "line.retire",
      actor: { identityId: await selfIdentityId() },
      subject: { kind: "line", id: w.identity_id!, label: await lineLabel(w.identity_id!) },
      summary: "The line is retired: its keys stop working and it leaves every channel. Its history stays.",
      ...(w.approval_id ? { approvalId: w.approval_id } : {}),
    });
    if (!ok.go) return ok.result;
    return zawolaj("agent-retire", { identity_id: w.identity_id });
  }
  ctx.log("debug", "line_manage", { action: w.action, identity_id: w.identity_id ?? null });

  switch (w.action) {
    case "create":
      return zawolaj("agent-create", {
        name: w.name!.trim(),
        kind: w.kind ?? "agent",
        visibility: "private",
        ...(w.address ? { address: w.address.trim().toLowerCase() } : {}),
        ...(w.role ? { role: w.role.trim() } : {}),
      });
    case "toggle":
      return zawolaj("mosadd-agent-toggle", { identity_id: w.identity_id, enabled: w.enabled === true });
    case "rename":
      return zawolaj("mosadd-agent-rename", { agent_identity_id: w.identity_id, address: w.address!.trim().toLowerCase() });
    case "pair_robot_code":
      return zawolaj("robot-pair", { action: "mint", identity_id: w.identity_id });
  }
}

export const lineTools: MosaddTool[] = [
  {
    name: "line_manage",
    title: "Agent and robot lines",
    description:
      "Manage the user's own agent and robot lines — the same actions as the m0s drawer in the mosADD app. action=create makes a new agent or robot line (name, optional address and role) and returns its key ONCE — store it, it cannot be shown again; toggle switches a line on or off (reversible); rename changes a line's address (the part before @mosadd.com; the key keeps working); pair_robot_code returns a single-use code (10 minutes) that a physical robot redeems to join one of your robot lines; retire removes a line only after the owner approves on their phone — the first call returns status pending with an approval_id; call again with that approval_id after they approve (no approval gate, or a refusal, means nothing changes). Only lines the user owns can be touched; ids come from mDM_list_my_agents.",
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false },
    requires: "network",
    inputSchema: input as unknown as z.ZodType<unknown>,
    handler: (w, ctx) => handler(w as Wejscie, ctx),
  },
];
