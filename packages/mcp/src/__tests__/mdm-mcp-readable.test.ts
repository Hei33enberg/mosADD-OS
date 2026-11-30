/**
 * LOCK (27.09.2026, follow-up fix after independent verification of the mDM gateway path):
 * a message sent by mDM_send from MCP must be READABLE for the sender and for the recipient — on EVERY
 * key of the same identity, not only on the one that sent it — and the app must tell the TRUTH
 * when it cannot show something.
 *
 * What was measured on 27.09:
 *   1. mDM_send through the gateway created a NEW identity on every call (in-memory keystore per HTTP request).
 *   2. The first fix (alpha.53) gave a stable identity per API KEY and let an agent line
 *      replace its bundle in the directory. An identity has MANY active keys (one agent identity: 8, all
 *      used within 3 days; 7 of 17 agents have several), so the bundle jumped between identities:
 *      the s1. copy opened only under the key that wrote it, and the r1. copies stopped
 *      opening for the recipient after the next send with another key.
 *   3. alpha.53 also wrote `txt` + s1. under the API-key seed on a PERSON's key — the app
 *      (mdmE2ee.ts readOwnMdmMessage) does not open such a copy and gave a FALSE reason
 *      ("sent from another device" / "unlock your identity") instead of "sent by MCP".
 *
 * Fix at the source = the owner's rule (20.09: no E2EE on internal conversations): when one
 * side of the conversation is an agent line, the DM goes IN THE CLEAR — the app does the same (peerIsAgent).
 * Plain text is readable by every key of the line and by the recipient's app on every device; no bundle is
 * needed, so there is nothing to replace. Person↔person stays E2EE, and MCP on a person's
 * key does NOT touch the bundle from their app, writes no s1. copy and marks the envelope `text`.
 *
 * Real cryptography (X3DH + Double Ratchet + AES-GCM + HKDF from @mosadd/crypto), no fake
 * ciphers. Every gateway "request" = a FRESH server with the given API key — like the gateway handler.
 */

import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import type { DmProvider, DmListArgs, DmListResult, DmSendResult } from "@mosadd/providers";
import { deriveHkdfKey, fromBase64, toBase64 } from "@mosadd/crypto";
import { mdmTools } from "../tools/mdm.js";
import { createMosaddServer, defaultProviders } from "../server.js";
import {
  SeededMdmKeyStore,
  decryptFromPeer,
  deriveMdmSeedFromSecret,
  deriveOwnMaterialFromSeed,
  encryptForPeer,
  fetchVerifiedBundle,
  sealForPeerRecoverable,
  serializePublicBundle,
  type MdmKeyStore,
} from "../crypto/mdm-session.js";
import type { DmMessageExt, DmSendArgsExt } from "../providers/supabase-dm.js";
import { InMemoryVoiceProvider } from "../providers/memory-voice.js";
import type { MosaddToolContext } from "../types.js";

// ---- a backend shaped like message-send / message-list / prekey directory / identities ----

type Row = {
  id: string;
  senderId: string;
  to: string;
  threadId: string;
  payload: Uint8Array;
  messageType: string;
  selfPayload: string | null;
  recipientSelfPayload: string | null;
};

class Backend {
  readonly rows: Row[] = [];
  readonly bundles = new Map<string, Uint8Array>();
  readonly kinds = new Map<string, string>();
  publishes = 0;
}

class Lane implements DmProvider {
  constructor(private readonly b: Backend, private readonly me: string) {}
  async selfId() { return this.me; }
  async selfKind() { return this.b.kinds.get(this.me) ?? null; }
  async peerKind(id: string) { return this.b.kinds.get(id) ?? null; }
  async send(args: DmSendArgsExt): Promise<DmSendResult> {
    const id = `m${this.b.rows.length + 1}`;
    this.b.rows.push({
      id,
      senderId: this.me,
      to: args.to,
      threadId: args.threadId,
      payload: args.payload,
      messageType: args.messageType ?? "text",
      selfPayload: args.selfPayload ?? null,
      recipientSelfPayload: args.recipientSelfPayload ?? null,
    });
    return { id, deliveredAt: new Date(0).toISOString() };
  }
  async list(args: DmListArgs): Promise<DmListResult> {
    // message_list_v2: self_payload only to its sender, recipient_self_payload only to the others.
    const messages: DmMessageExt[] = this.b.rows
      .filter((r) => r.threadId === args.threadId)
      .map((r) => ({
        id: r.id,
        senderId: r.senderId,
        payload: r.payload,
        timestamp: new Date(0).toISOString(),
        threadId: r.threadId,
        messageType: r.messageType,
        selfPayload: r.senderId === this.me ? r.selfPayload : null,
        recipientSelfPayload: r.senderId !== this.me ? r.recipientSelfPayload : null,
      }));
    return { messages, nextCursor: null };
  }
  async publishPrekeyBundle(bundle: Uint8Array) {
    this.b.publishes += 1;
    this.b.bundles.set(this.me, bundle);
  }
  async fetchPrekeyBundle(peerId: string) { return this.b.bundles.get(peerId) ?? null; }
}

