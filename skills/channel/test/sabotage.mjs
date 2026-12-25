// Sabotage run: break one guard of server.mjs in a temporary copy and require the matching test to go RED.
// A guard whose test stays green under sabotage is not guarded. Exit 0 = every sabotage was caught.
//   node skills/channel/test/sabotage.mjs
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(join(HERE, "..", "server.mjs"), "utf8").split("\r\n").join("\n");
const TEST = join(HERE, "channel.test.mjs");
const testFile = (c) => (c.file ? join(HERE, c.file) : TEST);

const CASES = [
  { id: "S1", what: "reconnect without Last-Event-ID, from now", test: "sleeping agent",
    from: 'if (cursor) headers["last-event-id"] = cursor;', to: "/* sabotage */",
    and: ['url.searchParams.set("ack", "read");', 'url.searchParams.set("ack", "read"); url.searchParams.set("from", "now");'] },
  { id: "S2", what: "no state file → ignore the hub cursor", test: "lost state file",
    from: 'url.searchParams.set("ack", "read");', to: 'url.searchParams.set("ack", "read"); if (!cursor) url.searchParams.set("from", "now");' },
  { id: "S3", what: "sender gate off", test: "gate:", from: "const why = gate(m);", to: "const why = null;" },
  { id: "S4", what: "m0id not required in m0id mode", test: "m0id mode", from: 'if (!m0) return "no_m0id";', to: "" },
  { id: "S5", what: "verdict from anyone", test: "permission relay", from: "if (!APPROVERS.has(fromKey) && !(m0 && APPROVERS.has(m0))) return false;", to: "" },
  { id: "S11", what: "approver named by identity id is ignored (m0id only)", test: "approver by identity id",
    from: "if (!APPROVERS.has(fromKey) && !(m0 && APPROVERS.has(m0))) return false;", to: "if (!(m0 && APPROVERS.has(m0))) return false;" },
  { id: "S6", what: "used request id accepted again", test: "permission relay",
    from: "if (!pending || usedIds.has(id) || Date.now() - pending.at > RELAY_TTL_MS) return false;\n  relay.delete(id);",
    to: "if (!pending) return false;" },
  { id: "S7", what: "relay capability declared without approvers", test: "no approvers",
    from: 'if (APPROVERS.size) experimental["claude/channel/permission"] = {};', to: 'experimental["claude/channel/permission"] = {};' },
  { id: "S8", what: "allow mode lets unlisted senders through", test: "allow mode",
    from: 'if (SENDERS === "allow" && !pinned) return "not_allowed";', to: "" },
  { id: "S9", what: "refusals are silent (no log line)", test: "allow mode",
    from: "    log(`dropped (${why})", to: "    void (`dropped (${why})" },
  { id: "S10", what: "no silence watchdog: a dead stream hangs forever", test: "silent stream",
    from: "    reader.cancel().catch(() => {});\n  }, Math.min(5000, SILENCE_MS / 2));", to: "  }, Math.min(5000, SILENCE_MS / 2));" },
  // protokol.test.mjs — both MCP eras and the Events extension
  { id: "S12", what: "legacy mode answers server/discover (Claude Code would drop it as a channel)", test: "legacy handshake", file: "protokol.test.mjs",
    from: 'if (PROTOCOL !== "dual") {', to: 'if (false) {' },
  { id: "S13", what: "initialize echoes any revision, also 2026-07-28", test: "legacy handshake", file: "protokol.test.mjs",
    from: "protocolVersion: LEGACY_VERSIONS.includes(asked) ? asked : LEGACY_VERSIONS[0],", to: 'protocolVersion: asked || "2025-06-18",' },
  { id: "S14", what: "unknown revision served instead of -32022", test: "dual discover", file: "protokol.test.mjs",
    from: "if (v && !MODERN_VERSIONS.includes(v)) {", to: "if (false) {" },
  { id: "S15", what: "no replay after a kept cursor", test: "dual restart", file: "protokol.test.mjs",
    from: "  for (const e of back) pushEvent(sub, e);", to: "" },
  { id: "S16", what: "notifications/cancelled ignored", test: "dual cancel", file: "protokol.test.mjs",
    from: 'if (msg.method === "notifications/cancelled") { endSubscription(msg.params?.requestId, false); return; }', to: 'if (msg.method === "notifications/cancelled") return;' },
  { id: "S17", what: "a 2026-07-28 client gets channel notifications instead of events", test: "dual push", file: "protokol.test.mjs",
    from: 'if (era === "modern") emitEvent(m.text || "(empty message)", meta);\n  else notifyClaude', to: 'notifyClaude' },
  { id: "S18", what: "dual mode drops the channel for an old client", test: "dual with an old client", file: "protokol.test.mjs",
    from: 'if (msg.method === "notifications/initialized") { start(); return; }', to: 'if (msg.method === "notifications/initialized") { if (PROTOCOL !== "dual") start(); return; }' },
];

const dir = mkdtempSync(join(tmpdir(), "mosadd-sab-"));
let failed = 0;
for (const c of CASES) {
  let code = SRC;
  for (const [a, b] of [[c.from, c.to], ...(c.and ? [c.and] : [])]) {
    if (!code.includes(a)) { console.log(`${c.id} ✗ pattern not found (guard moved?): ${a.slice(0, 60)}`); failed++; code = null; break; }
    code = code.replace(a, b);
  }
  if (!code) continue;
  const copy = join(dir, `server-${c.id}.mjs`);
  writeFileSync(copy, code);
  const r = spawnSync(process.execPath, ["--test", "--test-name-pattern", c.test, testFile(c)], { env: { ...process.env, CHANNEL_SERVER: copy }, encoding: "utf8", timeout: 120_000 });
  const red = r.status !== 0;
  console.log(`${c.id} ${red ? "✓ RED" : "✗ still green"} — ${c.what} (test: ${c.test})`);
  if (!red) failed++;
}
rmSync(dir, { recursive: true, force: true });
console.log(failed ? `${failed} sabotage(s) NOT caught` : `all ${CASES.length} sabotages caught`);
process.exit(failed ? 1 : 0);
