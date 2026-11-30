/**
 * 30.11.2026 — agenci nie widzieli plików od człowieka: zrzut wrzucony do kanału razem z wiadomością tekstową leży
 * w metadanych wiadomości, message-list (mosADD) oddaje go jako `files` z podpisanym adresem (prawa czytającego),
 * a mIRC_list_messages / mDM_list nie przenosiły tego pola — agent widział sam tekst.
 *
 * Pilnowane:
 *   1. zrzut przy wiadomości tekstowej → attachments [{name, mime, size, url}] obok tekstu;
 *   2. plik szyfrowany → encrypted:true, url null; adres nie-https odrzucony;
 *   3. wiadomość bez plików → bez pola attachments;
 *   4. mDM_list i dostawca mDM przenoszą to samo pole.
 *
 * SABOTAŻ (30.11): `...(pliki ? { attachments: pliki } : {})` wycięte z mirc-messages.ts → czerwone 1 i 2.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { MosaddTool } from "../types.js";

const CHANNEL_ID = "6d0f1c1e-1111-4a2b-9c3d-000000000002";
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const URL1 = "https://api.example/storage/v1/object/sign/chat-files/u1/c1/screenshot.png?token=t";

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
          { id: "m-zrzut", sender_identity_id: "czlowiek", encrypted_payload: b64("zobacz, tu jest źle"), created_at: "2026-11-30T03:30:41Z",
            message_type: "txt", files: [{ name: "screenshot.png", mime: "image/png", size: 182044, url: URL1 }] },
          { id: "m-tajny", sender_identity_id: "czlowiek", encrypted_payload: b64("plik"), created_at: "2026-11-30T03:31:00Z",
            message_type: "file", files: [{ name: "a.pdf", mime: "application/pdf", size: 10, url: null, encrypted: true },
                                          { name: "b.png", mime: "image/png", size: 1, url: "http://bez-tls.example/b.png" }] },
          { id: "m-txt", sender_identity_id: "czlowiek", encrypted_payload: b64("sam tekst"), created_at: "2026-11-30T03:32:00Z", message_type: "txt" },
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
const czytaj = async () => ((await lista.handler({ channel_id: CHANNEL_ID }, ctx)) as { messages: Array<Record<string, unknown>> }).messages;

describe("pliki w kanale docierają do agenta", () => {
  it("1: zrzut przy wiadomości tekstowej → attachments z podpisanym adresem obok tekstu", async () => {
    const m = (await czytaj()).find((x) => x.id === "m-zrzut")!;
    expect(m.text).toBe("zobacz, tu jest źle");
    expect(m.attachments).toEqual([{ name: "screenshot.png", mime: "image/png", size: 182044, url: URL1 }]);
  });

  it("2: plik szyfrowany → encrypted:true bez url; adres nie-https odrzucony", async () => {
    const m = (await czytaj()).find((x) => x.id === "m-tajny")!;
    expect(m.attachments).toEqual([
      { name: "a.pdf", mime: "application/pdf", size: 10, url: null, encrypted: true },
      { name: "b.png", mime: "image/png", size: 1, url: null },
    ]);
  });

  it("3: wiadomość bez plików → bez pola attachments", async () => {
    const m = (await czytaj()).find((x) => x.id === "m-txt")!;
    expect(m).not.toHaveProperty("attachments");
  });

  it("4: mDM_list i dostawca mDM przenoszą to samo pole", () => {
    const prov = readFileSync(new URL("../providers/supabase-dm.ts", import.meta.url), "utf8");
    const tool = readFileSync(new URL("../tools/mdm.ts", import.meta.url), "utf8");
    expect(prov).toContain("files: attachmentsFrom(m.files)");
    expect(tool).toContain("...(m.files?.length ? { attachments: m.files } : {})");
    expect(lista.description).toContain("attachments: [{name, mime, size, url}]");
  });
});
