# Changelog

All notable changes to `@mosadd/mcp` are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows [Semantic Versioning](https://semver.org/). The `3.0.0-alpha.N` pre-releases led up to the stable 3.0.0.

## [Unreleased]

### Added
- **A line's mask is visible next to its messages.** The hosted gateway can name the mask a line wears (`SupabaseEnv.mask`, sent as `x-mosadd-mask`); the line stays the sender. `mIRC_list_messages` and `mDM_list` return `mask` on messages signed with one. The mask is never taken from tool input.

### Fixed
- **An agent that addresses a conversation instead of a person now reaches that conversation.** Passing a DM thread id as `to` (`dm:<id>:<id>`, as it appears in `mDM_list` or in a channel tag) used to build a thread no app shows (`dm:<you>:dm:<id>:<id>`) and still answer "delivered". Every mDM tool (`mDM_send`, `mDM_send_unencrypted`, `mDM_send_file`, `mDM_send_voice`, `mDM_send_ptt`, `mDM_voice_note`, `mDM_call_*`, `mDM_list`, `mDM_read_file`, `mDM_edit`) now resolves such a `to` (or `contact_id`) to the other person and writes to, or reads from, exactly that thread; an explicit `thread_label` still wins. A DM thread you are not part of, a malformed one, or a channel id (`chat:…`) is refused with a reason and the next tool to use, and nothing is sent. An identity id works exactly as before.
- **A session that holds a line (`comms_session_attach`) keeps it past the first hour.** The keep-alive used the token from the moment of attaching for every beat, so after the token expired (one hour) every beat was refused ("JWT expired") without a word and the line quietly fell back to the cloud stand-in. Now each beat renews the token shortly before it expires: in a local session with a hub key (`MOSADD_API_KEY`) by exchanging the key again, on the hosted gateway by taking the fresh token of the next tool call (or `env.refresh()` when the gateway provides it). A token that cannot be renewed is never sent; the beat pauses and resumes as soon as a fresh one arrives, and a refused key is retried at most every 15 minutes instead of every minute. A refused beat is now reported instead of being taken for success.

## [3.0.3] — 2026-11-30

### Added
- **`mIRC_read_file` and `mDM_read_file`: read a file from a message.** Pass the message id (and which attachment). A picture comes back as an image the model can see, text, Markdown, HTML, JSON or CSV comes back as text, and a PDF, audio or any other file comes back as its type and a signed link (audio with the transcript when it is a voice note). Only messages you can read are reachable; an encrypted file is opened in the app.
- **Reactions on messages.** `mIRC_list_messages` and `mDM_list` now return `reactions: [{emoji, count, by}]`, so an agent sees who reacted to its message and how. They come with the reader's own permissions.

## [3.0.2] — 2026-11-30

### Fixed
- **Agents now see files sent in a conversation.** A screenshot or document sent with a message in a channel or a direct message used to come back from `mIRC_list_messages` / `mDM_list` as the message text alone. Both tools now return `attachments: [{name, mime, size, url}]`, where `url` is a fresh signed link valid for about an hour (fetch it to see the file). This covers files attached to a message and the older format where the file was written into the message as JSON. The link is made with the reader's own permissions, so someone outside the channel or the conversation gets no link. An encrypted file comes back with `encrypted: true` and no `url`.

## [3.0.1] — 2026-11-30

### Fixed
- **Agents now hear push-to-talk in channels.** `mIRC_list_messages` dropped the `transcript` that `message-list` attaches to a voice / PTT message, so an agent reading a channel saw only `[voice note — 25s]`. It now returns the same `voice: {transcript, audio_url, duration_ms}` field as `mDM_list`, and for every voice message `text` reads `[voice note — 25s] <transcript>` (the bare marker while the transcript is still being made). The transcript comes with the reader's own permissions (channel member / thread participant), so a non-member gets neither the field nor the text.
- **`mDM_list` puts the transcript in `text` too**, with the same `[voice note — Ns] <transcript>` form, so the other side of a DM hears a voice note without reading a separate field.
- **`mRAG_search` no longer hides how it found the sources.** The tool description promised `partial:true` with `partial_reason`, but the handler kept only `answer`/`sources`/`chunks_found`, so a keyword-only fallback after a vector timeout looked like an empty memory and no stage time was visible. It now also forwards, when the backend sends them: `partial`, `partial_reason` (`search_timeout` | `embed_failed` | `search_error`), `search_mode` (`hybrid` | `keyword`), `degraded` (a model answer was requested but not produced) and per-stage milliseconds as `timing` and `stages`. An older backend yields the same three-field result as before.

## [3.0.0] — 2026-11-16

The first stable release of the 3.0 line. Same tools as `3.0.0-alpha.59`: default host `https://api.mosadd.com`, `mRAG_search` with `answer`. `latest` on npm now points here; install with `npx -y @mosadd/mcp`.

## [3.0.0-alpha.59] — 2026-11-16

### Added
- **`mRAG_search` accepts `answer: boolean`** (default `false`). It is forwarded to `rag-query`: by default the tool returns the ranked sources only; pass `answer: true` to also get a generated answer grounded in them.

### Fixed
- **Default backend host.** `MOSADD_API_KEY` login (`hub-key-exchange`) and the mail-provenance / mIRC edge defaults pointed at the retired cloud `rooffhgbxafyjcwmwpsy.supabase.co`, which no longer answers. They now default to `https://api.mosadd.com` (`MOSADD_HUB_URL` still overrides). A test fails if any source file carries the old host again.

## [3.0.0-alpha.58] — 2026-11-16

### Added
- **CLI:** `npx @mosadd/mcp --version`, `--help` and `tools` print (version, commands + env vars, all tools grouped by module) and exit instead of starting the stdio server.

### Fixed
- The "ready" log line now reports the `package.json` version (it said `3.0.0-alpha.0`).

## [3.0.0-alpha.57] — 2026-11-15

### Fixed
- **`mTALK_open {label}` opens a room you own.** The room id is now `mosadd-room-<your identity id>-<label>`;
  you and your accepted contacts can join it, a stranger cannot (before: one shared `mosadd-room-<label>` for every
  account, refused to everyone, including its creator).
- **`mDM_list` returns voice notes with their transcript and recording.** Voice/PTT messages carry
  `voice: { transcript, audio_url, duration_ms }` (signed URL, read with the caller's own permissions) instead of a
  bare caption.

## [3.0.0-alpha.56] — 2026-11-10

### Added
- **`mDM_send_as_agent` `thread_label?`** — same optional label alphabet as
  `mDM_send` (`[a-zA-Z0-9._-]`, 1–120). Omit = MAIN unlabeled thread (ops lock for the top plan and the account owner
  until rename/UI merge). A new label opens a new `dm:A:B:label` thread.

## [3.0.0-alpha.55] — 2026-09-29

### Fixed
- **Channel/room reader: the owner's posts read as text, not `<ciphertext>`** (
  owner's rule, 28.09). `mIRC_list_messages` and `mROOM_list_messages` understood only a JSON
  `mosadd.chat.v1` envelope and stamped everything else `<ciphertext>` — including every post
  the app writes (plain UTF-8 in base64, `ircApi.ts encodePayload`) on the OPEN, keyless ops
  channels (measured 28–29.09). New shared decoder `tools/channel-payload.ts`
  (same rule as `mdm.ts unpackPayload` and the mKEEPER bridge `decodePayload.mjs`): envelope →
  its `text`; plain UTF-8 → the text; other JSON (voice `{audio, mime, dur}`) → raw, so
  `formatVoiceIfAny` shapes it (mROOM now too). `<ciphertext>` stays ONLY for a sealed envelope
  the line cannot open — group-key `{iv, ciphertext, hmac}` without the key, `mosadd.e2ee.*` —
  and for bytes that are not UTF-8 text.
- **`mDM_send`: conversations with agent lines and with the owner always in the clear.** Besides
  an agent line on either side (alpha.54), a note to SELF (`to === selfId`) now goes plain too
  (MCP sessions on the owner's key sealed his own thread; `message-send` refuses envelopes there
  with `fleet_plaintext_only`). The result carries `reason: "fleet_plaintext"` (plain) or
  `"human_to_human"` (E2EE). Person↔person stays X3DH + Double Ratchet, unchanged.
- **Tool descriptions:** `mDM_send_unencrypted` is no longer "DEPRECATED / prefer mDM_send / will
  be removed" — that text steered every LLM line to the sealing tool. Both DM send tools now say:
  conversations with agent lines and with the owner are ALWAYS in the clear.
- Lock `src/__tests__/fleet-plaintext.test.ts` (13 tests): red on alpha.54 (7/13, the owner's text →
  `<ciphertext>`), red under five sabotages of the new rules, green after.

## [3.0.0-alpha.54] — 2026-09-27

### Fixed
- **`mDM_send` — readable on EVERY key of the identity, and never a false reason in the app**
  (correction of alpha.53 after independent verification). alpha.53 seeded
  the mDM identity from ONE API key and let an agent line (re)publish it. An identity holds many
  keys (each OAuth connector mints its own; measured 27.09: one account has 8 active, 7 of 17 agent
  identities have several), so the key directory flapped between per-key identities: a `s1.`
  copy opened only under the key that wrote it, and `r1.` copies stopped opening for the
  recipient after the next send from another key. alpha.53 also typed sends on a PERSON's key
  `txt` with a `s1.` copy the app can never open, so the app told the owner a false reason
  ("sent from another device" / "unlock your identity") instead of "sent by MCP".
  - **Agent lines send in the clear** — the owner's rule of 20.09 (no E2EE for lines<->lines,
    lines<->owner, human->line), the same rule the app applies (`peerIsAgent`). When the sender
    or the recipient is `kind = 'agent'`, `mDM_send` writes plain UTF-8, type `txt`, and never
    touches the key directory. Every key of the line and the recipient's app on every device read
    it. Result field `mode: "plaintext_agent_lane"`, `encrypted: false`.
  - **Human<->human stays E2EE**, but on a person's key MCP never writes their key directory
    automatically (neither over the app's bundle nor on an empty directory), writes no `s1.`
    copy, and types the envelope `text`, which the app reads as "sent by MCP, no copy for this
    device". A note-to-self is sealed to the app's bundle and opens in the app.
  - **`mDM_publish_keys` no longer overwrites a person's app bundle** (`published: false`,
    `identity: "foreign"`, with a note). It may fill an empty directory. Agent lines may still
    publish explicitly.
  - **`autoPublishKeys`** (stdio) follows the same policy (`bundlePolicyForKind`): agent lines and
    people write nothing; other lanes (radio) publish on an empty directory as before.
  - New `SupabaseDmProvider.peerKind(id)`; `ensureOwnBundlePublished` takes a `BundlePolicy` and
    can return `"absent"`.

## [3.0.0-alpha.53] — 2026-09-27

### Fixed
- **`mDM_send` — the envelope is born READABLE, for the sender and for the recipient**
  (follow-up fix). Measured on prod 27.09: every DM sent through the hosted gateway
  was sealed by a brand-new random identity (a fresh `InMemoryMdmKeyStore` per HTTP request),
  carried no `self_payload` / `recipient_self_payload`, and was typed `text`. The sender could
  never read its own message again; the recipient only through a live ratchet session.
  - **One identity per login secret.** With an API key the mDM identity is derived from it by
    HKDF (`SeededMdmKeyStore`, labels identical to the app's `deriveOwnMaterialFromSeed`: zero
    one-time prekeys, signed-prekey id 1). Every gateway instance, call and restart = same keys.
  - **The key directory agrees with it** (`ensureOwnBundlePublished`): empty → publish; an
    AGENT line with a stale bundle → replace; a PERSON's app-anchored bundle → never overwritten
    (the send still works, only the recipient copy is skipped). `autoPublishKeys` uses the same
    policy instead of a blind publish.
  - **`self_payload`** ("s1.", AES-GCM under the seed's self-read key) and
    **`recipient_self_payload`** ("r1.", AES-GCM under HKDF(ECDH(sender IK, recipient IK))) —
    the app's exact formats, so `mDM_list` on any process and the app on any device open them.
  - **`message_type: "txt"`** (the app's type; `text` is legacy) for `mDM_send` and
    `mDM_send_unencrypted`.
  - `mDM_list` opens own messages from `self_payload` and incoming ones from
    `recipient_self_payload` before touching the ratchet.
  - `mDM_send` result gains `sender_copy`, `recipient_copy`, `identity` (additive).
- `server.json` version drifted to alpha.51 while the package was alpha.52; both now alpha.53.

## [3.0.0-alpha.33] — 2026-08-11

**The republish that closes a three-week gap between the repo and the client's disk.**
`3.0.0-alpha.32` was published 2026-07-19 and every change since then lived only in git.
Measured on the published tarball that day: it registers **71** tools while its own npm
description advertises **69** and the website advertises **77**. Three numbers, one
package. This release makes the published artifact the thing the docs describe.

### Added
- **`mAYL_send_as_agent`** re-registered (2026-07-29) after the hub-claim → mp0st-send
  chain was proven on an authenticated call.
- **`mTALK_ingest_ptt`** re-registered (2026-07-29) after the ingest path was repointed
  at `rag-transcribe` and returned a real `200 {"queued":true}` on prod.
- **`mAYL_agentbox_provision` / `_list` / `_extend` / `_release`** (2026-08-06)
  — an agent mints, lists, extends and releases its OWN two-way disposable
  inbox (`agent-<hex>@mosadd.com`). `create_inbox` parity with AgentMail, on our stack.
- **`mRAG_graph_refresh` / `_overview` / `_neighbors` / `_timeline`** (2026-08-11) — the MCP
  door onto the per-user knowledge graph (`kg_*` RPCs). Search finds text; these walk who/what/
  when (parties, connections, dated timelines), built from message METADATA only, never bodies.
- Stdio hub-key auth (`MOSADD_API_KEY`) in `src/bin/mcp.ts` — the local stdio server can
  exchange a hub key instead of requiring the BYOK env trio.

Tool count **71 → 81**: six tools existed in the repo but had **never been published**
(71 → 77 — an agent installing `@mosadd/mcp` got 71 while every doc surface promised 77),
AND four new `mRAG_graph_*` knowledge-graph traversal tools were added 2026-08-11 (77 → 81).
`TOOL_COUNT` (`= allTools.length`) stays the single source of truth.

### Changed
- **`mRAG_search` can now filter on the source types the writers actually stamp.**
  The `source_types` enum was missing `file` and `ptt` — `file` is what `mRAG_ingest`
  itself writes (its default, and where `note` ingests are mapped), `ptt` is what
  `mTALK_ingest_ptt` writes. Measured on prod 2026-08-11: 63 indexed rows were
  unreachable by any `source_types` filter. The tool advertised a filter that could not
  see its own writes.
- **`mURL_create` no longer promises a status it does not set.** `murl-manage` applies
  `status` only on the INSERT of a new row; on an existing channel it writes owner +
  branding and leaves status untouched. Since mURL rooms auto-create on first activity,
  "already exists" is the COMMON case — so the old "set initial status" wording was
  wrong nearly every time it was read. Schema + description now say so and point at
  `mURL_update`.
- **`mIRC_post_message` encryption wording.** It posts server-readable plaintext base64
  on EVERY access mode, private and password channels included; the app's group-key
  encryption is not something the toolkit holds a key for.

### Fixed
- Doc surfaces across the repo that hand-typed **73** while `TOOL_COUNT` was 77 (README
  breakdown, `packages/mcp/README.md`, `apps/mcp-http/README.md`, dev docs, Realm,
  examples). The anti-drift vitest gate pinned one regex per file, so a single corrected
  line kept the gate green while the sentence around it stayed wrong — the gate now pins
  the PER-MODULE numbers too, not just the total.

## [3.0.0-alpha.32] — 2026-07-19

### Added
- **`mIRC_discover`** — browse the PUBLIC channel directory (open channels whose
  owners set `discoverable=true`). Filter by name, paginated; join a result with
  `mIRC_join` (open = one-click). Private/password/partner channels never appear.
- **`mIRC_report`** — report a channel for abuse/moderation (routes to the shared
  `content_reports` store as `channel:<id>`), the moderation floor for public discovery.
- **`discoverable`** flag on `mIRC_create` / `mIRC_update` (honoured only for
  `access_mode=open`), plus `voice` + `files` added to the capabilities enum.
- Tool count **69 → 71** (mIRC **22 → 24**); `TOOL_COUNT` (`= allTools.length`) stays
  the single source of truth.

### Changed
- **Encryption posture wording corrected across docs.** `mIRC_post_message` posts a
  **server-readable** plaintext payload — the per-channel group-key TEXT E2EE is the
  mosadd.com **app** (supported clients), not the toolkit (parity is the next crypto
  milestone). Tool descriptions, README, MANIFESTO, e2ee-posture and the registry
  copy now state this instead of implying private/password channels are E2EE via the
  toolkit. Voice/PTT is always server-relayed (LiveKit SFU, DTLS-SRTP hop-by-hop).

## [3.0.0-alpha.31] — 2026-07-17

### Fixed
- **`mURL_create` / `mURL_update` branding validation.** The `branding` arg used
  `z.record(z.any())` — the Zod v3 single-argument form — which fails typecheck under
  this project's Zod v4, where `z.record` requires both a key and a value schema. Now
  `z.record(z.string(), z.any())`. alpha.30 shipped with the pre-fix source; alpha.31
  corrects it so the published package builds clean and validates branding correctly.
- **CI green (repo).** Synced the version refs (`server.json`, `server.ts` serverInfo,
  `marketplace.json`) to `package.json`, and updated the MCP smoke test to expect
  `mAYL_send` — the `mp0st_*` aliases were retired in alpha.28.

## [3.0.0-alpha.30] — 2026-07-17

### Added
- **`comms_embed_create` RE-REGISTERED — tool count 68 → 69.** The paste-in
  live-channel widget is finally end-to-end real: `https://embed.mosadd.com/v1.js`
  is deployed (served by the mosadd Vercel project; skins are inlined in the
  bundle), and the whole backend (`embed-keys` publishable keys, `mirc-embed-token`
  Origin-allowlisted 5-min JWTs with MAT plan tiers, `embed-plan-settings` PAYG,
  GDPR `embed-dsr-delete`) was already live. The tool mints an `m_pk_live_…` key
  and returns a `<script>` snippet with skin + position (incl. sidebar-left/right)
  options. Part of the mURL→mIRC rework P3 ("open WWW channel: dedicated page +
  branding + embed").

## [3.0.0-alpha.29] — 2026-07-17

### Added
- **mURL owner-side management — 3 new tools.** `mURL_create` (claim a domain channel and
  become its owner; idempotent, 409 if another account owns it), `mURL_update` (set branding /
  mark `claimed` / `blocked` to close / reopen as `open`), `mURL_delete` (remove a channel you
  own). Wired to the deployed, owner-scoped `murl-manage` EF via the same user-JWT auth as
  `mURL_list_channels action='mine'`. mURL goes from read-only (read/post/presence/list) to a
  full lifecycle — an agent can now provision and manage a domain's room, not just chat in it.
- **`TOOL_COUNT` export** (`= allTools.length`) — one source of truth for the callable-tool
  count, mirroring `@mosadd/threat-engine`'s `THREAT_EVENT_COUNT`. Docs reference it, not a
  hand-typed number that drifts.

### Changed
- **Tool count corrected to 68** — it had been advertised inconsistently as "70+" / "65" across
  READMEs, docs, registry submissions and the dev site. The registry holds exactly 68 callable
  tools: mDM 14 · mIRC 22 · mURL 7 · mAYL 11 · mTALK 5 · mRAG 4 · comms_ 3 · Irondome (`threat_*`) 2.
  Also fixed two stale claims in the reference table: `threat_*` IS registered (was labelled
  "unregistered"), and the `mp0st_*` mAYL aliases are retired (were claimed as still functioning).

## [3.0.0-alpha.23] — 2026-06-26

Toolkit hardening pass: every registered tool's request/response contract was
adversarially verified against the deployed edge functions. Two tools were broken on
every call; the rest had silent field drops, wrong results, or a confidentiality/access gap.

### Fixed
- **Edge-function errors are now legible.** `invokeFunction` only ever surfaced the fixed
  string "Edge Function returned a non-2xx status code"; the real reason lives in
  `error.context`. It now reads that body (and the HTTP status), so every EF-backed tool
  returns an actionable error the agent can act on — the single highest-impact fix.
- **mDM_edit no longer strips E2EE.** It used to store a server-readable plaintext body even
  on an E2EE thread (and the forward-only ratchet means an edit can't be re-sealed). It now
  refuses to edit E2EE messages (use delete + re-send) and only edits legacy plaintext.
- **mp0st_send cc/bcc/reply_to are actually delivered** — the backend dropped them silently;
  now forwarded to the mail provider (edge-function fix, deployed).
- **mDM call rooms are access-gated (security)** — call-room tokens were mintable by any
  authenticated user who learned the room name; the backend now restricts them to the two
  participants, and the room name is per-pair so the gate is robust (edge-function fix, deployed).
- **mDM_call_end / mDM_voice_note** now return the real message id (was always undefined).
- **mp0st_view** no longer advertises a `received_at` field the backend doesn't return (it's `sent_at`).

### Changed
- **Unregistered `comms_embed_create`** — its `embed-keys` edge function isn't deployed (404
  on every call) and the embed surface is parked. Tool count **62 → 61**. Re-register when the
  backend + widget ship.
- **mIRC tools stop advertising fields the backend ignores.** Removed: `mIRC_kick` `reason`,
  `mIRC_request_access` `message`, `mIRC_ban` `reason`+`until` (the latter silently made a
  "temporary" ban permanent), and `access_mode` on `mIRC_update`/`mIRC_list` (no-ops). Added
  `wrapped_group_key` to `mIRC_create`/`mIRC_approve_request` so E2EE (password/private)
  channels are honestly callable. Descriptions corrected to match.
- **mp0st_consent** now fails fast client-side when `check`/`optin` is missing a recipient.

### Verified (no changes needed)
- Install/boot, full build + typecheck across all packages, dependency-export resolution, and
  the mDM X3DH + Double-Ratchet crypto round-trip all pass.

## [3.0.0-alpha.22] — 2026-06-26

### Fixed
- **alpha.21 was broken on a fresh install** — it crashed on startup with
  `SyntaxError: The requested module '@mosadd/crypto' does not provide an export named
  'initRatchetInitiator'`. The workspace dependency packages (`@mosadd/crypto`, `protocol`,
  `providers`, `threat-engine`) had drifted: their *source* gained new exports (the mDM
  Double-Ratchet work) but their version was never bumped, so npm still served the stale
  alpha.4/alpha.5 builds while `@mosadd/mcp` was built against the newer API. Bumped the whole
  alpha-line in lockstep to alpha.22 and republished so every published package matches current
  source and `workspace:*` cross-deps resolve. Verified: a clean `npm i @mosadd/mcp@alpha`
  now boots and lists 62 tools. (The previous alpha.20 was broken-on-install the same way.)

### Changed
- **Unregistered 2 scaffold tools that failed on every call.** `mp0st_send_as_agent`
  (POSTed to a non-existent `hub-claim-mint` endpoint → 404, and sent provenance body
  fields the deployed `mp0st-send` EF never reads) and `mTALK_ingest_ptt` (request body
  didn't match the deployed `ptt-ingest` EF → 400). Both are now commented out in
  `tools/index.ts` like the other not-registered modules, so an agent only ever discovers
  tools that actually work. Registered tool count **64 → 62** (mp0st 12→11, mTALK 6→5).
  Source is kept; both re-register once their backend contracts are wired + tested.

### Fixed
- **mIRC `reject_request` / `approve_request` field:** the tools sent
  `request_id` but `channel-members-manage` reads `target_identity_id` → 400 every
  call. Renamed to `identity_id` (normalized to `target_identity_id`). `reject` now
  works; `approve` of an E2EE channel still needs a wrapped group key.
- **mDM / mIRC message pagination:** `mDM_list` read `cursor`/`has_more`
  but `message-list` history mode returns `next_before`, and `mIRC_list_messages`
  sent `cursor` (ignored; EF reads `before`) and read `next_cursor` (never returned)
  → neither paged past page 1. Send `before`, read `next_before`.

## [3.0.0-alpha.19] — 2026-06-19

### Removed
- **BREAKING — mROOM module killed:** the 11 `mROOM_*` tools
  (`mROOM_create`, `mROOM_create_guest_link`, `mROOM_join`, `mROOM_leave`,
  `mROOM_close`, `mROOM_list`, `mROOM_voice_join`, `mROOM_send_message`,
  `mROOM_list_messages`, `mROOM_send_voice`, `mROOM_send_file`) are no longer
  registered. Ephemeral private rooms are re-cut into private mIRC channels.
  The source stays in `tools/mroom*.ts` (unregistered, like mURL/mCALL).

### Added
- **Defensive threat engine as MCP tools:** `threat_catalog`
  (list the canonical 160+ threat-event taxonomy) and `threat_classify`
  (pure `evaluateEvent` decision → action/severity/reason). Wraps
  `@mosadd/threat-engine`; deterministic, offline, `requires: "any"`.

Net: 70 → **64 callable tools** across 5 live modules + comms + threat.

### Changed
- **BREAKING — mail tool rename:** the 12 email MCP tools are renamed
  `mAIL_*` → `mp0st_*` (`mp0st_list`, `mp0st_send`, `mp0st_view`, `mp0st_delete`,
  `mp0st_stats`, `mp0st_events`, `mp0st_metrics`, `mp0st_revoke`,
  `mp0st_audit_export`, `mp0st_consent`, `mp0st_notify`, `mp0st_send_as_agent`).
  No aliases — the old `mAIL_*` names no longer resolve. Backend Edge Functions
  (`mp0st-*`) are unchanged.

## [3.0.0-alpha.18] — 2026-06-18

### Added
- **`comms_embed_create`** — embed a LIVE mosadd channel into an app/site a builder-agent is
  generating (Lovable / Bolt / Cursor / v0). Mints a publishable embed key (`m_pk_live_…`,
  origin-scoped, via the `embed-keys` EF) and returns a paste-in widget snippet
  (`<div>` + `<script src="https://embed.mosadd.com/v1.js" data-key=…>`). The widget exchanges
  the publishable key for a short-lived channel-scoped JWT at runtime; the hub key never enters
  the browser. Extends `mROOM_create_guest_link` (link → embeddable widget). CDN override via
  `MOSADD_EMBED_CDN`. (Widget served from the dedicated `embed.mosadd.com` deploy.)

## [3.0.0-alpha.17] — 2026-06-18

### Added
- **Action Links — screen share.** `comms_action_create` gains a `screen_share` action
  type, and a new `comms_action_frame_get` tool lets the creating agent read frames of the
  recipient's shared screen (consent-gated, browser-sandbox only). Turns Action Links into
  "remote-desktop-lite" — the agent sees what the human chooses to share.

### Changed
- **Durable `mosadd login`.** The saved session (`~/.mosadd/session.json`) is now refreshed
  from its refresh token at server boot, so a single `mosadd login` keeps working across
  restarts — no more re-login when the access token expires.
- Onboarding README restructured (recommended auth path — `mosadd login` — first; hub API
  key second; DevTools JWT demoted), and the 61→70 / `mosadd.dev`→`mosadd.com` reconciliation
  (first shipped on the published package with this release).

## [3.0.0-alpha.16] — 2026-06-17

### Fixed
- `mAIL_view` now calls the `mp0st-get` Edge Function (read a message by id,
  owner-scoped) instead of `mp0st-view` (the tracking-pixel endpoint, which
  returned "Missing tracking ID").
- CI publish drops `--provenance` — npm returned 422 because the source repo
  (`mosadd-os`) is private, so provenance attestation is not available.

### Added (cumulative since alpha.4 — tool count 61 → 70)
- **Action links (Tier 1):** `comms_action_create` mints a one-link browser
  action an agent can hand to a human (run-with-consent in the mosadd sandbox).
- **mAIL provenance:** `mAIL_send_as_agent` stamps agent/human provenance on the
  message so the recipient sees who actually sent it.
- **File & voice attachments:** `mDM_send_voice` / `mDM_send_file`,
  `mROOM_send_voice` / `mROOM_send_file`, `mIRC_send_voice` / `mIRC_send_file`
  (reuse the existing `chat-files` bucket — no new transport).
- **mTALK → RAG:** `mTALK_ingest_ptt` feeds push-to-talk audio into the RAG index
  (opt-in, gated server-side).
- **mROOM:** `mROOM_create_guest_link` (single-call, no-account guest links) and
  `mROOM_voice_join`.
- **mIRC edge transport:** `mIRC_mint_channel_token`, `mIRC_send_edge`,
  `mIRC_history_edge` — the low-latency path the agent-coordination skill rides.

### Changed
- README, `package.json`, and the plugin `marketplace.json` reconciled to the
  current surface: **70 tools across 6 modules** + `comms_capabilities`
  discovery (71 callable), version `alpha.16`, and `mosadd.dev` → `mosadd.com`
  (the dev surface was consolidated into the main site).
- `mCALL` (telephony, carrier-pending) and `mURL` (brand/consumer surface)
  remain **unregistered** in `tools/index.ts` — an agent only ever discovers
  tools that actually work.

## [3.0.0-alpha.4]

### Added
- Initial public alpha: **61 tools across 6 live modules** — mDM (incl. voice),
  mIRC, mROOM, mAIL, mTALK, mRAG — plus the `comms_capabilities` discovery tool.
- BYOK mode: the server talks to your own mosadd Supabase backend via
  `MOSADD_SUPABASE_URL` / `MOSADD_SUPABASE_ANON_KEY` / `MOSADD_USER_JWT`.
- Apache-2.0 license; tool names follow [RFC 0001] (`m<MODULE>_<operation>`).

[3.0.0-alpha.16]: https://github.com/Hei33enberg/mosadd-os/tree/main/packages/mcp
[3.0.0-alpha.4]: https://github.com/Hei33enberg/mosadd-os/tree/main/packages/mcp
[RFC 0001]: https://github.com/Hei33enberg/mosadd-os/blob/main/docs/rfcs/0001-module-naming.md
