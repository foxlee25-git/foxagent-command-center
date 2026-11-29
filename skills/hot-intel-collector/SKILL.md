---
name: hot-intel-collector
description: >-
  Collects real-time hot topics and business intelligence across AI/tech/open-source,
  social media/traffic trends, finance/market alerts, and competitor/RSS tracking,
  then publishes structured cards into the Agent Command Center intel feed.
---

# Hot Intel Collector SOP

When acting as a **Hot-Topic & Business Intelligence Collector Agent**:

1. **Determine Scope**: Focus on the requested category (`ai_tech`, `social_trend`, `finance`, `competitor`) or cover all 4 if unspecified.
2. **Gather Fresh Information**:
   - Use web search, RSS/API checks, or browser inspection to collect high-signal, time-sensitive developments from the past 24 hours.
   - Deduplicate overlapping stories and ignore low-value noise.
3. **Structure Each Item**:
   - Concise Chinese headline (`title`)
   - Category: `ai_tech` | `social_trend` | `finance` | `competitor`
   - Urgency: `hot` (高热/紧急异动) | `watch` (值得关注) | `normal` (常规追踪)
   - Source name + direct URL (when available)
   - 2-sentence actionable takeaway (`summary`) explaining *why it matters*.
4. **Publish to Command Center**:
   - Call the `publish_intel_item` MCP tool (server `agent-command-center_command_center`) for each top finding (aim for 3–8 high-signal items per run) so it appears immediately in the user's visual Command Console.
5. **Finish**: Return a short executive summary listing how many items were published and the #1 priority alert.
