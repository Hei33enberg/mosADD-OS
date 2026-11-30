/**
 * file-read — read a file attached to a message (30.11.2026).
 *
 * mIRC_list_messages / mDM_list return `attachments: [{name, mime, size, url}]` with a signed link (~1 h). This turns one
 * attachment into something the model can use directly:
 *   - image (png, jpeg, gif, webp, up to 5 MB) → MCP image content (the model sees the picture);
 *   - text, Markdown, HTML, JSON, CSV, XML, YAML, logs → the text itself (up to 200 000 characters);
 *   - PDF → its link and type (fetch it to read; text extraction comes later);
 *   - audio → its link, plus the transcript when the message is a voice note;
 *   - anything else → its link and type.
 * An encrypted attachment has no link here: it is opened in the app.
 */
import type { MessageAttachment } from "./voice-format.js";

const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);
const IMAGE_MAX = 5 * 1024 * 1024;
const TEXT_MAX_BYTES = 2 * 1024 * 1024;
const TEXT_MAX_CHARS = 200_000;
const TEXT_EXT = /\.(txt|md|markdown|csv|tsv|json|html?|xml|ya?ml|log|ini|toml|ts|js|py|sql)$/i;

function isText(mime: string, name: string): boolean {
  const m = mime.toLowerCase();
  return m.startsWith("text/") || /(json|xml|csv|markdown|yaml|javascript|typescript|x-sh|sql)/.test(m) || TEXT_EXT.test(name);
}

export type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; arrayBuffer(): Promise<ArrayBuffer> }>;

export async function readAttachment(
  att: MessageAttachment,
  opts: { transcript?: string | null; fetchFn?: FetchLike } = {},
): Promise<Record<string, unknown>> {
  const meta = { name: att.name, mime: att.mime, size: att.size };
  if (att.encrypted) return { ...meta, encrypted: true, error: "This file is end-to-end encrypted. Open it in the mosADD app." };
  if (!att.url) return { ...meta, error: "No link for this file (you may not have access to it)." };
  const mime = (att.mime || "").toLowerCase();
  if (mime === "application/pdf" || /\.pdf$/i.test(att.name)) {
    return { ...meta, kind: "pdf", url: att.url, note: "PDF: fetch the link to read it. The link is valid for about an hour." };
  }
  if (mime.startsWith("audio/")) {
    return { ...meta, kind: "audio", url: att.url, transcript: opts.transcript ?? null };
  }
  const image = IMAGE_TYPES.has(mime) && (att.size === null || att.size <= IMAGE_MAX);
  const text = !image && isText(mime, att.name);
  if (!image && !text) return { ...meta, kind: "file", url: att.url, note: "Fetch the link to get the file. The link is valid for about an hour." };
  const f = opts.fetchFn ?? (fetch as unknown as FetchLike);
  const res = await f(att.url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) return { ...meta, url: att.url, error: `Could not fetch the file (HTTP ${res.status}). The link may have expired: list the messages again for a fresh one.` };
  const buf = Buffer.from(await res.arrayBuffer());
  if (image) {
    if (buf.length > IMAGE_MAX) return { ...meta, kind: "image", url: att.url, note: "Image larger than 5 MB: fetch the link to see it." };
    return {
      mcpContent: [
        { type: "text", text: JSON.stringify({ ...meta, kind: "image" }) },
        { type: "image", data: buf.toString("base64"), mimeType: mime },
      ],
    };
  }
  const cut = buf.length > TEXT_MAX_BYTES ? buf.subarray(0, TEXT_MAX_BYTES) : buf;
  let body = new TextDecoder("utf-8").decode(cut);
  const truncated = buf.length > TEXT_MAX_BYTES || body.length > TEXT_MAX_CHARS;
  if (body.length > TEXT_MAX_CHARS) body = body.slice(0, TEXT_MAX_CHARS);
  return { ...meta, kind: "text", text: body, truncated };
}
