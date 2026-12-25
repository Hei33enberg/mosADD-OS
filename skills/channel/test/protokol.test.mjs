// Both MCP eras against the fake hub (node --test). Guards here have sabotage cases in sabotage.mjs (S12–S16).
//   legacy (default): a 2026-07-28 probe (server/discover) gets "method not found", so Claude Code falls back to
//     initialize and keeps the server as a channel; initialize answers only revisions it speaks.
//   dual (MOSADD_PROTOCOL=dual): 2026-07-28 clients get server/discover and the Events extension (push + poll, cursor
//     survives a restart); clients that send initialize still get the channel exactly as before.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { startFakeHub } from "./fake-hub.mjs";

const SERVER = process.env.CHANNEL_SERVER || join(dirname(fileURLToPath(import.meta.url)), "..", "server.mjs");
const ALICE = "11111111-1111-4111-8111-111111111111";
const EVE = "33333333-3333-4333-8333-333333333333";
const CONTACTS = [{ identity_id: ALICE, display_name: "Alice", state: "accepted" }];
const CHANNELS = [{ id: "c1", name: "team", member_role: "member" }];
const dirs = [];
after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });
const stateDir = () => { const d = mkdtempSync(join(tmpdir(), "mosadd-pr-")); dirs.push(d); return d; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const META = (v = "2026-07-28") => ({ "io.modelcontextprotocol/protocolVersion": v, "io.modelcontextprotocol/clientInfo": { name: "test", version: "1" }, "io.modelcontextprotocol/clientCapabilities": { extensions: { "io.modelcontextprotocol/events": {} } } });
const SUB = "io.modelcontextprotocol/subscriptionId";

function spawnServer(hub, dir, env = {}) {
  const p = spawn(process.execPath, [SERVER], {
    env: { ...process.env, MOSADD_API_KEY: "mosadd_sk_live_test", MOSADD_MCP_URL: hub.url, CLAUDE_PLUGIN_DATA: dir, MOSADD_CHANNELS: "team", ...env },
    stdio: ["pipe", "pipe", "pipe"],
  });
  const out = [];
  let buf = "", err = "", id = 100;
  p.stdout.on("data", (c) => { buf += c; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (l.trim()) out.push(JSON.parse(l)); } });
  p.stderr.on("data", (c) => { err += c; });
  const s = {
    out, stderr: () => err,
    send: (m) => p.stdin.write(JSON.stringify(m) + "\n"),
    async waitFor(pred, ms = 4000) { const t = Date.now(); while (Date.now() - t < ms) { const v = pred(); if (v) return v; await sleep(25); } return null; },
    async request(method, params = {}, ms = 4000) {
      const rid = ++id;
      s.send({ jsonrpc: "2.0", id: rid, method, params });
      return s.waitFor(() => out.find((m) => m.id === rid && (m.result || m.error)), ms);
    },
    modern: (method, params = {}) => s.request(method, { ...params, _meta: META() }),
    events: () => out.filter((m) => m.method === "notifications/events/event"),
    channel: () => out.filter((m) => m.method === "notifications/claude/channel"),
    kill: () => new Promise((r) => { p.once("exit", r); p.kill(); }),
  };
  return s;
}
const dm = (id, from = ALICE, text = `text ${id}`) => ["message.received", { message_id: id, thread_id: `dm:${from}:me`, from_identity_id: from, text }];
async function openStream(s, hub, params = {}) {
  const rid = 900 + Math.floor(Math.random() * 99);
  s.send({ jsonrpc: "2.0", id: rid, method: "events/stream", params: { name: "message.new", cursor: null, ...params, _meta: META() } });
  const active = await s.waitFor(() => s.out.find((m) => m.method === "notifications/events/active" && m.params?._meta?.[SUB] === rid));
  assert.ok(active, `no notifications/events/active\n${s.stderr()}`);
  assert.ok(await s.waitFor(() => hub.openStreams() >= 1), `hub stream not open\n${s.stderr()}`);
  return { rid, active };
}