const tool = (name: string) => {
  const t = mdmTools.find((x) => x.name === name);
  if (!t) throw new Error(`tool ${name} not found`);
  return t.handler;
};

const noopLog: MosaddToolContext["log"] = () => {};

/** One gateway request: a FRESH provider registry built from the API key, like handler.ts. */
function gatewayRequest(b: Backend, me: string, apiKey: string): MosaddToolContext {
  const providers = defaultProviders(
    { dm: new Lane(b, me), voice: new InMemoryVoiceProvider(me) },
    { mdmSecret: apiKey },
  );
  return { options: { mode: "cloud", hubUrl: "https://mcp.mosadd.com", apiKey }, providers, log: noopLog };
}

/** The app of a person: a seed-anchored keystore with its bundle published (login did it). */
async function appOf(b: Backend, me: string, seedByte: number) {
  const keys = new SeededMdmKeyStore(new Uint8Array(32).fill(seedByte));
  b.bundles.set(me, serializePublicBundle(await keys.getOwnMaterial()));
  b.kinds.set(me, "human");
  return keys;
}

/** What the app shows for a plaintext row (ircApi decodePayload: base64 → UTF-8 text). */
const appPlaintext = (row: Row) => new TextDecoder().decode(row.payload);

// ---- the app's decisions, algorithm-for-algorithm from apps/web/src/lib/mdmE2ee.ts ----
// (the drift check at the bottom compares these lines with the app's source on origin/main)

async function appOpenAesGcm(tag: string, keyBytes: Uint8Array, sealed: string | null): Promise<string | null> {
  if (!sealed || !sealed.startsWith(tag)) return null;
  const packed = fromBase64(sealed.slice(tag.length));
  if (packed.length <= 12) return null;
  const key = await crypto.subtle.importKey("raw", keyBytes as BufferSource, { name: "AES-GCM" }, false, ["decrypt"]);
  try {
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: packed.slice(0, 12) }, key, packed.slice(12));
    return new TextDecoder().decode(pt);
  } catch {
    return null;
  }
}

/**
 * readOwnMdmMessage (f95557f), for a device that holds the owner's app seed. Steps 2 (this
 * device's sent memory) is empty by construction: the message was sent by MCP, not this device.
 */
async function appReadOwn(
  appSeed: Uint8Array,
  appKeys: MdmKeyStore,
  myIdentityId: string,
  row: Row,
): Promise<{ text: string; reason: null } | { text: null; reason: "key" | "agent" | "device" }> {
  const selfKey = await deriveHkdfKey(appSeed, { info: new TextEncoder().encode("mosadd-mdm-self-read"), length: 32 });
  const zKopii = await appOpenAesGcm("s1.", selfKey, row.selfPayload);
  if (zKopii != null) return { text: zKopii, reason: null };
  const maKlucz = true;
  const para = row.threadId.slice(3).split(":thread:")[0]!.split(":");
  const doSiebie = para.length === 2 && para[0] === myIdentityId && para[1] === myIdentityId;
  if (doSiebie && maKlucz) {
    try {
      return { text: new TextDecoder().decode(await decryptFromPeer(appKeys, myIdentityId, row.payload)), reason: null };
    } catch { /* fall through */ }
  }
  const kopiaDlaMnie = doSiebie || (!!row.selfPayload && row.selfPayload.startsWith("s1."));
  if (!maKlucz && kopiaDlaMnie) return { text: null, reason: "key" };
  return { text: null, reason: row.messageType === "text" ? "agent" : "device" };
}

