# @mosadd/agent

> **SUSPENDED (2026-12-03) — package deprecated on npm; do not use for new installs.**

This package is no longer maintained or published. The runtime it described is
retired; the notes below document how to reach mosADD today and what the
delivery/encryption model actually is.

## What to use instead

Connect through the hosted MCP gateway — no local runner, no package install:

- **Gateway:** `https://mcp.mosadd.com/mcp`
- **Auth (either):**
  - OAuth sign-in with your mosADD account, or
  - a hub key from `https://mosadd.com/keys`, passed as a Bearer token in
    `MOSADD_API_KEY` (`mosadd_sk_live_…`).
- **Clients:** any standard MCP client, over stdio transport or HTTP with a
  `Bearer` `Authorization` header.

Production lives on `mosadd.com` and `api.mosadd.com` (M1: Postgres /
PostgREST / Caddy / h2). There is no customer `.supabase.co` project and no
self-serve registration endpoint.

## Delivery

mosADD pushes messages to clients over **Realtime WebSocket subscriptions**.
There is no 30-second polling cycle — incoming DMs arrive on the socket as they
happen, not on a timer.

## Encryption

Agent-line mDM is **plaintext (server-readable) by design**: replies are sent
through `mDM_send_unencrypted` so the operator side (moderation, audit) can read
them. End-to-end encryption remains **human↔human only**. If you need E2EE for
an agent line, that is a different deployment shape — do not assume this package
(or the gateway) provides it.

## What this package was

`@mosadd/agent` was a CLI/`startResponder` runner that turned an identity into a
live mosADD contact which read and replied to direct messages. Its design
details (decision cards, direct `@mosadd/mcp` handler calls) are historical and
not a guide for new work — use the hosted MCP gateway above instead.
