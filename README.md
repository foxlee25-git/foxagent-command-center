# Fox AI Office — Pixel-Art Multi-Agent Command Center & Skill UI Studio (v4.0)

Turn raw `SKILL.md` files and multi-agent workflows into a **cozy 5-theme pixel-art AI Office**. Runs both as a **standalone Global Web SaaS (`npm run web`)** with unified OpenRouter/Credits billing AND as an **Antigravity MCP App Plugin** bridged to OpenClaw/MyClaw, Hermes, and Antigravity.

## Highlights

- **5 Switchable Pixel-Art Studio Themes** (Keys `1–5` or `⌘K`):
  1. **Cozy Obsidian** (`obsidian-studio`) — Warm brass desk lamps, sleeping tabby cat, champagne-gold editorial chrome.
  2. **Neon Cyber Bunker** (`cyber-bunker`) — Holographic war-table, cyan/magenta HUD telemetry.
  3. **Sunlit Atelier** (`sunlit-atelier`) — Bright Nordic daylight studio, morning sunbeams, sleeping corgi.
  4. **JRPG Guildhall** (`retro-guild`) — 16-bit hearth fireplace, double parchment-gold pixel frames.
  5. **Phosphor Lab** (`gameboy-lab`) — 4-shade vintage monochrome phosphor-green CRT lab.
- **Overseas Web SaaS + Credits & OpenRouter Relay**:
  - Standalone HTTP server (`npm run web`, default `http://127.0.0.1:3789`, deploy-ready for Railway / Fly.io / Render).
  - Unified `Fox Cloud Relay` routed via **OpenRouter** (or any OpenAI-compatible relay) with tier-based Credits pricing (`Lite 1 Cr / Flash 2 Cr / Pro 5 Cr`), Daily Safety Cap circuit-breaker, BYOK mode, founder margin telemetry, and **Polar.sh / Lemon Squeezy** webhook (`POST /api/webhooks/billing`).
  - Instant **EN / 中文** bilingual toggle.
- **Skill Store & No-Code Pixel UI Wrapper**:
  - Auto-discovers installed `SKILL.md` files and wraps each one into a graphical interactive form app.
  - Install third-party skills from GitHub/Raw URLs, pasted Markdown, or local paths, customize icons & form fields, and add any skill as a node in the visual workflow canvas.
- **Visual Pixel Workflow Canvas & Multi-Engine Gateway Hub**:
  - Orchestrate **Fox Cloud**, **Antigravity**, **MyClaw / OpenClaw** (`/hooks/agent`), **Hermes Gateway** (`/v1/chat/completions`), and **Webhooks** with live animated energy pipes and copy-ready reverse MCP configs.
- **Dev Supervisor, Quest Kanban & Real-Time Intel Feed**:
  - Local Git diff/branch scanner, structured `PASS / REJECT / WARN` audit log, 4-stage Kanban board, live multi-domain RSS/API intel pipeline, and Cron schedule generator.

## Quick Start

### 1. Run as Standalone Web SaaS (Browser)
```bash
cp .env.example .env   # add OPENROUTER_API_KEY & optional Polar/Lemon Squeezy webhook secret
npm install
npm run build:ui
npm run web            # opens http://127.0.0.1:3789
```

### 2. Run as Antigravity MCP App Plugin
Place this repository under `~/.gemini/config/plugins/agent-command-center/` and open **Agent 中控台** from the Antigravity sidebar or `+` side pane.
