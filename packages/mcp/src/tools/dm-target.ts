/**
 * Who an mDM tool really writes to (or reads from): the `to` / `contact_id` of every mDM tool → the peer
 * and the thread.
 *
 * INCIDENT 2026-12-08 12:09Z: an agent passed a THREAD id as `to` (`mDM_send_unencrypted({ to: "dm:<a>:<b>" })`).
 * `dmThreadId(self, to)` sorted the two strings and built `dm:<self>:dm:<a>:<b>` — a thread no app shows as a
 * conversation — and the tool answered "delivered". The server (message-send, mosADD) now refuses or redirects
 * that; this module fixes it at the source, so the tool result names the thread the message really went to.
 *
 * The rule (the same as the server's `_shared/dmAdresat.ts`):
 *  - `to` = a DM thread id `dm:<a>:<b>[:label]` and the caller is one of the two parties → the peer is the other
 *    party and the message goes to THAT thread (an explicit `thread_label` wins over the thread's own label);
 *  - a DM thread the caller is not part of → refused (`DM_THREAD_NOT_YOURS`);
 *  - a DM thread id of any other shape (one party, `dm:` nested inside) → refused (`DM_RECIPIENT_NOT_IDENTITY`);
 *  - a channel / room / mail thread id (`chat:…`, `room:…`, `privroom:…`, `email:…`) → refused with the tool
 *    that does post there;
 *  - anything else is an identity id, exactly as before. Its shape (UUID) is checked by the server: other
 *    lanes (radio, in-memory) use their own ids, so this module does not guess.
 * Nothing is sent when a refusal is thrown.
 */

/** Same alphabet as `thread_label`; a party id or a label segment never is `dm`. */
const SEGMENT = /^[A-Za-z0-9._-]{1,120}$/;
const OTHER_THREAD = /^(chat|room|privroom|email):/i;

export type DmTarget = {
  /** The other party (your own id for a note to self). */
  peerId: string;
  /** The thread the message goes to / is read from. */
  threadId: string;
  /** true = `to` was a thread id and was resolved to its other party. */
  fromThread: boolean;
};

const LIST_CONTACTS = "next (agent): mDM_list_contacts — lists every contact with its identity_id; pass that id as `to`.";

function refusal(code: string, text: string, next: string): Error {
  const e = new Error(`${text} Nothing was sent.\ncode: ${code}\n${next}`);
  (e as Error & { code?: string }).code = code;
  return e;
}

/** Deterministic DM thread id from a pair of identities (sorted) — the shape every mDM tool uses. */
export function dmThreadId(selfId: string, otherId: string, label?: string): string {
  const [a, b] = [selfId, otherId].sort();
  return label ? `dm:${a}:${b}:${label}` : `dm:${a}:${b}`;
}

export function dmTarget(selfId: string, ref: string, label?: string): DmTarget {
  const raw = String(ref ?? "").trim();
  if (OTHER_THREAD.test(raw)) {
    throw refusal(
      "DM_RECIPIENT_IS_A_CHANNEL",
      `\`to\` "${raw.slice(0, 80)}" is a channel or room thread, not a person.`,
      "next (agent): mIRC_post_message — posts to a channel (pass the id after `chat:` as channel_id).",
    );
  }
  if (!/^dm:/i.test(raw)) {
    return { peerId: raw, threadId: dmThreadId(selfId, raw, label), fromThread: false };
  }

  const [a, b, ...rest] = raw.slice(3).split(":");
  const segmentOk = (s: string | undefined) => !!s && SEGMENT.test(s) && s.toLowerCase() !== "dm";
  if (!segmentOk(a) || !segmentOk(b) || !rest.every(segmentOk)) {
    throw refusal(
      "DM_RECIPIENT_NOT_IDENTITY",
      `\`to\` must be the recipient's identity_id or a DM thread id you are part of (dm:<id>:<id>); got "${raw.slice(0, 120)}".`,
      LIST_CONTACTS,
    );
  }
  const me = selfId.trim().toLowerCase();
  const al = a!.toLowerCase();
  const bl = b!.toLowerCase();
  if (me !== al && me !== bl) {
    throw refusal(
      "DM_THREAD_NOT_YOURS",
      `You are not one of the two people in the DM thread "${raw.slice(0, 120)}", so you cannot write to it. Pass \`to\` as the recipient's identity_id.`,
      LIST_CONTACTS,
    );
  }
  const peerId = al === bl ? selfId : al === me ? b! : a!;
  const threadLabel = label ?? (rest.length ? rest.join(":") : undefined);
  return { peerId, threadId: `dm:${a}:${b}${threadLabel ? `:${threadLabel}` : ""}`, fromThread: true };
}
