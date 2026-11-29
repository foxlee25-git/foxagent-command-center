# Agent Command Center (8-Bit Pixel HQ)

An **Antigravity MCP App UI Plugin** built in retro 8-bit / 16-bit pixel-art style for orchestrating multiple agents, real-time business intelligence collection, and automated dev supervision.

## Features

- **Pixel Command Floor**: 8-bit pixel agent bays (`Collector`, `Supervisor`, `Dev Squad`) with live status bubbles and animated sprites.
- **Agent Radar & One-Click Dispatch**: Live connection to Antigravity `ConversationService`, 10s auto-scan radar, and pre-configured dispatch templates for Hot-Intel Collector, Dev Supervisor, and Dev Execution agents.
- **Dev Supervisor Panel**: Real-time local Git repository scanner (`branch`, `git status`, `diff --stat`, recent commits) + structured `PASS / REJECT / WARN` audit & rejection log.
- **Quest Kanban Board**: 4-stage multi-agent workflow (`todo → in_progress → review → done`) with one-click agent dispatch and review rejection loop.
- **Hot Intel Feed & Cron Schedules**: Real-time fetching across 4 domains (`AI/Tech & Open Source`, `Social/Traffic Trends`, `Finance/Markets`, `Competitor/RSS`), custom RSS source manager, and Antigravity scheduled automation generator.
- **Bundled SOP Skills**:
  - `skills/hot-intel-collector/SKILL.md`
  - `skills/dev-supervisor/SKILL.md`

## Local Setup

```bash
npm install
npm run build:ui
```

Place or clone this directory under `~/.gemini/config/plugins/agent-command-center/` to load automatically in Antigravity (available in both the left sidebar full-page view and the right auxiliary pane `+` menu).