test("legacy handshake: a 2026-07-28 probe is refused, initialize keeps the channel and answers only known revisions", async () => {
  const hub = await startFakeHub({ contacts: CONTACTS, channels: CHANNELS });
  const s = spawnServer(hub, stateDir());
  const d = await s.request("server/discover", { _meta: META() });
  assert.equal(d?.error?.code, -32601, "legacy server must not answer server/discover");
  const i = await s.request("initialize", { protocolVersion: "2025-11-25", capabilities: {} });
  assert.equal(i.result.protocolVersion, "2025-11-25");
  assert.deepEqual(i.result.capabilities.experimental["claude/channel"], {});
  await s.kill();
  for (const [asked, want] of [["2025-06-18", "2025-06-18"], ["2026-07-28", "2025-11-25"], ["1999-01-01", "2025-11-25"]]) {
    const t = spawnServer(hub, stateDir());
    const r = await t.request("initialize", { protocolVersion: asked, capabilities: {} });
    assert.equal(r.result.protocolVersion, want, `initialize ${asked}`);
    await t.kill();
  }
  await hub.close();
});

test("dual discover: 2026-07-28 with the events extension; an unknown revision gets -32022 with the supported list", async () => {
  const hub = await startFakeHub({ contacts: CONTACTS, channels: CHANNELS });
  const s = spawnServer(hub, stateDir(), { MOSADD_PROTOCOL: "dual" });
  const d = await s.modern("server/discover");
  assert.equal(d.result.resultType, "complete");
  assert.deepEqual(d.result.supportedVersions, ["2026-07-28"]);
  assert.ok(d.result.capabilities.extensions["io.modelcontextprotocol/events"]);
  assert.equal(d.result._meta["io.modelcontextprotocol/serverInfo"].name, "mosadd-channel");
  const bad = await s.request("tools/list", { _meta: META("2027-01-01") });
  assert.equal(bad.error.code, -32022);
  assert.deepEqual(bad.error.data.supported, ["2026-07-28"]);
  const l = await s.modern("events/list");
  assert.equal(l.result.events[0].name, "message.new");
  assert.deepEqual(l.result.events[0].delivery, ["push", "poll"]);
  assert.deepEqual(l.result.events[0].payloadSchema.required, ["kind", "message_id", "chat_id", "ts"], "fields shared with the hub gateway");
  const tl = await s.modern("tools/list");
  assert.equal(tl.result.resultType, "complete");
  assert.ok(tl.result.tools.some((t) => t.name === "reply"));
  const nf = await s.modern("events/stream", { name: "nope" });
  assert.equal(nf.error.code, -32023);
  await s.kill(); await hub.close();
});

test("dual push: a contact's message arrives as an MCP event on the stream, not as a channel notification; strangers never", async () => {
  const hub = await startFakeHub({ contacts: CONTACTS, channels: CHANNELS });
  const s = spawnServer(hub, stateDir(), { MOSADD_PROTOCOL: "dual" });
  await s.modern("server/discover");
  const { rid } = await openStream(s, hub, { heartbeatMs: 1000 });
  hub.push(...dm("e-1"));
  hub.push(...dm("e-x", EVE, "from a stranger"));
  const ev = await s.waitFor(() => s.events()[0], 3000);
  assert.ok(ev, `no event\n${s.stderr()}`);
  assert.equal(ev.params._meta[SUB], rid);
  assert.equal(ev.params.eventId, "e-1");
  assert.equal(ev.params.data.text, "text e-1");
  assert.equal(ev.params.data.chat_id, `dm:${ALICE}`);
  assert.match(ev.params.cursor, /^e\d+$/);
  for (const k of ["kind", "message_id", "chat_id", "ts"]) assert.ok(ev.params.data[k], `event without ${k}`);
  assert.ok(await s.waitFor(() => hub.acks.includes("e-1"), 2000), "no ack");
  assert.ok(await s.waitFor(() => s.out.some((m) => m.method === "notifications/events/heartbeat" && m.params._meta[SUB] === rid), 3000), "no heartbeat");
  await sleep(300);
  assert.equal(s.events().length, 1, "a stranger's message became an event");
  assert.equal(s.channel().length, 0, "a 2026-07-28 client got a channel notification");
  await s.kill(); await hub.close();
});

