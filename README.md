# Agent Command Center — FOX STUDIO AI Office (5 Pixel Studio Themes)

An **Antigravity MCP App UI Plugin** combining an editorial 3-column **AI Office** workspace with **5 distinct hand-crafted pixel-art diorama scenes & UI themes** for orchestrating multiple agents, real-time business intelligence collection, and automated dev supervision.

## 5 Switchable Pixel Studio UI Themes

Click **`✦ 皮肤切换`** inside the console to switch themes live (persisted automatically):

1. **深夜暖光工作室 (`obsidian-studio` · Cozy Obsidian)** — Dark obsidian studio with warm brass desk lamps, sleeping cat, champagne-gold accents, and serene editorial chrome.
2. **赛博像素指挥舱 (`cyber-bunker` · Neon Cyber Bunker)** — Midnight indigo holographic war-room with electric cyan/magenta HUD styling and crisp chamfered frames.
3. **晨光北欧像素画室 (`sunlit-atelier` · Sunlit Atelier)** — Bright daylight warm-oak studio with morning sunbeams, sleeping corgi, terracotta & sage light-mode palette.
4. **16-Bit 像素冒险公会 (`retro-guild` · JRPG Guildhall)** — Cozy stone-and-hearth fantasy guildhall with double parchment-gold pixel borders and classic RPG quest-board feel.
5. **复古绿幕终端实验室 (`gameboy-lab` · Phosphor Lab)** — Monochrome 4-shade phosphor-green vintage mainframe lab with strict 0px pixel edges and CRT scanline texture.

## Core Modules

- **AI Office 3-Column Stage**: Interactive pixel diorama with 4 clickable corner desk hotspots (`Intel`, `Supervisor`, `Frontend`, `Backend`), right-hand Agent Inspector with starter prompts, quick dispatch composer, and live Antigravity radar.
- **Dev Supervisor Panel**: Real-time local Git scanner (`branch`, `git status`, `diff`, commits) + `PASS / REJECT / WARN` audit & rejection log.
- **Quest Kanban Board**: 4-stage multi-agent workflow (`todo → in_progress → review → done`) with one-click agent dispatch & rejection loop.
- **Hot Intel Feed & Cron Schedules**: Live fetch across 4 domains (`AI/Tech`, `Social Trends`, `Finance`, `Competitor/RSS`), custom RSS manager, and Antigravity Cron automation creator.

## Local Setup

```bash
npm install
npm run build:ui
```

Place under `~/.gemini/config/plugins/agent-command-center/` to load automatically in Antigravity (left sidebar full-page & right auxiliary pane `+` menu).
