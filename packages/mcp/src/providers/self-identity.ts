/**
 * selfIdentityId — the identity the key acts for: the human identity of the key's user, asked the same way the app asks
 * (identities.user_id first, then account_id; the human row wins when there are several). One copy for every tool that
 * needs "who am I" (mDM_contact_manage, line_manage approvals).
 */
import { getSupabase, readSupabaseEnv } from "./supabase.js";

/** The caller's identity: the human identity of the key's user (same order as the app: user_id, then account_id). */
export async function selfIdentityId(): Promise<string> {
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
