/**
 * D43.422 (06.12.2026) — agent talks over PTT, not over voice notes, and keeps the floor discipline.
 *
 * Pilnowane:
 *   1. wolna podłoga → wiadomość typu `ptt` (audio jako załącznik, transkrypt jako tekst), podłoga oddana;
 *   2. ktoś nadaje → agent czeka w kolejce i wysyła DOPIERO po zwolnieniu podłogi (nigdy nie wchodzi w słowo);
 *   3. podłoga zajęta przez cały wait_ms → floor_busy, nic nie wysłane, agent zdjęty z kolejki;
 *   4. wysyłka padła → podłoga i tak oddana (agent nie blokuje kanału);
 *   5. over dłuższy niż tura na podłodze (30 s) odrzucony, zanim cokolwiek naciśnięte;
 *   6. DM: podłoga = pokój PTT rozmowy (ten sam co mTALK w apce), wiadomość do rozmówcy;
 *   7. podczas odtwarzania overa podłoga jest dalej agenta (kto nadaje = agent, drugi klawisz w kolejce), potem wolna.
 *
 * SABOTAŻ (06.12): w ptt-send.ts `let granted = first.granted || …` → `let granted = true` → czerwone 2 i 3;
 * usunięcie `await voice.releaseFloor(room)` z finally → czerwone 1, 3 i 4.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InMemoryVoiceProvider } from "../providers/memory-voice.js";
import { InMemoryMdmKeyStore } from "../crypto/mdm-session.js";
import type { DmProvider } from "@mosadd/providers";
import type { MosaddTool, MosaddToolContext } from "../types.js";

const CHANNEL = "D0193DE5-7A77-45D0-82E6-673EFFCC0077";
const ROOM = CHANNEL.toLowerCase();
const AGENT = "aaaaaaaa-0000-4000-8000-000000000001";
const KROL = "bbbbbbbb-0000-4000-8000-000000000002";

const sent: Array<{ fn: string; body: Record<string, unknown>; at: number }> = [];
let failSend = false;

vi.mock("../providers/supabase.js", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", anonKey: "anon", userJwt: "jwt" }),
  invokeFunction: async (fn: string, body: Record<string, unknown>) => {
    if (fn === "channel-manage") return { linked_space_id: "space-1" };
    if (fn === "message-send") {
      if (failSend) throw new Error("message-send 500");
      sent.push({ fn, body, at: Date.now() });
      return { message: { id: `m-${sent.length}`, created_at: "2026-12-06T21:30:00Z" } };
    }
    throw new Error(`unexpected edge function ${fn}`);
  },
}));
vi.mock("../providers/blob-upload.js", () => ({
  decodeBase64Body: (s: string) => Buffer.from(s, "base64"),
  uploadBlob: async (a: { kind: string; mime: string; prefix: string; duration_ms?: number }) => ({
    kind: a.kind, bucket: "voice-messages", path: `uid/${a.prefix}/x.ogg`, mime: a.mime, duration_ms: a.duration_ms ?? null, key_ref: null,
  }),
}));

const { pttSendTools, dmPttRoom, PTT_MAX_OVER_MS } = await import("../tools/ptt-send.js");
const tool = (n: string) => pttSendTools.find((t) => t.name === n) as MosaddTool;
const parse = (n: string, input: unknown) => (tool(n).inputSchema as { parse: (x: unknown) => unknown }).parse(input);

function ctxFor(voice: InMemoryVoiceProvider, selfId = AGENT): MosaddToolContext {
  return {
    options: { mode: "local", hubUrl: "https://mcp.mosadd.com" },
    providers: { dm: { selfId: async () => selfId } as unknown as DmProvider, keys: new InMemoryMdmKeyStore(), voice },
    log: () => {},
  };
}
const over = (extra: Record<string, unknown> = {}) => ({
  channel_id: CHANNEL, audio_base64: Buffer.from("OggS-opus").toString("base64"), duration_ms: 200, transcript: "Tu general, odbiór.", ...extra,
});

let agent: InMemoryVoiceProvider;
let krol: InMemoryVoiceProvider;
beforeEach(() => {
  sent.length = 0;
  failSend = false;
  agent = new InMemoryVoiceProvider(AGENT);
  krol = new InMemoryVoiceProvider(KROL);
  krol.shareRoomsWith(agent);
});

describe("mIRC_send_ptt — PTT z podłogą, nie głosówka", () => {
  it("1: wolna podłoga → typ ptt z transkryptem, podłoga oddana", async () => {
    const r = (await tool("mIRC_send_ptt").handler(parse("mIRC_send_ptt", over()), ctxFor(agent))) as Record<string, unknown>;
    expect(sent).toHaveLength(1);
    const b = sent[0].body;
    expect(b.message_type).toBe("ptt");
    expect(b.thread_id).toBe(`chat:${CHANNEL}`);
    expect((b.attachments as Array<{ bucket: string; duration_ms: number }>)[0]).toMatchObject({ bucket: "voice-messages", duration_ms: 200 });
    const env = JSON.parse(Buffer.from(String(b.encrypted_payload), "base64").toString("utf8"));
    expect(env).toMatchObject({ type: "ptt", text: "Tu general, odbiór." });
    expect(r.floor).toMatchObject({ room: ROOM });
    expect((await agent.floorState(ROOM)).holder).toBeNull();
  });

  it("2: Król nadaje → agent czeka w kolejce i mówi dopiero po zwolnieniu", async () => {
    expect((await krol.requestFloor(ROOM)).granted).toBe(true);
    let zwolnione = 0;
    setTimeout(() => { zwolnione = Date.now(); void krol.releaseFloor(ROOM); }, 600);
    await tool("mIRC_send_ptt").handler(parse("mIRC_send_ptt", over({ wait_ms: 5_000 })), ctxFor(agent));
    expect(sent).toHaveLength(1);
    expect(zwolnione).toBeGreaterThan(0);
    expect(sent[0].at).toBeGreaterThanOrEqual(zwolnione);
    expect((await agent.floorState(ROOM)).holder).toBeNull();
  });

  it("3: podłoga zajęta przez cały wait_ms → floor_busy, nic nie wysłane, agent poza kolejką", async () => {
    await krol.requestFloor(ROOM);
    await expect(tool("mIRC_send_ptt").handler(parse("mIRC_send_ptt", over({ wait_ms: 500 })), ctxFor(agent))).rejects.toThrow(/floor_busy/);
    expect(sent).toHaveLength(0);
    const s = await agent.floorState(ROOM);
    expect(s.holder).toBe(KROL);
    expect(s.queue).not.toContain(AGENT);
  });

  it("4: wysyłka padła → podłoga i tak oddana", async () => {
    failSend = true;
    await expect(tool("mIRC_send_ptt").handler(parse("mIRC_send_ptt", over()), ctxFor(agent))).rejects.toThrow(/message-send 500/);
    expect((await agent.floorState(ROOM)).holder).toBeNull();
  });

  it("5: over dłuższy niż tura na podłodze (30 s) odrzucony przed naciśnięciem", () => {
    expect(PTT_MAX_OVER_MS).toBe(30_000);
    expect(() => parse("mIRC_send_ptt", over({ duration_ms: 30_001 }))).toThrow();
    expect(() => parse("mIRC_send_ptt", over({ duration_ms: undefined }))).toThrow();
    expect(() => parse("mIRC_send_ptt", over({ transcript: "" }))).toThrow();
  });
});

describe("mDM_send_ptt — PTT w rozmowie 1:1", () => {
  it("6: podłoga = pokój PTT rozmowy, wiadomość ptt do rozmówcy", async () => {
    expect(dmPttRoom(KROL, AGENT)).toBe("mosadd-ptt-aaaaaaaa-bbbbbbbb");
    expect(dmPttRoom(AGENT, KROL)).toBe(dmPttRoom(KROL, AGENT));
    const r = (await tool("mDM_send_ptt").handler(parse("mDM_send_ptt", { to: KROL, audio_base64: "T2dnUw==", duration_ms: 100, transcript: "Odbiór." }), ctxFor(agent))) as Record<string, unknown>;
    expect(sent).toHaveLength(1);
    expect(sent[0].body).toMatchObject({ message_type: "ptt", space_id: "dm", recipient_account_id: KROL, thread_id: [AGENT, KROL].sort().join(":").replace(/^/, "dm:") });
    expect(r.floor).toMatchObject({ room: "mosadd-ptt-aaaaaaaa-bbbbbbbb" });
    expect((await agent.floorState("mosadd-ptt-aaaaaaaa-bbbbbbbb")).holder).toBeNull();
  });
});

describe("podłoga trzymana na czas overa", () => {
  it("7: w trakcie odtwarzania nadaje agent, drugi klawisz czeka; po overze podłoga wolna", async () => {
    const lot = tool("mIRC_send_ptt").handler(parse("mIRC_send_ptt", over({ duration_ms: 1_200 })), ctxFor(agent));
    await new Promise((r) => setTimeout(r, 300));
    expect(sent).toHaveLength(1);
    expect((await agent.floorState(ROOM)).holder).toBe(AGENT);
    expect((await krol.requestFloor(ROOM)).granted).toBe(false);
    const r = (await lot) as { floor: { held_ms: number } };
    expect(r.floor.held_ms).toBeGreaterThanOrEqual(1_150);
    expect((await krol.floorState(ROOM)).holder).toBe(KROL); // kolejka FIFO przekazała eter
  });
});
