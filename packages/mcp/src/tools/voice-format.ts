/**
 * voice-format — W4 (owner decision 16.09): a voice message to an agent should read like a note,
 * not like 500 KB of base64 in the text field.
 *
 * Voice/PTT messages (message_type "voice"/"ptt") carry a payload shaped
 * { audio, mime, dur } (base64 webm/mp4). Until then mDM_list/mIRC_list_messages
 * returned that raw JSON as text — the agent saw garbage instead of a recording.
 * Now it gets a short marker with the duration. The audio stays in the payload;
 * whoever wants to listen uses a voice tool (mDM_voice_note / transcription).
 */
export function formatVoiceIfAny(text: string): string {
  try {
    const obj = JSON.parse(text) as unknown;
    if (
      obj &&
      typeof obj === "object" &&
      typeof (obj as { audio?: unknown }).audio === "string" &&
      (obj as { audio: string }).audio.length > 1000 &&
      typeof (obj as { dur?: unknown }).dur === "number"
    ) {
      const s = Math.max(1, Math.round((obj as { dur: number }).dur / 1000));
      return `[voice note — ${s}s]`;
    }
  } catch {
    // nie JSON — zwykły tekst, zwróć bez zmian
  }
  return text;
}

/**
 * 15.11.2026 — głosówka niesie transkrypt i adres nagrania. message-list (mosADD) dokłada do
 * wiadomości voice/ptt pola transcript / audio_url / duration_ms (RLS czytającego); tu
 * przekazujemy je odbiorcy jako `voice`. Wcześniej agent widział sam podpis.
 */
export function voiceFields(m: {
  messageType?: string;
  transcript?: string | null;
  audioUrl?: string | null;
  durationMs?: number | null;
}): { voice?: { type: "voice" | "ptt"; transcript: string | null; audio_url: string | null; duration_ms: number | null } } {
  if (m.messageType !== "voice" && m.messageType !== "ptt") return {};
  // D43.422 (06.12): `type` odróżnia over PTT (walkie-talkie, gra sam) od głosówki (nagranie do kliknięcia).
  return { voice: { type: m.messageType, transcript: m.transcript ?? null, audio_url: m.audioUrl ?? null, duration_ms: m.durationMs ?? null } };
}

const VOICE_MARKER = /^\[(?:voice note|PTT) — \d+s\]$/;

/**
 * 30.11.2026 — agent ma USŁYSZEĆ PTT, nie zobaczyć podpis. Agenci czytają `text` (nasłuch, skille, mosty) —
 * pole `voice` widział tylko ten, kto o nie zapytał. Dla głosówki `text` = znacznik + transkrypt:
 * „[voice note — 25s] <transkrypcja>”. Bez transkryptu (jeszcze się robi / nagranie bez mowy) zostaje sam znacznik.
 * Transkrypt przychodzi z message-list uprawnieniami CZYTAJĄCEGO (RLS ptt_transcripts: uczestnik wątku / członek kanału),
 * więc obcy nie dostaje go ani w `voice`, ani w `text`.
 */
export function voiceText(
  text: string,
  voice?: { type?: "voice" | "ptt"; transcript: string | null; duration_ms: number | null } | null,
): string {
  if (!voice) return text;
  // D43.422: over PTT czyta się „[PTT — 13s]”, głosówka „[voice note — 13s]” — agent wie, czy to rozmowa na żywo, czy nagranie.
  const etykieta = voice.type === "ptt" ? "PTT" : "voice note";
  const marker = VOICE_MARKER.test(text)
    ? text.replace(/^\[(?:voice note|PTT)/, `[${etykieta}`)
    : typeof voice.duration_ms === "number" && voice.duration_ms > 0
      ? `[${etykieta} — ${Math.max(1, Math.round(voice.duration_ms / 1000))}s]`
      : `[${etykieta}]`;
  const t = typeof voice.transcript === "string" ? voice.transcript.trim() : "";
  return t ? `${marker} ${t}` : marker;
}

/** 30.11.2026 — plik w wiadomości (zrzut przy tekście, mDM_send_file, stary JSON kompozytora): message-list (mosADD)
 *  oddaje `files` z podpisanym adresem (~1 h) uprawnieniami czytającego; tu idą do agenta jako `attachments`.
 *  Zaszyfrowany plik: `encrypted: true`, `url: null`. */
export type MessageAttachment = { name: string; mime: string; size: number | null; url: string | null; encrypted?: true };

export function attachmentsFrom(raw: unknown): MessageAttachment[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: MessageAttachment[] = [];
  for (const f of raw.slice(0, 20)) {
    if (!f || typeof f !== "object") continue;
    const r = f as Record<string, unknown>;
    const url = typeof r.url === "string" && /^https:\/\//.test(r.url) ? r.url : null;
    out.push({
      name: typeof r.name === "string" && r.name ? r.name : "file",
      mime: typeof r.mime === "string" && r.mime ? r.mime : "application/octet-stream",
      size: typeof r.size === "number" && Number.isFinite(r.size) ? r.size : null,
      url,
      ...(r.encrypted === true ? { encrypted: true as const } : {}),
    });
  }
  return out.length ? out : undefined;
}

/** 30.11.2026 — reakcje na wiadomość (👍 od człowieka na wpis agenta): message-list (mosADD) oddaje `reactions`
 *  z prawami czytającego; tu idą do agenta jako `reactions: [{emoji, count, by: [identity_id]}]`. */
export type MessageReaction = { emoji: string; count: number; by: string[] };

export function reactionsFrom(raw: unknown): MessageReaction[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: MessageReaction[] = [];
  for (const r of raw.slice(0, 50)) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    if (typeof o.emoji !== "string" || !o.emoji || o.emoji.length > 16) continue;
    const by = Array.isArray(o.by) ? o.by.filter((x): x is string => typeof x === "string").slice(0, 200) : [];
    out.push({ emoji: o.emoji, count: typeof o.count === "number" && o.count > 0 ? o.count : by.length, by });
  }
  return out.length ? out : undefined;
}
