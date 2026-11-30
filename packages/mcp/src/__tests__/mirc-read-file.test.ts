/**
 * 30.11.2026 — 3.0.3: agent reads a file from a message and sees reactions on messages.
 *
 * Pilnowane:
 *   1. mIRC_list_messages oddaje reactions [{emoji, count, by}] obok tekstu; wiadomość bez reakcji — bez pola;
 *   2. mIRC_read_file: obraz → treść obrazu MCP (base64 + mimeType), pobrany z podpisanego adresu;
 *   3. tekst → tekst; PDF → link z typem (bez pobierania); plik szyfrowany → błąd „open in the app”, bez pobierania;
 *   4. nieznana wiadomość albo indeks → jasny błąd; mDM_list / mDM_read_file mają to samo.
 *
 * SABOTAŻ (30.11): `...(reakcje ? { reactions: reakcje } : {})` wycięte z mirc-messages.ts → czerwone 1;
 * gałąź obrazu w file-read.ts zwraca link zamiast obrazu → czerwone 2.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MosaddTool } from "../types.js";

const CH = "6d0f1c1e-1111-4a2b-9c3d-000000000003";
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const U_IMG = "https://api.example/storage/v1/object/sign/chat-files/u/c/zrzut.png?token=t";
const U_TXT = "https://api.example/storage/v1/object/sign/chat-files/u/c/notatka.md?token=t";
const U_PDF = "https://api.example/storage/v1/object/sign/chat-files/u/c/plan.pdf?token=t";

vi.mock("../crypto/channel-e2ee.js", () => ({
  decryptChannelPayload: async () => null, encryptChannelPayload: async () => null, unwrapEnvelopeText: (s: string) => s,
}));
vi.mock("../providers/supabase.js", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  invokeFunction: async (fn: string) => {
    if (fn === "channel-manage") return { linked_space_id: "space-1" };
    if (fn === "message-list") return {
      messages: [
        { id: "m-1", sender_identity_id: "agent", encrypted_payload: b64("raport gotowy"), created_at: "2026-11-30T04:40:00Z", message_type: "txt",
          reactions: [{ emoji: "👍", count: 1, by: ["czlowiek"] }] },
        { id: "m-2", sender_identity_id: "czlowiek", encrypted_payload: b64("zobacz"), created_at: "2026-11-30T04:41:00Z", message_type: "txt",
          files: [{ name: "zrzut.png", mime: "image/png", size: PNG.length, url: U_IMG }, { name: "notatka.md", mime: "text/markdown", size: 9, url: U_TXT },
                  { name: "plan.pdf", mime: "application/pdf", size: 100, url: U_PDF }, { name: "tajny.png", mime: "image/png", size: 5, url: null, encrypted: true }] },
      ],
      next_before: null,
    };
    throw new Error(`unexpected edge function ${fn}`);
  },
}));

const pobrane: string[] = [];
vi.stubGlobal("fetch", async (url: string) => {
  pobrane.push(url);
  const body = url === U_IMG ? PNG : Buffer.from("# Notatka", "utf8");
  return { ok: true, status: 200, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.length) };
});
afterEach(() => { pobrane.length = 0; });

const ctx = { log: () => {} } as never;
const { mircMessagesTools } = await import("../tools/mirc-messages.js");
const t = (n: string) => mircMessagesTools.find((x) => x.name === n) as MosaddTool;

describe("3.0.3: reakcje i odczyt pliku", () => {
  it("1: mIRC_list_messages oddaje reactions; bez reakcji — bez pola", async () => {
    const r = (await t("mIRC_list_messages").handler({ channel_id: CH }, ctx)) as { messages: Array<Record<string, unknown>> };
    expect(r.messages.find((m) => m.id === "m-1")!.reactions).toEqual([{ emoji: "👍", count: 1, by: ["czlowiek"] }]);
    expect(r.messages.find((m) => m.id === "m-2")).not.toHaveProperty("reactions");
  });

  it("2: obraz → treść obrazu MCP z podpisanego adresu", async () => {
    const r = (await t("mIRC_read_file").handler({ channel_id: CH, message_id: "m-2", index: 0 }, ctx)) as { mcpContent: Array<Record<string, unknown>> };
    expect(r.mcpContent[1]).toEqual({ type: "image", data: PNG.toString("base64"), mimeType: "image/png" });
    expect(JSON.parse(String(r.mcpContent[0].text))).toMatchObject({ name: "zrzut.png", kind: "image" });
    expect(pobrane).toEqual([U_IMG]);
  });

  it("3: tekst → tekst; PDF → link bez pobierania; szyfrowany → błąd bez pobierania", async () => {
    expect(await t("mIRC_read_file").handler({ channel_id: CH, message_id: "m-2", index: 1 }, ctx)).toMatchObject({ kind: "text", text: "# Notatka", truncated: false });
    expect(await t("mIRC_read_file").handler({ channel_id: CH, message_id: "m-2", index: 2 }, ctx)).toMatchObject({ kind: "pdf", url: U_PDF });
    expect(await t("mIRC_read_file").handler({ channel_id: CH, message_id: "m-2", index: 3 }, ctx)).toMatchObject({ encrypted: true, error: expect.stringContaining("app") });
    expect(pobrane).toEqual([U_TXT]);
  });

  it("4: nieznana wiadomość / indeks → jasny błąd; mDM ma to samo", async () => {
    await expect(t("mIRC_read_file").handler({ channel_id: CH, message_id: "brak" }, ctx)).rejects.toThrow(/not among the last 200/);
    await expect(t("mIRC_read_file").handler({ channel_id: CH, message_id: "m-1" }, ctx)).rejects.toThrow(/no attachment #0/);
    const mdm = readFileSync(new URL("../tools/mdm.ts", import.meta.url), "utf8");
    const prov = readFileSync(new URL("../providers/supabase-dm.ts", import.meta.url), "utf8");
    expect(mdm).toContain('name: "mDM_read_file"');
    expect(mdm).toContain("...(m.reactions?.length ? { reactions: m.reactions } : {})");
    expect(prov).toContain("reactions: reactionsFrom(m.reactions)");
  });
});
