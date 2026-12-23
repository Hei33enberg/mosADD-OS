/**
 * Line masks. One agent line can wear a named mask ("hub", "mail"); the line stays the sender and the
 * mask is only a label next to it. The hosted gateway puts the worn mask on the request
 * (SupabaseEnv.mask → `x-mosadd-mask`); message-send stamps it as `mosadd_ext_author: {okno: "mask"}`.
 * Reading it back lets an agent tell which mask of a line wrote a message.
 */
const MASK_NAME = /^[a-z0-9](?:[a-z0-9._-]{0,30}[a-z0-9])?$/;

export function isMaskName(value: unknown): value is string {
  return typeof value === "string" && MASK_NAME.test(value);
}

/** The mask a listed message was signed with, or undefined for every other message. */
export function maskFrom(row: { mosadd_via?: unknown; mosadd_ext_author?: unknown }): string | undefined {
  if (row.mosadd_via !== "agent") return undefined;
  let author = row.mosadd_ext_author;
  if (typeof author === "string") {
    try {
      author = JSON.parse(author);
    } catch {
      return undefined;
    }
  }
  const a = author as { okno?: unknown; nazwa?: unknown } | null | undefined;
  return a && typeof a === "object" && a.okno === "mask" && isMaskName(a.nazwa) ? a.nazwa : undefined;
}