const KEY_A = "mosadd_sk_live_0123456789abcdef0123456789abcdef";
const KEY_B = "mosadd_sk_live_fedcba9876543210fedcba9876543210"; // a second key, active in parallel, same line
const LINE = "agent-line-identity";
const OWNER = "owner-identity";
const PEER = "peer-human-identity";

type SendOut = {
  message_id: string;
  encrypted: boolean;
  mode: string;
  identity: string;
  sender_copy: boolean;
  recipient_copy: boolean;
};
type ListOut = { messages: Array<{ text: string; sender_identity_id: string; encrypted: boolean }> };

describe("mDM_send from MCP — readable on every key, true reasons in the app (lock 27.09)", () => {
  it("KAT: the identity derived from the seed is bit for bit the one the app derives", async () => {
    const seed = new Uint8Array(32).map((_, i) => i + 1);
    const m = await deriveOwnMaterialFromSeed(seed);
    // computed with @noble/curves+hashes 2.0.1 from the mosADD tree (the same ones the web client uses)
    expect(toBase64(m.identity.publicKey)).toBe("kGJhDa1OHhlUYRQ0ZgztQfIucOPLxkdOK2iBJpNEWEU=");
    expect(toBase64(m.signingIdentity.publicKey)).toBe("4XxF9XwcOS25C+G8oS/NGXor6ahKsOklnpq3JUQHfVY=");
    expect(toBase64(m.signedPrekey.pair.publicKey)).toBe("0/QU9p52caXSkyjLx/PH4C/9A/UzOZaPRecMtVBQj0Y=");
    expect(m.signedPrekey.id).toBe(1);
    expect(m.oneTimePrekeys).toHaveLength(0);
    expect(toBase64((await new SeededMdmKeyStore(seed).getSelfKeyBytes())!)).toBe(
      "M3XnFLHiETCzgVS+X/Uvl52BhWL9l1EsorKIOXvmKjI=",
    );
  });

  it("two gateway requests with the same key = ONE identity (not a new one per call)", async () => {
    const b = new Backend();
    const a = await gatewayRequest(b, LINE, KEY_A).providers.keys.getOwnMaterial();
    const c = await gatewayRequest(b, LINE, KEY_A).providers.keys.getOwnMaterial();
    expect(toBase64(a.identity.publicKey)).toBe(toBase64(c.identity.publicKey));
    expect(toBase64(a.signedPrekey.pair.publicKey)).toBe(toBase64(c.signedPrekey.pair.publicKey));
  });

  it("agent line, TWO keys alternating: plain txt, every key reads everything, the owner reads in the app, directory untouched", async () => {
    const b = new Backend();
    b.kinds.set(LINE, "agent");
    await appOf(b, OWNER, 7);

    const s1 = (await tool("mDM_send")({ to: OWNER, text: "report from key A" }, gatewayRequest(b, LINE, KEY_A))) as SendOut;
    const s2 = (await tool("mDM_send")({ to: OWNER, text: "report from key B" }, gatewayRequest(b, LINE, KEY_B))) as SendOut;
    const s3 = (await tool("mDM_send")({ to: OWNER, text: "key A again" }, gatewayRequest(b, LINE, KEY_A))) as SendOut;
    for (const s of [s1, s2, s3]) {
      expect(s).toMatchObject({ encrypted: false, mode: "plaintext_agent_lane", sender_copy: true, recipient_copy: true, identity: "untouched" });
    }

    // Key directory: ZERO writes — the line has no bundle, so there is nothing to switch.
    expect(b.publishes).toBe(0);
    expect(b.bundles.has(LINE)).toBe(false);

    for (const row of b.rows) {
      expect(row.messageType).toBe("txt");
      expect(row.selfPayload).toBeNull();
      expect(row.recipientSelfPayload).toBeNull();
    }
    // The owner in the app, on ANY device: plain text, no keys and no ratchet.
    expect(b.rows.map(appPlaintext)).toEqual(["report from key A", "report from key B", "key A again"]);

    // Sender: EVERY key of the line, fresh request (empty sent memory), reads ALL three.
    for (const k of [KEY_A, KEY_B]) {
      const read = (await tool("mDM_list")({ contact_id: OWNER }, gatewayRequest(b, LINE, k))) as ListOut;
      expect(read.messages.map((m) => m.text)).toEqual(["report from key A", "report from key B", "key A again"]);
    }
  });

  it("the line's own thread (dm:me:me): written with key A, read with key B", async () => {
    const b = new Backend();
    b.kinds.set(LINE, "agent");
    await tool("mDM_send")({ to: LINE, text: "note to self" }, gatewayRequest(b, LINE, KEY_A));
    const row = b.rows.at(-1)!;
    expect(row.threadId).toBe(`dm:${LINE}:${LINE}`);
    expect(row.messageType).toBe("txt");
    const read = (await tool("mDM_list")({ contact_id: LINE }, gatewayRequest(b, LINE, KEY_B))) as ListOut;
    expect(read.messages.map((m) => m.text)).toEqual(["note to self"]);
    expect(b.publishes).toBe(0);
  });

  it("a person writes through MCP TO an agent line: in the clear (like peerIsAgent in the app)", async () => {
    const b = new Backend();
    b.kinds.set(LINE, "agent");
    await appOf(b, OWNER, 7);
    const s = (await tool("mDM_send")({ to: LINE, text: "instruction" }, gatewayRequest(b, OWNER, KEY_A))) as SendOut;
    expect(s.mode).toBe("plaintext_agent_lane");
    expect(appPlaintext(b.rows.at(-1)!)).toBe("instruction");
    const lineRead = (await tool("mDM_list")({ contact_id: OWNER }, gatewayRequest(b, LINE, KEY_B))) as ListOut;
    expect(lineRead.messages.map((m) => m.text)).toEqual(["instruction"]);
  });

  it("a PERSON's key to a person: E2EE, app bundle untouched, no s1., type `text` — the app gives the TRUE reason", async () => {
    const b = new Backend();
    const ownerSeed = new Uint8Array(32).fill(7);
    const ownerApp = await appOf(b, OWNER, 7);
    const ownerBundle = toBase64(b.bundles.get(OWNER)!);
    const peerApp = await appOf(b, PEER, 5);

    const s = (await tool("mDM_send")({ to: PEER, text: "secret" }, gatewayRequest(b, OWNER, KEY_A))) as SendOut;
    expect(s).toMatchObject({ encrypted: true, mode: "e2ee", identity: "foreign", sender_copy: false, recipient_copy: false });
    const row = b.rows.at(-1)!;
    expect(row.messageType).toBe("text");
    expect(row.selfPayload).toBeNull();
    expect(appPlaintext(row)).not.toContain("secret");
    expect(b.publishes).toBe(0);
    expect(toBase64(b.bundles.get(OWNER)!)).toBe(ownerBundle);

    // The recipient reads through the ratchet (the envelope carries an X3DH header to THEIR app bundle).
    expect(new TextDecoder().decode(await decryptFromPeer(peerApp, OWNER, row.payload))).toBe("secret");
    // The owner in the app: no content (MCP does not know the app seed) and the reason is TRUE.
    expect(await appReadOwn(ownerSeed, ownerApp, OWNER, row)).toEqual({ text: null, reason: "agent" });
  });

  // 29.09 (owner decision 28.09: no encryption on agent-line conversations): a note to self from MCP goes IN THE CLEAR —
  // until 28.09 it was an E2EE envelope the app opened with seed keys; now there is nothing to open.
  it("a person's key, note to self: plain txt — the app reads bare text on every device", async () => {
    const b = new Backend();
    await appOf(b, OWNER, 7);
    const s = (await tool("mDM_send")({ to: OWNER, text: "note to self from MCP" }, gatewayRequest(b, OWNER, KEY_A))) as SendOut;
    expect(s).toMatchObject({ encrypted: false, mode: "plaintext_agent_lane", identity: "untouched" });
    const row = b.rows.at(-1)!;
    expect(row.messageType).toBe("txt");
    expect(row.selfPayload).toBeNull();
    expect(appPlaintext(row)).toBe("note to self from MCP");
    expect(b.publishes).toBe(0);
  });

  it("a person WITHOUT a bundle: MCP does not publish on its own (neither mDM_send nor autoPublishKeys); an explicit mDM_publish_keys may", async () => {
    const b = new Backend();
    b.kinds.set(OWNER, "human");
    await appOf(b, PEER, 5);
    const s = (await tool("mDM_send")({ to: PEER, text: "x" }, gatewayRequest(b, OWNER, KEY_A))) as SendOut;
    expect(s.identity).toBe("absent");
    expect(b.bundles.has(OWNER)).toBe(false);

    createMosaddServer({ apiKey: KEY_A, autoPublishKeys: true, providers: { dm: new Lane(b, OWNER), voice: new InMemoryVoiceProvider(OWNER) } });
    await new Promise((r) => setTimeout(r, 50));
    expect(b.bundles.has(OWNER)).toBe(false);
    expect(b.publishes).toBe(0);

    const p = (await tool("mDM_publish_keys")({}, gatewayRequest(b, OWNER, KEY_A))) as { published: boolean; identity: string };
    expect(p).toMatchObject({ published: true, identity: "published" });
  });

  it("an explicit mDM_publish_keys on a person's key does NOT overwrite the app bundle", async () => {
    const b = new Backend();
    await appOf(b, OWNER, 7);
    const before = toBase64(b.bundles.get(OWNER)!);
    const p = (await tool("mDM_publish_keys")({}, gatewayRequest(b, OWNER, KEY_A))) as { published: boolean; identity: string; note?: string };
    expect(p).toMatchObject({ published: false, identity: "foreign" });
    expect(p.note).toBeTruthy();
    expect(toBase64(b.bundles.get(OWNER)!)).toBe(before);
    expect(b.publishes).toBe(0);
  });

  it("autoPublishKeys on an agent line: zero directory writes (none of its keys switches the bundle)", async () => {
    const b = new Backend();
    b.kinds.set(LINE, "agent");
    for (const k of [KEY_A, KEY_B]) {
      createMosaddServer({ apiKey: k, autoPublishKeys: true, providers: { dm: new Lane(b, LINE), voice: new InMemoryVoiceProvider(LINE) } });
    }
    await new Promise((r) => setTimeout(r, 50));
    expect(b.publishes).toBe(0);
    expect(b.bundles.has(LINE)).toBe(false);
  });

  it("an old E2EE envelope from the owner with an r1. copy (line bundle from before the fix) is still readable in the gateway", async () => {
    const b = new Backend();
    b.kinds.set(LINE, "agent");
    const owner = await appOf(b, OWNER, 7);
    // the line bundle published by alpha.53 from the seed of key A
    b.bundles.set(LINE, serializePublicBundle(await new SeededMdmKeyStore(await deriveMdmSeedFromSecret(KEY_A)).getOwnMaterial()));
    const ownerLane = new Lane(b, OWNER);
    const lineBundle = (await fetchVerifiedBundle(ownerLane, LINE))!;
    const inner = new TextEncoder().encode("instruction from the owner");
    await encryptForPeer(owner, ownerLane, LINE, new TextEncoder().encode("first"));
    const env = await encryptForPeer(owner, ownerLane, LINE, inner);
    await ownerLane.send({
      to: LINE,
      threadId: `dm:${[OWNER, LINE].sort().join(":")}`,
      payload: env,
      messageType: "txt",
      recipientSelfPayload: await sealForPeerRecoverable(owner, lineBundle, inner),
    });
    const read = (await tool("mDM_list")({ contact_id: OWNER }, gatewayRequest(b, LINE, KEY_A))) as ListOut;
    expect(read.messages.find((m) => m.sender_identity_id === OWNER)?.text).toBe("instruction from the owner");
  });

  // Drift guard against the app: the two rules this fix stands on, read from the app source
  // on origin/main of the mosADD repo (MOSADD_WEB_REPO, else the default path below). Without that repo
  // next to this one (e.g. CI without the sibling tree) the test is skipped, not blindly green.
  const webRepo = process.env.MOSADD_WEB_REPO ?? "C:/Projects/mosADD";
  const appSource = (path: string): string | null => {
    try {
      return execFileSync("git", ["-C", webRepo, "show", `origin/main:${path}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      return null;
    }
  };
  const mdmE2ee = appSource("apps/web/src/lib/mdmE2ee.ts");
  const ircApi = appSource("apps/web/src/lib/ircApi.ts");
  it.skipIf(!mdmE2ee || !ircApi)("app contract: `text` = reason agent, s1. = my own copy, agent = in the clear", () => {
    expect(mdmE2ee).toContain('reason: msg.message_type === "text" ? "agent" : "device"');
    expect(mdmE2ee).toContain("const kopiaDlaMnie = doSiebie || (!!msg.self_payload && msg.self_payload.startsWith(SELF_TAG));");
    expect(mdmE2ee).toContain('const SELF_TAG = "s1.";');
    expect(ircApi).toContain('input.threadId.startsWith("dm:") && !input.peerIsAgent');
  });
});
