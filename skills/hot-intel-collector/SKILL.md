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
2. **Run Automated Multi-Channel Collector (Preferred)**:
   - Execute `node C:\Users\Administrator\.gemini\config\plugins\agent-command-center\src\run-intel-pipeline.mjs --min-urgency=watch --max-items=16` (or `--min-urgency=hot` for high-heat-only hourly runs).
   - The pipeline fetches all 4 channels concurrently:
     - **AI / Open-Source (`ai_tech`)**: Hacker News Top Stories, GitHub AI/Agent Search API, Hugging Face Blog RSS
     - **Social Trends (`social_trend`)**: V2EX Hot Topics API, IT之家 RSS, Product Hunt Atom Feed
     - **Finance (`finance`)**: CNBC Top News RSS, CNBC Tech & Markets RSS
     - **Competitors (`competitor`)**: OpenAI News RSS, Google DeepMind Blog RSS, TechCrunch AI RSS
   - Built-in deduplication automatically drops duplicates via canonical URL normalization (stripping tracking query params), normalized title matching (ignoring GitHub star count drift), and cross-source bigram title similarity ($\ge 0.72$) within a 48-hour rolling window.
3. **Supplement & Refine High-Signal Stories**:
   - Inspect newly fetched items via `get_console_state` (server `agent-command-center_command_center`).
   - For major breaking stories not yet covered by RSS/API feeds, gather fresh context via web search and structure each item with:
     - Concise Chinese headline (`title`)
     - Category: `ai_tech` | `social_trend` | `finance` | `competitor`
     - Urgency: `hot` (高热/紧急异动) | `watch` (值得关注) | `normal` (常规追踪)
     - Source name + direct URL (when available)
     - 2-sentence actionable takeaway (`summary`) explaining *why it matters*.
4. **Publish to Command Center**:
   - Call `publish_intel_item` (server `agent-command-center_command_center`) for any additional curated findings; server-side deduplication prevents duplicate entries automatically.
5. **Finish**: Return a short executive summary listing how many items were scanned, deduplicated, and published, plus the #1 priority alert.
