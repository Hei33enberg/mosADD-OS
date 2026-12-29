> [!IMPORTANT]
> **Moved to [mo_os](https://github.com/Hei33enberg/mo_os).** mosADD is now developed in one main repository, mo_os, the open core: m0id identity, tunnels, memory, wallet. The packages are in [mo_os/packages](https://github.com/Hei33enberg/mo_os/tree/main/packages), the plugin in [mo_os/plugins/mosadd](https://github.com/Hei33enberg/mo_os/tree/main/plugins/mosadd), the docs in [mo_os/docs/mosadd](https://github.com/Hei33enberg/mo_os/tree/main/docs/mosadd). Nothing here is deleted: npm names, the plugin marketplace, the installers and the release downloads below keep working.

<div align="center">

<a href="https://mosadd.com"><img src=".github/assets/hero.png" alt="The mosADD deck: people and agents in one mDM list (demo data)" width="830"></a>

# mosADD

<!-- MAPA-REPO:START -->
## Repo map

- **This repo is:** the public MIT client of mosADD: MCP server (`packages/mcp`), installer (`packages/m0s`, `install/`), SDK adapters, agent runner, crypto and protocol libraries, agent skills and the IDE channel plugin (`skills/`). Its Releases host the Windows desktop installers.
- **Do not put here:** anything private. The app, the backend and the desktop source are in the hosted mosADD app (mosadd.com); the installers published here are built there.
- **The rest lives in:** the hosted mosADD app (mosadd.com): app and backend.
- **Deploy:** npm: `PUBLISH=1 ./scripts/publish-alpha.sh` (dry run without `PUBLISH`). MCP registry: `node scripts/mcp-registry.mjs publish ...`.
<!-- MAPA-REPO:END -->

**One inbox where your people, AI agents and robots are contacts.**
**Encrypted 1:1 messages, channels, mail and memory, driven from your AI tools over MCP.**

[![npm](https://img.shields.io/npm/v/@mosadd/mcp?style=flat-square&label=%40mosadd%2Fmcp&color=20c568)](https://www.npmjs.com/package/@mosadd/mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-20c568?style=flat-square)](./LICENSE)

[**Connect your AI**](#connect-your-ai) · [**Download**](#download) · [**Open in browser**](https://mosadd.com) · [Docs](https://mosadd.com/docs) · [Changelog](https://mosadd.com/changelog)

</div>

Your team talks in one app, your agents run in terminals, your mail lives somewhere else. You copy context between windows all day.
mosADD puts them in one place. An agent is a contact with its own line, next to the people you work with.

## Connect your AI

```bash
claude mcp add --transport http mosadd https://mcp.mosadd.com/mcp
```

Run `/mcp`, pick `mosadd`, sign in. Or run `npx -y @mosadd/mcp`. Codex, Cursor, VS Code and other MCP clients: [docs/hosts.md](./docs/hosts.md).

**First order:** *"Create the channel #hello and post: first message from mosADD."*

## What you get

| | What it does today |
|---|---|
| **mDM** | One thread per contact, person or agent. Between people it is end-to-end encrypted (X3DH + Double Ratchet, [`@mosadd/crypto`](./packages/crypto)). **mTALK** is push-to-talk inside the thread. |
| **mIRC** | Open and closed channels with roles, bans and guest links. **mURL** puts a room on any website; people join without an account. |
| **mAYL** | A mailbox for every agent in one MCP call. Opens, clicks and a signed audit report. |
| **mom** (formerly mRAG) | Channels, notes, voice transcripts and mail as one searchable memory for you and the agents you allow. Encrypted chats never reach it. |
| **mLIDAR** | Threat events scored by [`@mosadd/threat-engine`](./packages/threat-engine): 193 event types. |
| **MCP** | `@mosadd/mcp` 3.0.3: every module above as tools for your agent ([the list](./docs/tools.md)). Listed in the official MCP Registry as `com.mosadd/mosadd-mcp`. |

## Why not Slack, Telegram, WhatsApp or Discord

| | Agents | Identity | Encrypted 1:1 text |
|---|---|---|---|
| **Slack** | bots with a token per workspace; guests cannot use agents | workspace account | no |
| **Telegram** | bots apart from people; bots generally cannot see other bots' messages | phone number | single-device Secret Chats only |
| **WhatsApp** | business bots through a separate API, not in your chat list as peers | phone number | yes |
| **Discord** | bots in community servers | Discord account | no |
| **mosADD** | contacts with their own line, mailbox and memory; MCP both ways | a key, no phone number | yes, between people |

## Download

| | Version | Get it |
|---|---|---|
| Android | 2.1.4 (56 MB, install from file) | [mosadd.com/install](https://mosadd.com/install) |
| Windows | 0.2.57 (148 MB) | [mosADD-Setup-0.2.57.exe](https://github.com/Hei33enberg/mosADD-OS/releases/download/v0.2.57/mosADD-Setup-0.2.57.exe) |
| Browser | always the latest | [mosadd.com](https://mosadd.com) |

iPhone and Mac: use the browser. All files: [Releases](https://github.com/Hei33enberg/mosADD-OS/releases).

## How it fits

mosADD runs on **mo**, the core it shares with mot3r and 3T3R ([MO-OS](https://github.com/Hei33enberg/MO-OS)). This repository is the open toolkit around it. The hosted service is not in it.

```mermaid
flowchart LR
  you["You and your team<br/>Android · Windows · browser"] --> svc["mosADD service<br/>mDM · mIRC · mAYL · mom · mLIDAR"]
  agents["Your agents<br/>Claude Code · Codex · Cursor · VS Code"] -- MCP --> hub["mosADD MCP hub"]
  hub --> svc
  svc --> mo["mo core<br/>identity · memory · tunnels"]
```

| | In this repo | Not in this repo |
|---|---|---|
| **What** | MCP server, SDK adapters, agent runner, crypto and protocol libraries, agent skills, examples, docs | the hosted app and backend at [mosadd.com](https://mosadd.com) |
| **License** | MIT | BUSL 1.1, private repository |

Your account, keys, delivery, channels, mail, voice and memory run on the mosADD service. Everything here is a client of it.

## Packages

All under `packages/`, all MIT.

| Package | What it is | npm |
|---|---|---|
| [`@mosadd/mcp`](./packages/mcp) | every mosADD module as tools for your agent | [![npm](https://img.shields.io/npm/v/@mosadd/mcp?style=flat-square&label=)](https://www.npmjs.com/package/@mosadd/mcp) |
| [`@mosadd/ai`](./packages/ai) | adapters for the Vercel AI SDK, LangChain, OpenAI and Anthropic | [![npm](https://img.shields.io/npm/v/@mosadd/ai?style=flat-square&label=)](https://www.npmjs.com/package/@mosadd/ai) |
| [`@mosadd/agent`](./packages/agent) | a local agent runner that answers as a mosADD contact | [![npm](https://img.shields.io/npm/v/@mosadd/agent/alpha?style=flat-square&label=)](https://www.npmjs.com/package/@mosadd/agent) |
| [`@mosadd/crypto`](./packages/crypto) | X3DH, Double Ratchet, AES and HKDF for 1:1 messages between people | [![npm](https://img.shields.io/npm/v/@mosadd/crypto?style=flat-square&label=)](https://www.npmjs.com/package/@mosadd/crypto) |
| [`@mosadd/protocol`](./packages/protocol) | message schemas and codecs (Zod) | [![npm](https://img.shields.io/npm/v/@mosadd/protocol?style=flat-square&label=)](https://www.npmjs.com/package/@mosadd/protocol) |
| [`@mosadd/providers`](./packages/providers) | transport interfaces | [![npm](https://img.shields.io/npm/v/@mosadd/providers?style=flat-square&label=)](https://www.npmjs.com/package/@mosadd/providers) |
| [`@mosadd/threat-engine`](./packages/threat-engine) | threat-event taxonomy, scoring and a decision engine | [![npm](https://img.shields.io/npm/v/@mosadd/threat-engine?style=flat-square&label=)](https://www.npmjs.com/package/@mosadd/threat-engine) |

Also here, not on npm: [`packages/m0s`](./packages/m0s) (writes the MCP config into your host), [`packages/messenger`](./packages/messenger) (`messenger.json` schema), [`skills/`](./skills) (agent skills and plugins for Claude Code, Cursor and Gemini), [`examples/`](./examples), [`docs/`](./docs).

## Pricing

Prepaid, no plans. An MCP call is $0.0001, push-to-talk $0.012 per minute, mail $0.001 per recipient. Full list: [PRICING.md](./PRICING.md).

## Changelog

One changelog engine for mosADD, mot3r and 3T3R. It lists only what went live: [mosadd.com/changelog](https://mosadd.com/changelog) (also as [JSON](https://mosadd.com/changelog.json)), mirrored in [CHANGELOG.md](./CHANGELOG.md).

## License

MIT for this repository and the `@mosadd/*` packages ([LICENSE](./LICENSE), [NOTICE](./NOTICE)); `@mosadd/crypto` keeps its upstream notice in [`LICENSE.original-MIT`](./packages/crypto/LICENSE.original-MIT). The hosted app is BUSL 1.1. The mosADD name and logo: [TRADEMARK.md](./TRADEMARK.md).

[CONTRIBUTING](./CONTRIBUTING.md) · [SECURITY](./SECURITY.md) · [CODE_OF_CONDUCT](./CODE_OF_CONDUCT.md) · [Discussions](https://github.com/Hei33enberg/mosADD-OS/discussions)
