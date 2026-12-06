/**
 * askApproval — the tool side of the ONE approval gate (MCP audit 06.12, step 2).
 *
 * A dangerous agent action (block, unblock, report, later deletes and key changes) never runs on the
 * agent's word alone: the person approves it on their phone. The gate itself lives in the host
 * (`ctx.requestApproval`, injected by the mcp.mosadd.com gateway). This helper is what every tool calls,
 * so the rule is written once:
 *
 *   · "approved" → the tool acts;
 *   · "pending"  → the tool does NOTHING and tells the agent to call again with `approval_id`;
 *   · "denied", no gate in this host, or a gate that throws → the tool refuses and changes nothing.
 *
 * FAIL-CLOSED is the point: until the gateway ships its gate, these actions are refused with a clear
 * message — they never quietly go through.
 */
import type { ApprovalRequest, MosaddToolContext } from "../types.js";

export type ApprovalOutcome =
  | { go: true; approvalId: string }
  | { go: false; result: { status: "pending" | "refused"; action: string; message: string; approval_id?: string; approval_url?: string; expires_at?: string } };

export async function askApproval(ctx: MosaddToolContext, req: ApprovalRequest): Promise<ApprovalOutcome> {
  const refuse = (message: string): ApprovalOutcome => ({ go: false, result: { status: "refused", action: req.action, message } });
  if (typeof ctx.requestApproval !== "function") {
    return refuse(
      `"${req.action}" needs the account owner's approval on their phone, and this connection has no approval gate yet. Nothing was changed. Ask the person to do it in the mosADD app.`,
    );
  }
  let r;
  try {
    r = await ctx.requestApproval(req);
  } catch (e) {
    ctx.log("warn", "approval gate failed, refusing (fail-closed)", { action: req.action, error: String(e) });
    return refuse(`The approval gate did not answer, so "${req.action}" was not done. Nothing was changed. Try again later.`);
  }
  if (r?.status === "approved" && typeof r.approvalId === "string" && r.approvalId) return { go: true, approvalId: r.approvalId };
  if (r?.status === "pending") {
    return {
      go: false,
      result: {
        status: "pending",
        action: req.action,
        message: `Waiting for the account owner to approve on their phone. Nothing was changed yet. Call this tool again with approval_id "${r.approvalId}" after they approve.`,
        approval_id: r.approvalId,
        ...(r.url ? { approval_url: r.url } : {}),
        expires_at: r.expiresAt,
      },
    };
  }
  const reason = r?.status === "denied" && r.reason ? ` (${r.reason})` : "";
  return refuse(`The account owner did not approve "${req.action}"${reason}. Nothing was changed.`);
}