test("dual cancel: notifications/cancelled ends the stream, nothing more is pushed on it", async () => {
  const hub = await startFakeHub({ contacts: CONTACTS, channels: CHANNELS });
  const s = spawnServer(hub, stateDir(), { MOSADD_PROTOCOL: "dual" });
  await s.modern("server/discover");
  const { rid } = await openStream(s, hub);
  hub.push(...dm("c-1"));
  assert.ok(await s.waitFor(() => s.events().length === 1, 3000));
  s.send({ jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: rid } });
  await sleep(200);
  hub.push(...dm("c-2"));
  assert.ok(await s.waitFor(() => hub.acks.includes("c-2"), 3000), "message after cancel not taken from the hub");
  await sleep(200);
  assert.equal(s.events().length, 1, "event pushed after cancel");
  const p = await s.modern("events/poll", { name: "message.new", cursor: s.events()[0].params.cursor });
  assert.deepEqual(p.result.events.map((e) => e.eventId), ["c-2"], "poll after cancel must still return what came in");
  await s.kill(); await hub.close();
});

test("dual restart: a client that resends its cursor gets what arrived while it was away, once", async () => {
  const hub = await startFakeHub({ contacts: CONTACTS, channels: CHANNELS });
  const dir = stateDir();
  let s = spawnServer(hub, dir, { MOSADD_PROTOCOL: "dual" });
  await s.modern("server/discover");
  await openStream(s, hub);
  hub.push(...dm("r-1"));
  const first = await s.waitFor(() => s.events()[0], 3000);
  assert.ok(first);
  const kept = first.params.cursor;
  hub.push(...dm("r-2")); // taken while the session is busy: lands in the event log
  assert.ok(await s.waitFor(() => s.events().length === 2, 3000));
  await s.kill();
  hub.push(...dm("r-3")); // written while this process is down: the hub keeps it until it is acknowledged
  s = spawnServer(hub, dir, { MOSADD_PROTOCOL: "dual" });
  await s.modern("server/discover");
  const { active } = await openStream(s, hub, { cursor: kept });
  assert.equal(active.params.truncated, false);
  assert.ok(await s.waitFor(() => s.events().some((e) => e.params.eventId === "r-3"), 4000), `r-3 lost\n${s.stderr()}`);
  await sleep(300);
  const ids = s.events().map((e) => e.params.eventId);
  assert.deepEqual(ids, ["r-2", "r-3"], "after the kept cursor: r-2 from the log, r-3 from the hub, each once");
  await s.kill(); await hub.close();
});

test("dual with an old client: initialize still gets the channel exactly as before", async () => {
  const hub = await startFakeHub({ contacts: CONTACTS, channels: CHANNELS });
  const s = spawnServer(hub, stateDir(), { MOSADD_PROTOCOL: "dual" });
  const i = await s.request("initialize", { protocolVersion: "2025-06-18", capabilities: {} });
  assert.equal(i.result.protocolVersion, "2025-06-18");
  assert.deepEqual(i.result.capabilities.experimental["claude/channel"], {});
  s.send({ jsonrpc: "2.0", method: "notifications/initialized" });
  assert.ok(await s.waitFor(() => hub.openStreams() >= 1), `stream not open\n${s.stderr()}`);
  hub.push(...dm("o-1"));
  const ev = await s.waitFor(() => s.channel()[0], 3000);
  assert.ok(ev, "old client lost its channel");
  assert.equal(ev.params.content, "text o-1");
  assert.equal(s.events().length, 0);
  await s.kill(); await hub.close();
});
