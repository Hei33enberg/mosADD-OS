/**
 * 30.11.2026 — agenci nie słyszeli PTT w kanałach mIRC. message-list (mosADD) oddaje przy notatce ptt/voice
 * `transcript` uprawnieniami czytającego (RLS ptt_transcripts: członek kanału), a mIRC_list_messages wyrzucał to pole:
 * agent dostawał sam „[voice note — 25s]”, choć transkrypt leżał w bazie.
 *
 * Pilnowane:
 *   1. notatka z transkryptem → text „[voice note — 25s] <transkrypcja>” + pole voice;
 *   2. notatka bez transkryptu (jeszcze się robi) → sam znacznik, voice.transcript = null;
 *   3. zwykły tekst bez zmian i bez pola voice;
 *   4. mDM_list składa text tą samą formułą (druga strona rozmowy słyszy).
 *
 * SABOTAŻ (30.11): `text: voiceText(…, glos.voice)` → `text: formatVoiceIfAny(…)` w mirc-messages.ts → czerwone 1.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { MosaddTool } from "../types.js";
import { voiceText } from "../tools/voice-format.js";

const CHANNEL_ID = "d0193de5-7a77-45d0-82e6-673effcc0077";
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const notatka = b64(JSON.stringify({ audio: "A".repeat(4000), mime: "audio/webm", dur: 25_000 }));

vi.mock("../crypto/channel-e2ee.js", () => ({
  decryptChannelPayload: async () => null,
  encryptChannelPayload: async () => null,
  unwrapEnvelopeText: (s: string) => s,
}));
vi.mock("../providers/supabase.js", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  invokeFunction: async (fn: string) => {
    if (fn === "channel-manage") return { linked_space_id: "space-1" };
    if (fn === "message-list") {
      return {
        messages: [
          { id: "m-ptt", sender_identity_id: "czlowiek", encrypted_payload: notatka, created_at: "2026-11-30T01:45:43Z",
            message_type: "ptt", transcript: "Szuflady mają się zamykać płynnie.", audio_url: null, duration_ms: null },
          { id: "m-ptt-w-drodze", sender_identity_id: "czlowiek", encrypted_payload: notatka, created_at: "2026-11-30T01:46:00Z",
            message_type: "ptt", transcript: null, audio_url: null, duration_ms: null },
          { id: "m-txt", sender_identity_id: "czlowiek", encrypted_payload: b64("zwykły tekst"), created_at: "2026-11-30T01:47:00Z",
            message_type: "txt" },
        ],
        next_before: null,
      };
    }
    throw new Error(`unexpected edge function ${fn}`);
  },
}));

const ctx = { log: () => {} } as never;
const { mircMessagesTools } = await import("../tools/mirc-messages.js");
const lista = mircMessagesTools.find((t) => t.name === "mIRC_list_messages") as MosaddTool;

describe("PTT w kanale dociera do agenta jako tekst", () => {
  it("1: notatka z transkryptem → „[voice note — 25s] <transkrypcja>” + pole voice", async () => {
    const r = (await lista.handler({ channel_id: CHANNEL_ID }, ctx)) as { messages: Array<Record<string, unknown>> };
    const m = r.messages.find((x) => x.id === "m-ptt")!;
    // D43.422 (06.12): over PTT czyta się „[PTT — …]”, nie „voice note”; pole voice niesie typ.
    expect(m.text).toBe("[PTT — 25s] Szuflady mają się zamykać płynnie.");
    expect(m.voice).toEqual({ type: "ptt", transcript: "Szuflady mają się zamykać płynnie.", audio_url: null, duration_ms: null });
  });

  it("2: notatka bez transkryptu → sam znacznik, transcript null", async () => {
    const r = (await lista.handler({ channel_id: CHANNEL_ID }, ctx)) as { messages: Array<Record<string, unknown>> };
    const m = r.messages.find((x) => x.id === "m-ptt-w-drodze")!;
    expect(m.text).toBe("[PTT — 25s]");
    expect((m.voice as { transcript: unknown }).transcript).toBeNull();
  });

  it("3: zwykły tekst bez zmian i bez pola voice", async () => {
    const r = (await lista.handler({ channel_id: CHANNEL_ID }, ctx)) as { messages: Array<Record<string, unknown>> };
    const m = r.messages.find((x) => x.id === "m-txt")!;
    expect(m.text).toBe("zwykły tekst");
    expect(m).not.toHaveProperty("voice");
  });

  it("4: voiceText — znacznik z czasu trwania, gdy payload nie niesie znacznika; mDM_list używa tej formuły", () => {
    expect(voiceText("<undecryptable>", { transcript: "raz dwa", duration_ms: 4_400 })).toBe("[voice note — 4s] raz dwa");
    expect(voiceText("", { transcript: "  ", duration_ms: null })).toBe("[voice note]");
    expect(voiceText("<undecryptable>", { type: "ptt", transcript: "odbiór", duration_ms: 13_000 })).toBe("[PTT — 13s] odbiór");
    expect(voiceText("[voice note — 13s]", { type: "ptt", transcript: null, duration_ms: null })).toBe("[PTT — 13s]");
    expect(voiceText("[voice note — 13s]", { type: "voice", transcript: null, duration_ms: null })).toBe("[voice note — 13s]");
    expect(voiceText("tekst", undefined)).toBe("tekst");
    const mdm = readFileSync(new URL("../tools/mdm.ts", import.meta.url), "utf8");
    expect(mdm).toContain("m.voice ? { ...m, text: voiceText(m.text, m.voice) } : m");
  });
});
