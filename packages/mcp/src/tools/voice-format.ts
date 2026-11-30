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
}): { voice?: { transcript: string | null; audio_url: string | null; duration_ms: number | null } } {
  if (m.messageType !== "voice" && m.messageType !== "ptt") return {};
  return { voice: { transcript: m.transcript ?? null, audio_url: m.audioUrl ?? null, duration_ms: m.durationMs ?? null } };
}
