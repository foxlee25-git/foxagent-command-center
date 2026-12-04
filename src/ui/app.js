import {
  App,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";

const app = new App({ name: "Agent Command Center", version: "4.0.0" }, {});
const IS_STANDALONE_WEB = window.parent === window;

// ---------------------------------------------------------------------------
// 5 Distinct Pixel Studio Themes (with swatch color + hotkey 1..5)
// ---------------------------------------------------------------------------
const THEMES = [
  {
    id: "obsidian-studio",
    key: "1",
    free: true,
    swatch: "#dfa96a",
    name: "深夜暖光工作室",
    en: "Cozy Obsidian",
    badge: "FLOOR 01",
    eyebrow: "YOUR SPACE, YOUR PACE",
    title: "AI Office.",
    subtitle: "让想法有处落座，让工作保持专注。",
    subtitleEn: "Turn raw SKILL.md & multi-agent workflows into a cozy pixel studio.",
    mood: "一个安静的思考空间",
    moodEn: "A calm late-night focus room",
    tag: "黑金暖光 · 静谧专注",
    tagEn: "Warm Obsidian · Calm Focus",
  },
  {
    id: "cyber-bunker",
    key: "2",
    free: false,
    swatch: "#38e8ff",
    name: "赛博像素指挥舱",
    en: "Neon Cyber Bunker",
    badge: "SECTOR 07",
    eyebrow: "TACTICAL MULTI-AGENT OPS",
    title: "Cyber HQ.",
    subtitle: "全息战情沙盘与并发 Agent 战术调度中心。",
    subtitleEn: "Holographic war-table for high-velocity multi-agent dispatch.",
    mood: "全息态势监控在线",
    moodEn: "Holographic telemetry online",
    tag: "霓虹青粉 · 战术终端",
    tagEn: "Neon Cyan · Tactical HUD",
  },
  {
    id: "sunlit-atelier",
    key: "3",
    free: true,
    swatch: "#c8643c",
    name: "晨光北欧像素画室",
    en: "Sunlit Atelier",
    badge: "LOFT 03",
    eyebrow: "MORNING CLARITY · LIGHT MODE",
    title: "Sunlit Studio.",
    subtitle: "清透日光与咖啡香气里的多 Agent 协作空间。",
    subtitleEn: "Sunlit Nordic desk for daylight writing, research & shipping.",
    mood: "阳光洒满的灵感桌面",
    moodEn: "Morning sunbeams & fresh espresso",
    tag: "浅色治愈 · 暖木日光",
    tagEn: "Warm Daylight · Cozy Light",
  },
  {
    id: "retro-guild",
    key: "4",
    free: false,
    swatch: "#e0af52",
    name: "16-Bit 像素冒险公会",
    en: "JRPG Guildhall",
    badge: "GUILD HALL",
    eyebrow: "QUEST BOARD & PARTY MANAGER",
    title: "Agent Guild.",
    subtitle: "招募侦察兵、开发勇者与监工长老，推进主线任务。",
    subtitleEn: "Assemble your scout, builders & guild reviewer on one quest board.",
    mood: "壁炉温暖 · 任务悬赏中",
    moodEn: "Warm hearth · Quests active",
    tag: "复古 RPG · 鎏金像素框",
    tagEn: "16-Bit RPG · Guild Gold",
  },
  {
    id: "gameboy-lab",
    key: "5",
    free: false,
    swatch: "#76ee8e",
    name: "复古绿幕终端实验室",
    en: "Phosphor Lab",
    badge: "LAB-88",
    eyebrow: "MONOCHROME PHOSPHOR CONSOLE",
    title: "Phosphor Lab.",
    subtitle: "极客单色荧光绿终端，零干扰硬核盯盘。",
    subtitleEn: "Zero-distraction 4-shade phosphor console for hardcore ops.",
    mood: "CRT 信号稳定 · 4-SHADE",
    moodEn: "CRT lock · 4-shade phosphor",
    tag: "复古绿幕 · 极客硬核",
    tagEn: "Retro Mono · Phosphor Green",
  },
];

// Calibrated 4 corner desk coordinates matching generated 16:9 dioramas
const TEAM_AGENTS = [
  {
    id: "intel",
    letter: "I",
    name: "Intel",
    cn: "热点侦察官",
    role: "collector",
    model: "flash",
    pos: { left: "26%", top: "28%" },
    direction: "7×24h 追踪 AI 科技开源、社媒热搜、财经异动与竞品动态，去重提炼并自动推送至情报流。",
    starters: [
      {
        label: "抓取今日 4 大领域高热情报并入库",
        prompt: "你现在是「热点情报收集 Agent」。请检索最近 24 小时内 AI/科技开源、社媒/流量热搜、财经/金融异动、竞品动态最具即时性的 6 条重点，逐条调用 publish_intel_item 写入中控台，并给出 3 句话总结。",
      },
      {
        label: "只盯 AI / GitHub 开源前沿项目",
        prompt: "你现在是「热点情报收集 Agent」。请聚焦最近 24 小时 AI 与开源生态（GitHub、Hacker News、模型发布），整理 5 条高价值更新并调用 publish_intel_item(category='ai_tech') 写入中控台。",
      },
      {
        label: "监控财经市场异动与竞品动态",
        prompt: "你现在是「热点情报收集 Agent」。请检索最新全球财经异动与核心竞品动态，提炼 5 条关键情报调用 publish_intel_item 写入中控台。",
      },
    ],
    targetTab: "intel",
  },
  {
    id: "supervisor",
    letter: "S",
    name: "Supervisor",
    cn: "代码监工官",
    role: "supervisor",
    model: "pro",
    pos: { left: "78%", top: "28%" },
    direction: "盯紧所有开发 Agent 的代码改动、分支状态与单测结果，不通过自动打回并沉淀审计日志。",
    starters: [
      {
        label: "扫描受监控仓库 Git 改动并做代码审查",
        prompt: "你现在是「开发监工 Agent」。请先调用 get_console_state 读取受监控的仓库与待验收任务，检查 git status / diff 与测试，调用 record_supervisor_review 将审查结论写入中控台。",
      },
      {
        label: "检查看板中所有待验收任务并给出结论",
        prompt: "你现在是「开发监工 Agent」。请调用 get_console_state 查看 status='review' 的任务，逐项核验完成质量，通过则 upsert_task 改为 done，否则改回 in_progress 并写入 record_supervisor_review。",
      },
      {
        label: "生成一份全盘风险与测试覆盖体检报告",
        prompt: "你现在是「开发监工 Agent」。请对当前重点仓库做一次安全与回归测试体检，将风险点调用 record_supervisor_review 写入中控台。",
      },
    ],
    targetTab: "supervisor",
  },
  {
    id: "frontend",
    letter: "F",
    name: "Frontend",
    cn: "前端开发伙伴",
    role: "dev",
    model: "pro",
    pos: { left: "23%", top: "71%" },
    direction: "负责页面视觉、组件交互、响应式布局与主题皮肤打磨，完成后自动提请监工验收。",
    starters: [
      {
        label: "领取看板待分配任务并开始前端开发",
        prompt: "你现在是「前端开发 Agent」。请调用 get_console_state 查看看板待分配的前端任务，在独立工作区完成开发和自测，完成后调用 upsert_task 更新为 review 提请监工验收。",
      },
      {
        label: "排查当前 UI 响应式适配与视觉细节",
        prompt: "你现在是「前端开发 Agent」。请检查当前项目的界面在宽屏与窄侧边栏下的排版与交互，修复发现的问题并提请监工验收。",
      },
      {
        label: "把新想法拆成前端实现方案与任务卡",
        prompt: "你现在是「前端开发 Agent」。请帮我把新页面需求拆解为 3~5 个清晰的任务卡，并调用 upsert_task 写入中控台看板。",
      },
    ],
    targetTab: "kanban",
  },
  {
    id: "backend",
    letter: "B",
    name: "Backend",
    cn: "后端架构伙伴",
    role: "dev",
    model: "pro",
    pos: { left: "80%", top: "71%" },
    direction: "负责服务端接口、数据持久化、定时调度与外部数据源接入，保证高可靠与单测通过。",
    starters: [
      {
        label: "接入新的业务数据源或 webhook 推送",
        prompt: "你现在是「后端开发 Agent」。请检查中控台服务端数据源架构，准备扩展新的业务 API / 飞书或钉钉推送能力，并补齐验证测试后提请监工验收。",
      },
      {
        label: "优化并发抓取与任务持久化性能",
        prompt: "你现在是「后端开发 Agent」。请审计服务端并发抓取、错误处理与文件锁写入逻辑，优化健壮性并跑完回归测试后提交监工审查。",
      },
      {
        label: "将后端需求拆分为可执行任务卡",
        prompt: "你现在是「后端开发 Agent」。请梳理当前系统的后端待办项，调用 upsert_task 写入中控台看板并标明优先级。",
      },
    ],
    targetTab: "kanban",
  },
];

const CATEGORY_META = {
  ai_tech: { label: "AI/科技开源", tag: "AI", cls: "badge-info" },
  social_trend: { label: "社媒/流量热搜", tag: "HOT", cls: "badge-warn" },
  finance: { label: "财经/金融异动", tag: "FIN", cls: "badge-success" },
  competitor: { label: "竞品/网站追踪", tag: "RIVAL", cls: "badge-muted" },
};

const URGENCY_META = {
  hot: { label: "★ 高热异动", cls: "badge-danger" },
  watch: { label: "▲ 重点关注", cls: "badge-warn" },
  normal: { label: "常规追踪", cls: "badge-muted" },
};

const KANBAN_COLS = [
  { key: "todo", label: "待分配" },
  { key: "in_progress", label: "开发中" },
  { key: "review", label: "监工验收" },
  { key: "done", label: "已完成" },
];

const ENGINE_ICONS = {
  hosted_cloud: { icon: "☁️", label: "Fox Cloud", cls: "badge-info" },
  easyclaw: { icon: "🦞", label: "EasyClaw", cls: "badge-success" },
  antigravity: { icon: "⚡", label: "AGY", cls: "badge-info" },
  openclaw: { icon: "🦞", label: "OpenClaw", cls: "badge-warn" },
  hermes: { icon: "🪽", label: "Hermes", cls: "badge-success" },
  webhook: { icon: "🔗", label: "Webhook", cls: "badge-muted" },
};

const SKILL_ICON_CHOICES = ["🧩", "🔥", "🛡️", "🎨", "✍️", "📡", "🧠", "💎", "🚀", "🕹️", "📊", "🔍"];

const COMMUNITY_SKILL_PRESETS = [
  {
    slug: "x-thread-writer",
    displayName: "X Thread & Viral Hook Writer",
    icon: "🚀",
    category: "Growth & Social",
    markdown: `---
name: x-thread-writer
description: Turn any product launch, news story, or rough idea into a high-retention 7-tweet X thread with 3 scroll-stopping hooks.
---

# X Thread & Viral Hook Writer

## 1. Extract the Contrarian Hook
Identify the sharpest curiosity gap, metric, or visual proof point.

## 2. Draft 3 Opening Hooks
Provide 3 distinct tweet-1 hooks (Story, Contrarian, Numbered Breakdown).

## 3. Write 7-Tweet Thread + CTA
Short punchy lines, concrete examples, and a crisp closing call-to-action.`,
  },
  {
    slug: "daily-builder-brief",
    displayName: "HN & GitHub Daily Builder Brief",
    icon: "🔥",
    category: "Tech & Intel",
    markdown: `---
name: daily-builder-brief
description: Curate today's highest-signal AI launches, open-source breakouts, and indie monetization opportunities in a 2-minute brief.
---

# Daily Builder Brief

## 1. Top 5 High-Signal Releases
Summarize the 5 most impactful developer & AI launches from the last 24h.

## 2. Why It Matters
Give 1 sharp sentence per item on business or engineering impact.

## 3. Opportunity Radar
Highlight 1 concrete gap or micro-SaaS angle builders can ship this week.`,
  },
  {
    slug: "competitor-teardown",
    displayName: "Competitor Landing Page Teardown",
    icon: "🔍",
    category: "Strategy & Pricing",
    markdown: `---
name: competitor-teardown
description: Dissect any competitor's positioning, pricing tiers, conversion hooks, and wedge opportunities into an executive teardown.
---

# Competitor Teardown

## 1. Positioning & ICP
Clarify their headline promise and core paying customer.

## 2. Pricing & Paywall Audit
Break down Free / Pro / Team tiers and where upgrades trigger.

## 3. Unfair Wedge Playbook
List 3 concrete product or UX moves to outflank them.`,
  },
  {
    slug: "pr-code-auditor",
    displayName: "PR Security & Bug Auditor",
    icon: "🛡️",
    category: "Dev & Supervisor",
    markdown: `---
name: pr-code-auditor
description: Audit git diffs or code snippets for security bugs, race conditions, missing edge cases, and P0/P1/P2 remediation steps.
---

# PR Security & Bug Audit

## 1. Critical Risk Scan
Flag auth leaks, injection risks, unhandled errors, and data loss paths.

## 2. Edge Cases & Test Gaps
Identify missing assertions and brittle assumptions.

## 3. Verdict & Fix Checklist
Output PASS / REJECT with concrete file-level fix steps.`,
  },
  {
    slug: "exec-research-memo",
    displayName: "YC-Style 1-Pager Research Memo",
    icon: "📊",
    category: "Research & Strategy",
    markdown: `---
name: exec-research-memo
description: Distill messy notes, market links, or brainstorms into a crisp investor-ready 1-page decision memo with risks and next steps.
---

# Executive 1-Pager Memo

## 1. Core Thesis
State the decision or market bet in two crisp sentences.

## 2. Evidence & Unit Economics
Summarize key numbers, constraints, and trade-offs.

## 3. 7-Day Action Plan
Output 3 concrete owners/milestones to validate immediately.`,
  },
  {
    slug: "xhs-viral-rewriter",
    displayName: "小红书 / 公众号爆款改写官",
    icon: "✍️",
    category: "内容与流量",
    markdown: `---
name: xhs-viral-rewriter
description: 把任意长文、新闻热点或产品卖点一键改写为高点击率的小红书图文笔记与公众号标题套装。
---

# 小红书 / 公众号爆款改写官

## 1. 提炼核心情绪与钩子
提取原始素材中最具反差感、利益点或稀缺性的 3 个核心观点。

## 2. 生成 5 个爆款标题
结合数字、痛点与场景给出 5 个可直接发布的高点击标题。

## 3. 输出结构化正文与标签
按「黄金开头 → 分点干货 → 互动结尾」输出正文，并附带 8 个高热精准 Hashtag。`,
  },
  {
    slug: "cold-email-outreach",
    displayName: "Cold Email Outreach Sequence",
    icon: "📧",
    category: "Growth & Sales",
    markdown: `---
name: cold-email-outreach
description: Craft a 3-step B2B cold email sequence with personalized opening lines, 3 high-open subject variants, and a zero-friction CTA.
---

# Cold Email Outreach Writer

## 1. ICP Pain & Trigger Research
Identify the prospect's urgent workflow bottleneck and measurable ROI hook.

## 2. Draft 3 Subject Lines + Email 1 (Under 90 Words)
Write a concise, non-salesy first touch with a single low-friction question CTA.

## 3. 2 Follow-Up Touches (Day 3 & Day 7)
Provide a value-add bump email and a polite breakup email that boosts reply rate.`,
  },
  {
    slug: "seo-blog-outline",
    displayName: "SEO Blog & Outline Builder",
    icon: "📝",
    category: "SEO & Content",
    markdown: `---
name: seo-blog-outline
description: Build a search-intent matched SEO article blueprint with keyword clusters, H1/H2/H3 outline, meta tags, and FAQ schema ideas.
---

# SEO Blog & Outline Builder

## 1. Search Intent & Keyword Cluster
Map primary keyword, 6 long-tail semantic keywords, and reader intent stage.

## 2. Structured H1 / H2 / H3 Blueprint
Create a scannable outline with word-count targets, proof points, and internal link hooks.

## 3. Meta Title, Description & FAQ Block
Output click-worthy meta title (<60 chars), meta description (<155 chars), and 4 high-intent FAQs.`,
  },
  {
    slug: "landing-page-critic",
    displayName: "Landing Page Copy Critic",
    icon: "🎯",
    category: "Conversion & UX",
    markdown: `---
name: landing-page-critic
description: Roast and rewrite any SaaS landing page Hero, value prop, pricing table, and CTA to eliminate friction and lift signup conversion.
---

# Landing Page Copy Critic

## 1. 5-Second Above-the-Fold Clarity Audit
Score the headline, subheadline, and primary CTA on clarity, specificity, and urgency.

## 2. Top 5 Conversion Friction Points
Identify vague jargon, missing social proof, and pricing objection gaps.

## 3. Drop-In Rewritten Hero & Pricing Copy
Provide ready-to-paste improved headline, subhead, 3 benefit bullets, and CTA button text.`,
  },
  {
    slug: "api-sql-debugger",
    displayName: "API & SQL Performance Debugger",
    icon: "🔧",
    category: "Dev & Backend",
    markdown: `---
name: api-sql-debugger
description: Diagnose API stack traces, slow SQL queries, or HTTP/CORS errors with root-cause analysis, patched code, and index recommendations.
---

# API & SQL Debugger

## 1. Root Cause Diagnosis
Pinpoint the exact failure point, bottleneck, or misconfiguration from the error/query input.

## 2. Drop-In Patched Query or Handler
Provide a clean corrected version with safe parameterization and edge-case guards.

## 3. Performance & Guardrail Checklist
Recommend composite indexes, timeouts, retries, or monitoring assertions to prevent regressions.`,
  },
];

const SCENES = window.__THEME_SCENES__ || {};

const ui = {
  snapshot: null,
  lang: IS_STANDALONE_WEB ? "en" : "zh",
  persona: "all",
  showPersonaBar: false,
  theme: "obsidian-studio",
  proPreviewTimer: null,
  proPreviewTheme: null,
  showThemePicker: false,
  showBillingModal: false,
  pureDiorama: false,
  sfxEnabled: false,
  paletteOpen: false,
  paletteQuery: "",
  activeTab: "radar", // radar | skills | workflow | engines | drafts | supervisor | kanban | intel
  selectedAgentId: "intel",
  selectedWorkflowId: "wf_cross_engine",
  selectedStepId: "s1",
  runningStepId: null,
  wfRunning: false,
  // Skill Deck & UI Wrapper state
  skillScopeFilter: "all",
  skillSearch: "",
  selectedSkillId: "",
  showInstallSkill: false,
  installMode: IS_STANDALONE_WEB ? "presets" : "url", // url | markdown | local | presets
  editingWrapper: false,
  wrapperDraft: null,
  skillRunEngine: IS_STANDALONE_WEB ? "hosted_cloud" : "antigravity",
  skillRunModel: "flash",
  skillFormValues: {},
  busy: false,
  autoRefresh: false,
  autoTimer: null,
  composerEngine: IS_STANDALONE_WEB ? "hosted_cloud" : "antigravity",
  composerModel: "flash",
  composerPrompt: "",
  lastFallbackPrompt: null,
  showManualReview: false,
  showNewTask: false,
  rejectingTaskId: null,
  intelFilter: "all",
  showAddIntel: false,
  showAddSource: false,
  showAddSchedule: false,
  showAddEngine: false,
  detectedClawPath: "",
};

function tr(en, zh) {
  return ui.lang === "en" ? en : zh;
}

// Pure Web Audio 8-bit Micro-SFX (zero external assets, optional toggle)
let audioCtx = null;
function playSfx(kind = "click") {
  if (!ui.sfxEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = kind === "theme" ? "triangle" : "square";
    const t = audioCtx.currentTime;
    if (kind === "dispatch") {
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.setValueAtTime(780, t + 0.06);
      gain.gain.setValueAtTime(0.035, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.17);
    } else if (kind === "theme") {
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.setValueAtTime(660, t + 0.05);
      gain.gain.setValueAtTime(0.03, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.13);
    } else {
      osc.frequency.setValueAtTime(620, t);
      gain.gain.setValueAtTime(0.02, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + 0.055);
    }
  } catch {
    // ignore audio block
  }
}

function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderLiteMarkdown(raw = "") {
  const safe = esc(raw);
  const lines = safe.split(/\r?\n/);
  const out = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      out.push('<div style="height:5px"></div>');
      continue;
    }
    const fmtInline = (s) =>
      s
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    if (trimmed.startsWith("#### ")) {
      out.push(`<h4>${fmtInline(trimmed.slice(5))}</h4>`);
    } else if (trimmed.startsWith("### ")) {
      out.push(`<h3>${fmtInline(trimmed.slice(4))}</h3>`);
    } else if (trimmed.startsWith("## ")) {
      out.push(`<h3>${fmtInline(trimmed.slice(3))}</h3>`);
    } else if (trimmed.startsWith("&gt; ")) {
      out.push(`<blockquote>${fmtInline(trimmed.slice(5))}</blockquote>`);
    } else if (/^[-*]\s+/.test(trimmed)) {
      out.push(`<p>• ${fmtInline(trimmed.replace(/^[-*]\s+/, ""))}</p>`);
    } else if (/^\d+\.\s+/.test(trimmed)) {
      out.push(`<p>${fmtInline(trimmed)}</p>`);
    } else {
      out.push(`<p>${fmtInline(trimmed)}</p>`);
    }
  }
  return `<div class="md-rich">${out.join("")}</div>`;
}

function fmtTime(iso) {
  if (!iso) return "--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60) return "刚刚";
  if (diff < 3600) return `${Math.floor(diff / 60)}m前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h前`;
  return d.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function toast(msg, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

function getThemeMeta(id = ui.theme) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

function getSelectedAgent() {
  return TEAM_AGENTS.find((a) => a.id === ui.selectedAgentId) || TEAM_AGENTS[0];
}

function selectAgent(agentId) {
  ui.selectedAgentId = agentId;
  const ag = getSelectedAgent();
  ui.composerModel = ag.model;
  ui.composerPrompt = ag.starters[0].prompt;
  playSfx("click");
  render();
}

ui.composerPrompt = TEAM_AGENTS[0].starters[0].prompt;

function applyStudioTheme(themeId) {
  ui.theme = THEMES.some((t) => t.id === themeId) ? themeId : "obsidian-studio";
  document.documentElement.setAttribute("data-studio-theme", ui.theme);
}

function isThemeUnlocked(themeId) {
  const meta = getThemeMeta(themeId);
  if (meta.free) return true;
  const plan = ui.snapshot?.billing?.plan || "free";
  return plan !== "free";
}

let _trackedFirstRun = false;
function trackFunnel(event, props = {}) {
  if (!IS_STANDALONE_WEB) return;
  try {
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, props }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}

async function switchStudioTheme(themeId) {
  const meta = getThemeMeta(themeId);
  if (ui.proPreviewTimer) {
    clearTimeout(ui.proPreviewTimer);
    ui.proPreviewTimer = null;
  }

  if (!isThemeUnlocked(themeId)) {
    const prevSaved = ui.snapshot?.meta?.theme || "obsidian-studio";
    ui.proPreviewTheme = themeId;
    trackFunnel("pro_theme_preview", { theme: themeId });
    applyStudioTheme(themeId);
    playSfx("theme");
    render();
    toast(
      tr(
        `Previewing Pro Studio "${meta.en}" (15s). Unlock all 5 forever with the $9 Starter Pack!`,
        `正在预览 Pro 皮肤「${meta.name}」(15秒)，\$9 入门包即可永久解锁全套 5 款皮肤！`
      ),
      "warn"
    );
    ui.proPreviewTimer = setTimeout(() => {
      if (ui.proPreviewTheme === themeId && !isThemeUnlocked(themeId)) {
        ui.proPreviewTheme = null;
        applyStudioTheme(isThemeUnlocked(prevSaved) ? prevSaved : "obsidian-studio");
        render();
      }
    }, 15000);
    return;
  }

  ui.proPreviewTheme = null;
  applyStudioTheme(themeId);
  playSfx("theme");
  render();
  toast(tr(`Theme switched: ${meta.en}`, `已切换皮肤：${meta.name} (${meta.en})`), "success");
  await callTool("app_set_theme", { theme: ui.theme }, true);
}

const GUEST_BYOK_STORAGE_KEY = "fox_guest_byok_v1";
function loadGuestByok() {
  if (!IS_STANDALONE_WEB) return null;
  try {
    const raw = localStorage.getItem(GUEST_BYOK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function saveGuestByok(cfg) {
  if (!IS_STANDALONE_WEB) return;
  try {
    if (!cfg || !cfg.apiKey) {
      localStorage.removeItem(GUEST_BYOK_STORAGE_KEY);
    } else {
      localStorage.setItem(GUEST_BYOK_STORAGE_KEY, JSON.stringify(cfg));
    }
  } catch {}
}

async function callTool(name, args = {}, silent = false) {
  if (!silent) {
    ui.busy = true;
    render();
  }
  try {
    let res;
    if (IS_STANDALONE_WEB) {
      const headers = { "Content-Type": "application/json" };
      const guestByok = loadGuestByok();
      if (guestByok?.apiKey) {
        headers["X-Fox-Byok-Key"] = guestByok.apiKey;
        headers["X-Fox-Byok-Provider"] = guestByok.provider || "openrouter";
        if (guestByok.baseUrl) headers["X-Fox-Byok-Base"] = guestByok.baseUrl;
        if (guestByok.fastModel) headers["X-Fox-Byok-Fast"] = guestByok.fastModel;
        if (guestByok.proModel) headers["X-Fox-Byok-Pro"] = guestByok.proModel;
        headers["X-Fox-Byok-Enabled"] = guestByok.byokEnabled === false ? "0" : "1";
      }
      const httpRes = await fetch("/api/tool", {
        method: "POST",
        headers,
        body: JSON.stringify({ name, arguments: args }),
      });
      res = await httpRes.json();
    } else {
      res = await app.callServerTool({ name, arguments: args });
    }
    if (res?.isError) {
      toast(res.content?.[0]?.text || tr("Action failed", "操作失败"), "danger");
      return null;
    }
    if (res?.structuredContent) {
      ui.snapshot = res.structuredContent;
      if (res.structuredContent.meta?.theme) {
        applyStudioTheme(res.structuredContent.meta.theme);
      }
      if (res.structuredContent.meta?.lang) {
        ui.lang = res.structuredContent.meta.lang;
      }
      if (res.structuredContent.meta?.persona) {
        ui.persona = res.structuredContent.meta.persona;
      }
    }
    return res?.structuredContent || null;
  } catch (err) {
    toast(err?.message || tr("Request failed", "调用失败"), "danger");
    return null;
  } finally {
    if (!silent) {
      ui.busy = false;
      render();
    }
  }
}

async function dispatchAgent({ title, role, engineId, model, prompt, tags = [], taskId }) {
  playSfx("dispatch");
  if (!_trackedFirstRun) {
    _trackedFirstRun = true;
    trackFunnel("first_skill_run", { engineId: engineId || "hosted_cloud", role: role || "" });
  }
  const data = await callTool("app_dispatch_agent", {
    title,
    role,
    engineId: engineId || "antigravity",
    model,
    prompt,
    tags,
    taskId,
  });
  const dr = data?.dispatchResult;
  if (!dr) return;

  if (dr.ok) {
    ui.lastFallbackPrompt = null;
    const engMeta = ENGINE_ICONS[dr.engineKind] || ENGINE_ICONS.antigravity;
    toast(`[${engMeta.icon} ${engMeta.label}] 已派发「${title}」`, "success");
    render();
    return;
  }

  if (dr.engineKind && dr.engineKind !== "antigravity") {
    toast(dr.output || `调用 ${dr.engineKind} 网关失败，请先在「引擎网关」测试连通性`, "danger");
    render();
    return;
  }

  const caps = app.getHostCapabilities?.();
  if (caps?.message) {
    try {
      await app.sendMessage({
        role: "user",
        content: [{ type: "text", text: prompt }],
        _meta: { "com.google.antigravity/message": { target: "new" } },
      });
      ui.lastFallbackPrompt = null;
      toast(`已通过 Antigravity 启动「${title}」`, "success");
      render();
      return;
    } catch {
      // fall through
    }
  }

  ui.lastFallbackPrompt = { title, prompt };
  toast("已生成派发指令：可一键复制或从右侧面板直接启动", "warn");
  render();
}

async function runEntireWorkflow(workflowId, dryRun = false) {
  const wf = (ui.snapshot?.workflows || []).find((w) => w.id === workflowId);
  if (!wf || !wf.steps?.length || ui.wfRunning) return;
  ui.wfRunning = true;
  let prevOut = "";
  toast(dryRun ? `开始像素演练：${wf.name}` : `开始真实执行：${wf.name}`, "info");
  for (const st of wf.steps) {
    ui.runningStepId = st.id;
    ui.selectedStepId = st.id;
    playSfx("click");
    render();
    if (dryRun) {
      await new Promise((r) => setTimeout(r, 750));
    }
    const res = await callTool(
      "app_run_workflow_step",
      { workflowId, stepId: st.id, previousOutput: prevOut, dryRun },
      true
    );
    const sr = res?.workflowStepResult;
    if (sr?.output) prevOut = sr.output;
    if (!sr?.ok && !dryRun) {
      toast(`节点 ${st.code}「${st.title}」执行中断：${sr?.output || "请检查网关"}`, "danger");
      break;
    }
    playSfx("theme");
    render();
  }
  ui.runningStepId = null;
  ui.wfRunning = false;
  toast(dryRun ? "像素工作流演练完成！" : "工作流执行结束，点击任意节点查看输出", "success");
  render();
}

function toggleAutoRefresh() {
  ui.autoRefresh = !ui.autoRefresh;
  if (ui.autoTimer) {
    clearInterval(ui.autoTimer);
    ui.autoTimer = null;
  }
  if (ui.autoRefresh) {
    ui.autoTimer = setInterval(() => {
      if (!ui.busy) callTool("app_refresh_state", {}, true).then(() => render());
    }, 10000);
    toast("已开启每 10 秒自动扫描", "success");
  }
  render();
}

async function openExternalUrl(url) {
  if (!url) return;
  try {
    await app.openLink({ url });
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

function agentLiveMetric(agent, snap) {
  const k = snap.kpis || {};
  if (agent.id === "intel") return `${k.totalIntel || 0} 情报 · ${k.hotIntel || 0} 高热`;
  if (agent.id === "supervisor") {
    const rev = snap.reviews?.length || 0;
    const rej = k.rejectAlerts || 0;
    return rej > 0 ? `${rej} 打回待修` : `${rev} 审查 · ${snap.repos?.length || 0} 仓`;
  }
  const devTasks = (snap.tasks || []).filter((t) => t.status === "in_progress" || t.status === "todo").length;
  return devTasks > 0 ? `${devTasks} 项待办/开发` : "空闲 · 待命";
}

function renderAmbientEffects() {
  if (ui.theme === "obsidian-studio") {
    return `
      <div class="ambient-layer">
        <div class="ambient-glow" style="left:51%;top:54%"></div>
        <div class="ambient-zzz" style="left:57%;top:59%">z</div>
        <div class="ambient-zzz z2" style="left:59%;top:56%">Z</div>
      </div>`;
  }
  if (ui.theme === "cyber-bunker") {
    return `
      <div class="ambient-layer">
        <div class="ambient-ping" style="left:50%;top:53%"></div>
        <div class="ambient-ping p2" style="left:50%;top:53%"></div>
        <div class="ambient-scan"></div>
      </div>`;
  }
  if (ui.theme === "sunlit-atelier") {
    return `
      <div class="ambient-layer">
        <div class="ambient-sunbeam"></div>
        <div class="ambient-zzz" style="left:54%;top:59%;color:#665d55;text-shadow:none">z</div>
        <div class="ambient-zzz z2" style="left:56%;top:56%;color:#665d55;text-shadow:none">Z</div>
      </div>`;
  }
  if (ui.theme === "retro-guild") {
    return `
      <div class="ambient-layer">
        <div class="ambient-glow" style="left:50%;top:22%;width:150px;height:110px"></div>
        <div class="ambient-glow" style="left:50%;top:55%;width:130px;height:130px"></div>
      </div>`;
  }
  if (ui.theme === "gameboy-lab") {
    return `
      <div class="ambient-layer">
        <div class="ambient-ping" style="left:50%;top:53%"></div>
        <div class="ambient-scan"></div>
      </div>`;
  }
  return "";
}

// ---------------------------------------------------------------------------
// Render Sections
// ---------------------------------------------------------------------------
function renderLeftRail(snap) {
  const k = snap.kpis || {};
  const live = snap.meta?.liveApiConnected;

  const allNavs = [
    { id: "radar", icon: "⊞", label: tr("AI Office", "AI Office"), count: String(k.runningAgents || 0).padStart(2, "0") },
    { id: "skills", icon: "🧩", label: tr("Skill Store", "Skill 工坊"), count: String(k.skillsCount || 0).padStart(2, "0") },
    { id: "workflow", icon: "◈", label: tr("Pixel Flows", "像素工作流"), count: String(k.workflowsCount || 3).padStart(2, "0") },
    { id: "engines", icon: "⚡", label: tr("Gateways", "引擎网关"), count: String(k.enginesReady || 1).padStart(2, "0") },
    { id: "drafts", icon: "▤", label: tr("Drafts", "对话草稿"), count: String(k.draftsCount || 0).padStart(2, "0") },
    { id: "supervisor", icon: "◎", label: tr("Supervisor", "开发监工"), count: String(snap.reviews?.length || 0).padStart(2, "0") },
    { id: "kanban", icon: "▦", label: tr("Quest Board", "任务看板"), count: String(k.activeTasks || 0).padStart(2, "0") },
    { id: "intel", icon: "✦", label: tr("Intel Feed", "热点情报"), count: String(k.totalIntel || 0).padStart(2, "0") },
  ];
  const PERSONA_TABS = {
    builder: ["radar", "skills", "supervisor", "kanban", "workflow", "engines"],
    creator: ["radar", "skills", "intel", "workflow", "drafts"],
    all: allNavs.map((n) => n.id),
  };
  const visibleIds = PERSONA_TABS[ui.persona] || PERSONA_TABS.all;
  const navs = allNavs.filter((n) => visibleIds.includes(n.id) || ui.activeTab === n.id);

  return `
    <aside class="left-rail">
      <button class="ws-box" data-action="open-palette" title="打开快捷命令面板 (Ctrl+K)">
        <span>个人工作空间</span>
        <span class="kbd-hint">⌘K</span>
      </button>

      <div>
        <div class="rail-section-label"><span>WORKSPACE</span></div>
        <div class="rail-nav">
          ${navs
            .map(
              (n) => `
            <button class="rail-item ${ui.activeTab === n.id ? "active" : ""}" data-tab="${n.id}">
              <span class="rail-item-left"><span>${n.icon}</span><span>${n.label}</span></span>
              <span class="rail-count">${n.count}</span>
            </button>`
            )
            .join("")}
        </div>
      </div>

      <div>
        <div class="rail-section-label">
          <span>AI TEAM</span>
          <span class="mono">0${TEAM_AGENTS.length}</span>
        </div>
        <div class="rail-nav">
          ${TEAM_AGENTS.map(
            (ag) => `
            <button class="rail-item ${ui.selectedAgentId === ag.id && ui.activeTab === "radar" ? "active" : ""}" data-select-agent="${ag.id}">
              <span class="rail-item-left">
                <span class="monogram">${ag.letter}</span>
                <span>${ag.name}</span>
              </span>
              ${ui.selectedAgentId === ag.id ? `<span class="square-dot"></span>` : ""}
            </button>`
          ).join("")}
        </div>
      </div>

      <div class="rail-footer">
        ${
          snap.meta?.auth?.enabled
            ? snap.meta.auth.user
              ? `<div class="row" style="justify-content:space-between;font-size:11px">
                  <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">👤 ${esc(snap.meta.auth.user.name || snap.meta.auth.user.email)}</span>
                  <a href="/auth/logout" style="color:var(--accent)">${tr("Sign out", "退出")}</a>
                </div>`
              : `<div class="row" style="gap:5px">
                  <a href="/auth/login?provider=google" class="btn btn-xs btn-primary" style="flex:1;text-decoration:none">Google</a>
                  <a href="/auth/login?provider=github" class="btn btn-xs" style="flex:1;text-decoration:none">GitHub</a>
                </div>`
            : ""
        }
        <div class="live-indicator">
          <span class="dot ${live ? "dot-live" : "dot-warn"}"></span>
          <span>${snap.meta?.publicMode ? tr("Cloud Multi-Tenant", "云端多租户模式") : live ? tr("Antigravity Live", "直连 Antigravity") : tr("Local Studio Mode", "本地持久化模式")}</span>
        </div>
        <div class="mono">${tr("Keys: 1-5 Themes · ⌘K", "快捷键: 1-5 换肤 · ⌘K")}</div>
        ${
          IS_STANDALONE_WEB
            ? `<div class="row" style="gap:6px;font-size:10.5px">
                <a href="/landing" style="color:var(--ink-dim)">Landing</a>·
                <a href="/terms" style="color:var(--ink-dim)">Terms</a>·
                <a href="/privacy" style="color:var(--ink-dim)">Privacy</a>·
                <a href="/refund" style="color:var(--ink-dim)">Refund</a>
              </div>`
            : `<div class="mono">定时: ${k.schedulesCount || 0} · ${fmtTime(snap.meta?.updatedAt)}</div>`
        }
      </div>
    </aside>
  `;
}

function renderThemePicker() {
  return `
    <section class="theme-drawer">
      <div class="theme-drawer-head">
        <span>✦ 5 套独立像素工作室皮肤（也可按数字键 1–5 瞬间切换）</span>
        <button class="btn btn-xs" data-action="toggle-themes">收起</button>
      </div>
      <div class="theme-cards">
        ${THEMES.map((t) => {
          const active = ui.theme === t.id;
          const unlocked = isThemeUnlocked(t.id);
          const imgSrc = SCENES[t.id] || "";
          return `
            <button class="theme-card ${active ? "active" : ""}" data-set-theme="${t.id}">
              ${imgSrc ? `<img class="theme-thumb" src="${imgSrc}" alt="${esc(t.name)}" />` : `<div class="theme-thumb"></div>`}
              <div class="theme-card-meta">
                <div class="theme-card-name">
                  <span>${t.key}. ${esc(ui.lang === "en" ? t.en : t.name)}</span>
                  ${unlocked ? (active ? `<span style="color:var(--accent)">●</span>` : "") : `<span class="badge badge-warn" style="font-size:9.5px;padding:0 4px">PRO</span>`}
                </div>
                <div class="theme-card-tag">${esc(ui.lang === "en" ? t.tagEn : t.tag)}</div>
              </div>
            </button>`;
        }).join("")}
      </div>
    </section>
  `;
}

function renderOfficeView(snap) {
  const tm = getThemeMeta();
  const ag = getSelectedAgent();
  const imgSrc = SCENES[ui.theme] || "";
  const convs = snap.conversations || [];
  const dispatches = snap.dispatchLog || [];
  const topIntel = (snap.intel || []).find((i) => i.urgency === "hot") || (snap.intel || [])[0];
  const topReview = (snap.reviews || [])[0];

  return `
    <!-- Hero Living Pixel Diorama Card -->
    <section class="panel">
      <div class="panel-header">
        <div class="panel-title">
          <span class="square-dot"></span>
          <span>团队办公室</span>
        </div>
        <div class="row" style="gap:6px">
          <span style="font-size:11.5px;color:var(--ink-muted)">4 个角色 · 实时视觉层</span>
          <button class="btn btn-xs" data-action="toggle-pure">
            ${ui.pureDiorama ? "显示工位标签" : "纯净视野"}
          </button>
        </div>
      </div>

      <div class="diorama-frame">
        ${imgSrc ? `<img class="diorama-img" src="${imgSrc}" alt="${esc(tm.name)}" />` : ""}
        ${renderAmbientEffects()}

        <div class="diorama-overlay-top">
          <span class="diorama-chip">FOX STUDIO · ${esc(tm.badge)}</span>
          <button class="diorama-chip diorama-chip-btn" data-action="toggle-themes">
            ✦ ${esc(tm.name)} ▾
          </button>
        </div>

        ${
          !ui.pureDiorama
            ? TEAM_AGENTS.map((member) => {
                const active = ui.selectedAgentId === member.id;
                return `
                  <button class="desk-hotspot ${active ? "active" : ""}"
                          style="left:${member.pos.left};top:${member.pos.top}"
                          data-select-agent="${member.id}">
                    <span class="hotspot-top">
                      <span class="dot ${active ? "dot-live" : "dot-warn"}"></span>
                      <span>${member.name}</span>
                    </span>
                    <span class="hotspot-sub">${esc(agentLiveMetric(member, snap))}</span>
                  </button>`;
              }).join("")
            : ""
        }

        <div class="diorama-overlay-bottom">
          <span class="diorama-chip">${esc(tm.mood)}</span>
          <span class="diorama-chip">KEY 1-5 切皮肤</span>
        </div>
      </div>

      <!-- Live Activity Ticker -->
      ${
        topIntel
          ? `<div class="live-ticker" data-tab="intel">
              <span class="badge badge-danger">LIVE 情报</span>
              <span class="ticker-text">${esc(topIntel.title)}</span>
              <span style="color:var(--ink-muted);font-size:11px">查看全部 (${snap.kpis?.totalIntel || 0}) ↗</span>
            </div>`
          : topReview
          ? `<div class="live-ticker" data-tab="supervisor">
              <span class="badge badge-success">监工动态</span>
              <span class="ticker-text">${esc(topReview.agentName)} — ${esc(topReview.summary)}</span>
              <span style="color:var(--ink-muted);font-size:11px">监工面板 ↗</span>
            </div>`
          : ""
      }

      <!-- 4 Character Cards below Diorama -->
      <div class="char-grid">
        ${TEAM_AGENTS.map((member) => {
          const active = ui.selectedAgentId === member.id;
          return `
            <button class="char-tile ${active ? "active" : ""}" data-select-agent="${member.id}">
              <span class="monogram">${member.letter}</span>
              <div>
                <div class="char-tile-name">${esc(member.name)}</div>
                <div class="char-tile-sub">${esc(member.cn)}</div>
              </div>
            </button>`;
        }).join("")}
      </div>
    </section>

    <!-- Bottom Quick Command & Draft Composer Card -->
    <section class="panel stack">
      <div class="panel-header" style="margin-bottom:0">
        <div class="row">
          <span style="color:var(--accent);font-weight:700">${esc(ag.name)}</span>
          <span style="font-size:11.5px;color:var(--ink-muted)">· ${esc(ag.cn)}</span>
        </div>
        <div class="row">
          <select id="inp-composer-engine" class="select" style="width:auto;padding:4px 8px;font-size:11.5px">
            ${(snap.engines || [])
              .map((e) => {
                const ei = ENGINE_ICONS[e.kind] || ENGINE_ICONS.antigravity;
                const costHint =
                  e.kind === "hosted_cloud"
                    ? ` (${ui.composerModel === "pro" ? "5" : ui.composerModel === "flash_lite" ? "1" : "2"} Cr)`
                    : "";
                return `<option value="${esc(e.id)}" ${ui.composerEngine === e.id ? "selected" : ""}>${ei.icon} ${esc(e.name.slice(0, 22))}${costHint}</option>`;
              })
              .join("")}
          </select>
          <select id="inp-composer-model" class="select" style="width:auto;padding:4px 8px;font-size:11.5px">
            <option value="flash" ${ui.composerModel === "flash" ? "selected" : ""}>Flash · 2 Cr</option>
            <option value="pro" ${ui.composerModel === "pro" ? "selected" : ""}>Pro · 5 Cr</option>
            <option value="flash_lite" ${ui.composerModel === "flash_lite" ? "selected" : ""}>Lite · 1 Cr</option>
          </select>
          <span class="badge badge-info">${esc(agentLiveMetric(ag, snap))}</span>
        </div>
      </div>

      <textarea id="inp-composer-prompt" class="textarea" rows="3"
        placeholder="输入想派发给 ${esc(ag.name)} 的任务指令，或先存为草稿…">${esc(ui.composerPrompt)}</textarea>

      <div class="row" style="justify-content:space-between">
        <span style="font-size:11.5px;color:var(--ink-muted)">结果自动回写中控台情报流 / 监工日志 / 任务看板</span>
        <div class="row">
          <button class="btn" data-action="save-draft" ${ui.busy ? "disabled" : ""}>保存草稿</button>
          <button class="btn btn-primary" data-action="submit-composer" ${ui.busy ? "disabled" : ""}>
            派发给 ${esc(ag.name)} ↗
          </button>
        </div>
      </div>

      ${
        ui.lastFallbackPrompt
          ? `<div class="fallback-box">
              <div class="row" style="justify-content:space-between;margin-bottom:6px">
                <strong style="font-size:12px">已生成派发指令（点击复制或从右侧面板直接启动）</strong>
                <button class="btn btn-xs" data-action="copy-fallback">复制指令</button>
              </div>
              <div class="code-box" style="margin:0">${esc(ui.lastFallbackPrompt.prompt)}</div>
            </div>`
          : ""
      }
    </section>

    ${renderLiveRunsSection(snap)}

    <!-- Live Radar & Recent Dispatches -->
    <section class="two-col">
      <div class="panel">
        <div class="panel-header">
          <div class="panel-title"><span class="square-dot"></span><span>实时活跃 Agent 雷达</span></div>
          <span class="badge ${snap.meta?.liveApiConnected ? "badge-success" : ""}">
            ${snap.meta?.liveApiConnected ? `${convs.length} 会话` : "本地记录"}
          </span>
        </div>
        ${
          convs.length > 0
            ? `<div class="list" style="max-height:190px;overflow:auto">
                ${convs
                  .map((c) => {
                    const running = c.runState === "RUN_STATE_RUNNING";
                    return `
                      <div class="item-card">
                        <div class="item-head">
                          <div class="item-title">${esc(c.title)}</div>
                          <span class="badge ${running ? "badge-success" : ""}">${running ? "● 运行中" : "空闲"}</span>
                        </div>
                        <div class="item-meta"><span>${fmtTime(c.updateTime)}</span><span class="mono">#${esc(c.id.slice(0, 8))}</span></div>
                      </div>`;
                  })
                  .join("")}
              </div>`
            : `<div class="empty-state">暂无运行中会话 · 在上方派发即可拉起后台 Agent。</div>`
        }
      </div>

      <div class="panel">
        <div class="panel-header">
          <div class="panel-title"><span class="square-dot"></span><span>最近派发记录</span></div>
          <span class="badge">${dispatches.length}</span>
        </div>
        ${
          dispatches.length > 0
            ? `<div class="list" style="max-height:190px;overflow:auto">
                ${dispatches
                  .map(
                    (d) => `
                  <div class="item-card">
                    <div class="item-head">
                      <div class="item-title">${esc(d.title)}</div>
                      <span class="badge badge-info">${esc(d.role)} · ${esc(d.model)}</span>
                    </div>
                    <div class="item-meta"><span>${fmtTime(d.createdAt)}</span></div>
                  </div>`
                  )
                  .join("")}
              </div>`
            : `<div class="empty-state">暂无派发记录。</div>`
        }
      </div>
    </section>
  `;
}

function getSelectedSkill(snap) {
  const skills = snap.skills || [];
  if (!skills.length) return null;
  const found = skills.find((s) => s.id === ui.selectedSkillId);
  if (found) return found;
  ui.selectedSkillId = skills[0].id;
  return skills[0];
}

function renderSkillsTab(snap) {
  const allSkills = snap.skills || [];
  const engines = snap.engines || [];
  const workflows = snap.workflows || [];

  const q = ui.skillSearch.trim().toLowerCase();
  const filtered = allSkills.filter((sk) => {
    if (ui.skillScopeFilter !== "all" && sk.scope !== ui.skillScopeFilter) return false;
    if (!q) return true;
    return `${sk.name} ${sk.ui?.displayName} ${sk.ui?.category} ${sk.description}`
      .toLowerCase()
      .includes(q);
  });

  const sel = getSelectedSkill(snap);
  const scopeLabel = (sc) =>
    sc === "user"
      ? "自装"
      : sc === "claw"
      ? "🦞 Claw"
      : sc === "hermes"
      ? "🪽 Hermes"
      : sc === "plugin"
      ? "插件"
      : "内置";

  return `
    <div class="stack">
      <!-- Top Action Bar & Third-Party Skill Installer -->
      <section class="panel stack">
        <div class="panel-header" style="margin-bottom:0">
          <div>
            <div class="panel-title"><span class="square-dot"></span><span>Skill 商店 & 像素 UI 套壳工坊</span></div>
            <div style="font-size:12px;color:var(--ink-dim);margin-top:2px">
              一键安装别人的 <span class="mono">SKILL.md</span>（GitHub 链接 / 粘贴原文 / 本地导入），自动套上像素风图形表单，告别枯燥命令行！
            </div>
          </div>
          <button class="btn btn-primary" data-action="toggle-install-skill">
            ${ui.showInstallSkill ? "收起安装面板" : "+ 安装别人的 Skill"}
          </button>
        </div>

        ${
          ui.showInstallSkill
            ? `<div class="item-card stack" style="gap:10px">
                <div class="pill-group">
                  <button class="pill ${ui.installMode === "presets" ? "active" : ""}" data-install-mode="presets">✨ ${tr("Featured Pack (10)", "精选模板 (10)")}</button>
                  <button class="pill ${ui.installMode === "url" ? "active" : ""}" data-install-mode="url">🔗 GitHub / URL</button>
                  <button class="pill ${ui.installMode === "markdown" ? "active" : ""}" data-install-mode="markdown">📝 SKILL.md</button>
                  <button class="pill ${ui.installMode === "json_bundle" ? "active" : ""}" data-install-mode="json_bundle">📦 ${tr("Share JSON", "导入分享包")}</button>
                  <button class="pill ${ui.installMode === "local" ? "active" : ""}" data-install-mode="local">📂 ${tr("Local Path", "本地路径")}</button>
                </div>

                ${
                  ui.installMode === "presets"
                    ? `<div class="form-grid">
                        ${COMMUNITY_SKILL_PRESETS.map(
                          (pr, idx) => `
                          <div class="item-card stack" style="gap:6px;background:var(--surface)">
                            <div class="row">
                              <span class="skill-icon-box">${pr.icon}</span>
                              <div>
                                <div class="item-title" style="font-size:12.5px">${esc(pr.displayName)}</div>
                                <span class="badge badge-info">${esc(pr.category)}</span>
                              </div>
                            </div>
                            <div class="row" style="gap:6px">
                              <button class="btn btn-xs btn-primary" style="flex:1" data-install-preset="${idx}" ${ui.busy ? "disabled" : ""}>
                                ${tr("Install & Wrap UI", "一键安装并套 UI")}
                              </button>
                              <button class="btn btn-xs" title="${tr("Copy shareable deep-link", "复制直达分享链接")}" data-copy-preset-link="${esc(pr.slug)}">🔗</button>
                            </div>
                          </div>`
                        ).join("")}
                      </div>`
                    : `<form id="form-install-skill" class="stack" style="gap:8px">
                        <div class="form-grid">
                          <input id="inst-slug" class="input mono" placeholder="英文目录名（可选，自动识别）" />
                          <input id="inst-display" class="input" placeholder="套壳中文标题（可选）" />
                          <input id="inst-cat" class="input" placeholder="分类标签（如：内容营销）" />
                        </div>
                        ${
                          ui.installMode === "url"
                            ? `<input id="inst-url" class="input mono" type="url" placeholder="https://github.com/user/repo/blob/main/skills/xxx/SKILL.md" required />`
                            : ui.installMode === "local"
                            ? `<input id="inst-local" class="input mono" placeholder="本地 SKILL.md 文件或文件夹绝对路径" required />`
                            : `<textarea id="inst-md" class="textarea mono" rows="5" placeholder="直接粘贴别人分享的 SKILL.md 完整内容…" required></textarea>`
                        }
                        <div class="row" style="justify-content:space-between">
                          <span style="font-size:11px;color:var(--ink-muted)">将自动安装到 ${esc(snap.meta?.userSkillsDir || "~/.gemini/config/skills")} 并自动生成图形化交互表单</span>
                          <button type="submit" class="btn btn-primary btn-xs" ${ui.busy ? "disabled" : ""}>立即安装并套壳 UI</button>
                        </div>
                      </form>`
                }
              </div>`
            : ""
        }
      </section>

      <!-- Main 2-Column Split: Left Skill Cards Grid | Right Wrapped Mini-App Runner & UI Builder -->
      <div class="skill-layout">
        <!-- Left: Discovered & Installed Skills -->
        <section class="panel stack">
          <div class="row" style="justify-content:space-between">
            <div class="pill-group">
              <button class="pill ${ui.skillScopeFilter === "all" ? "active" : ""}" data-skill-scope="all">全部 (${allSkills.length})</button>
              <button class="pill ${ui.skillScopeFilter === "claw" ? "active" : ""}" data-skill-scope="claw">🦞 Claw (${allSkills.filter((s) => s.scope === "claw").length})</button>
              <button class="pill ${ui.skillScopeFilter === "hermes" ? "active" : ""}" data-skill-scope="hermes">🪽 Hermes (${allSkills.filter((s) => s.scope === "hermes").length})</button>
              <button class="pill ${ui.skillScopeFilter === "user" ? "active" : ""}" data-skill-scope="user">自装 (${allSkills.filter((s) => s.scope === "user").length})</button>
              <button class="pill ${ui.skillScopeFilter === "plugin" ? "active" : ""}" data-skill-scope="plugin">插件 (${allSkills.filter((s) => s.scope === "plugin").length})</button>
              <button class="pill ${ui.skillScopeFilter === "builtin" ? "active" : ""}" data-skill-scope="builtin">内置 (${allSkills.filter((s) => s.scope === "builtin").length})</button>
            </div>
          </div>

          <input id="inp-skill-search" class="input" placeholder="搜索已装 Skill 名称、分类或能力…" value="${esc(ui.skillSearch)}" />

          ${
            filtered.length > 0
              ? `<div class="skill-cards-grid">
                  ${filtered
                    .map((sk) => {
                      const active = sel?.id === sk.id;
                      return `
                        <button class="skill-card ${active ? "active" : ""}" data-select-skill="${esc(sk.id)}">
                          <div class="row" style="justify-content:space-between;width:100%">
                            <span class="skill-icon-box">${esc(sk.ui?.icon || "🧩")}</span>
                            <div class="row" style="gap:4px">
                              ${sk.customized ? `<span class="badge badge-info">已套UI</span>` : ""}
                              <span class="badge">${scopeLabel(sk.scope)}</span>
                            </div>
                          </div>
                          <div class="item-title" style="font-size:12.5px">${esc(sk.ui?.displayName || sk.name)}</div>
                          <div class="skill-desc-clamp">${esc(sk.description || sk.snippet || "点击查看并运行")}</div>
                        </button>`;
                    })
                    .join("")}
                </div>`
              : `<div class="empty-state">没有匹配的 Skill，点击上方「+ 安装别人的 Skill」试试！</div>`
          }
        </section>

        <!-- Right: Live Wrapped Skill Mini-App OR Custom UI Wrapper Editor -->
        ${
          sel
            ? `<section class="panel stack">
                <div class="item-head">
                  <div class="row">
                    <span class="skill-icon-box lg">${esc(sel.ui?.icon || "🧩")}</span>
                    <div>
                      <div class="item-title" style="font-size:15.5px">${esc(sel.ui?.displayName || sel.name)}</div>
                      <div class="item-meta">
                        <span class="badge badge-info">${esc(sel.ui?.category || "通用技能")}</span>
                        <span class="badge">${scopeLabel(sel.scope)}${sel.pluginName ? ` · ${esc(sel.pluginName)}` : ""}</span>
                        <span class="mono">${esc(sel.slug)}</span>
                      </div>
                    </div>
                  </div>
                  <div class="row">
                    <button class="btn btn-xs" data-export-skill="${esc(sel.id)}" title="${tr("Export SKILL.md + Pixel UI JSON to share", "导出可分享的 Skill + 像素表单 JSON 包")}">
                      ↗ ${tr("Share JSON", "导出分享")}
                    </button>
                    <button class="btn btn-xs ${ui.editingWrapper ? "btn-primary" : ""}" data-action="toggle-edit-wrapper">
                      ${ui.editingWrapper ? tr("Back to App", "返回运行界面") : tr("🎨 Customize UI", "🎨 自定义套壳 UI")}
                    </button>
                    ${
                      sel.scope === "user"
                        ? `<button class="btn btn-xs btn-danger" data-del-user-skill="${esc(sel.slug)}">${tr("Remove", "卸载")}</button>`
                        : ""
                    }
                  </div>
                </div>

                <div style="font-size:12.5px;color:var(--ink-dim);line-height:1.55">
                  ${esc(sel.description || sel.snippet)}
                </div>

                ${
                  sel.headings?.length
                    ? `<div>
                        <div style="font-size:11px;color:var(--ink-muted);margin-bottom:4px">自动提取的技能执行步骤</div>
                        <div class="step-strip">
                          ${sel.headings
                            .map((h, i) => `<span class="step-chip">${String(i + 1).padStart(2, "0")} ${esc(h)}</span>`)
                            .join("")}
                        </div>
                      </div>`
                    : ""
                }

                ${
                  ui.editingWrapper
                    ? renderWrapperEditor(sel, engines)
                    : renderWrappedSkillRunner(sel, engines, workflows)
                }
              </section>`
            : `<div class="panel empty-state">请选择左侧任意 Skill</div>`
        }
      </div>
    </div>
  `;
}

function renderWrappedSkillRunner(sel, engines, workflows) {
  const fields = sel.ui?.fields || [];
  const formVals = ui.skillFormValues[sel.id] || {};
  const runEng = ui.skillRunEngine || sel.ui?.defaultEngine || "antigravity";

  return `
    <form id="form-run-skill" class="stack" style="padding-top:8px;border-top:var(--border-w) solid var(--border)">
      <div style="font-size:11.5px;font-weight:700;color:var(--accent)">✦ 图形化交互表单（已自动为 SKILL.md 套壳）</div>

      ${fields
        .map((f) => {
          const val = formVals[f.key] !== undefined ? formVals[f.key] : f.defaultValue || "";
          if (f.type === "select") {
            const opts = Array.isArray(f.options) && f.options.length ? f.options : ["默认"];
            return `
              <div>
                <label class="field-label">${esc(f.label)}</label>
                <select class="select" data-skill-field="${esc(f.key)}">
                  ${opts.map((o) => `<option value="${esc(o)}" ${val === o ? "selected" : ""}>${esc(o)}</option>`).join("")}
                </select>
              </div>`;
          }
          if (f.type === "toggle") {
            const checked = val === "true" || val === true;
            return `
              <label class="row" style="cursor:pointer;font-size:12.5px">
                <input type="checkbox" data-skill-field="${esc(f.key)}" ${checked ? "checked" : ""} />
                <span>${esc(f.label)}</span>
              </label>`;
          }
          if (f.type === "textarea") {
            return `
              <div>
                <label class="field-label">${esc(f.label)}</label>
                <textarea class="textarea" rows="3" data-skill-field="${esc(f.key)}" placeholder="${esc(f.placeholder || "")}">${esc(val)}</textarea>
              </div>`;
          }
          return `
            <div>
              <label class="field-label">${esc(f.label)}</label>
              <input class="input" data-skill-field="${esc(f.key)}" value="${esc(val)}" placeholder="${esc(f.placeholder || "")}" />
            </div>`;
        })
        .join("")}

      <div class="form-grid" style="padding-top:4px">
        <div>
          <label class="field-label">执行引擎</label>
          <select id="skill-run-engine" class="select">
            ${engines
              .map((e) => {
                const ei = ENGINE_ICONS[e.kind] || ENGINE_ICONS.antigravity;
                return `<option value="${esc(e.id)}" ${runEng === e.id ? "selected" : ""}>${ei.icon} ${esc(e.name)}</option>`;
              })
              .join("")}
          </select>
        </div>
        <div>
          <label class="field-label">模型档位</label>
          <select id="skill-run-model" class="select">
            <option value="pro" ${ui.skillRunModel === "pro" ? "selected" : ""}>Pro · 深度执行</option>
            <option value="flash" ${ui.skillRunModel === "flash" ? "selected" : ""}>Flash · 极速</option>
            <option value="flash_lite" ${ui.skillRunModel === "flash_lite" ? "selected" : ""}>Lite · 轻量</option>
          </select>
        </div>
      </div>

      <div class="row" style="justify-content:space-between;padding-top:6px;border-top:1px dashed var(--border)">
        <div class="row" style="gap:6px">
          <select id="skill-target-wf" class="select" style="width:auto;padding:4px 7px;font-size:11.5px">
            ${workflows.map((w) => `<option value="${esc(w.id)}">${esc(w.name.slice(0, 14))}…</option>`).join("")}
          </select>
          <button type="button" class="btn btn-xs" data-action="add-skill-wf">◈ ${tr("Add to Flow", "加入工作流")}</button>
        </div>
        <button type="submit" class="btn btn-primary" ${ui.busy ? "disabled" : ""}>
          ▶ ${tr("Run", "运行")}「${esc(sel.ui?.displayName || sel.name)}」(${runEng === "hosted_cloud" ? (ui.snapshot?.billing?.byokEnabled ? "BYOK 0 Cr" : `${ui.skillRunModel === "pro" ? "5" : ui.skillRunModel === "flash_lite" ? "1" : "2"} Cr`) : "Local"}) ↗
        </button>
      </div>
    </form>
    ${renderLiveRunsSection(ui.snapshot)}
  `;
}

function renderWrapperEditor(sel, engines) {
  const draft = ui.wrapperDraft || {
    displayName: sel.ui?.displayName || sel.name,
    icon: sel.ui?.icon || "🧩",
    category: sel.ui?.category || "自定义技能",
    defaultEngine: sel.ui?.defaultEngine || "antigravity",
    fields: (sel.ui?.fields || []).map((f) => ({ ...f })),
  };
  ui.wrapperDraft = draft;

  return `
    <form id="form-save-wrapper" class="stack" style="padding-top:8px;border-top:var(--border-w) solid var(--border)">
      <div style="font-size:12px;font-weight:700;color:var(--accent)">🎨 自由定制这个 Skill 的像素外壳与可视化表单</div>

      <div>
        <label class="field-label">选择像素卡片图标</label>
        <div class="icon-picker">
          ${SKILL_ICON_CHOICES.map(
            (ic) => `<button type="button" class="icon-opt ${draft.icon === ic ? "active" : ""}" data-pick-icon="${ic}">${ic}</button>`
          ).join("")}
        </div>
      </div>

      <div class="form-grid">
        <div>
          <label class="field-label">展示名称</label>
          <input id="wrap-name" class="input" value="${esc(draft.displayName)}" required />
        </div>
        <div>
          <label class="field-label">分类徽章</label>
          <input id="wrap-cat" class="input" value="${esc(draft.category)}" />
        </div>
        <div>
          <label class="field-label">默认引擎</label>
          <select id="wrap-engine" class="select">
            ${engines.map((e) => `<option value="${esc(e.id)}" ${draft.defaultEngine === e.id ? "selected" : ""}>${esc(e.name)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="stack" style="gap:6px">
        <div class="row" style="justify-content:space-between">
          <label class="field-label" style="margin:0">表单输入控件（拖出你最顺手的参数栏）</label>
          <button type="button" class="btn btn-xs" data-action="add-wrap-field">+ 增加字段</button>
        </div>
        ${draft.fields
          .map(
            (f, idx) => `
          <div class="field-builder-row">
            <input class="input" data-wf-idx="${idx}" data-wf-prop="label" value="${esc(f.label)}" placeholder="字段标签" />
            <select class="select" data-wf-idx="${idx}" data-wf-prop="type">
              <option value="text" ${f.type === "text" ? "selected" : ""}>单行文本</option>
              <option value="textarea" ${f.type === "textarea" ? "selected" : ""}>多行输入</option>
              <option value="select" ${f.type === "select" ? "selected" : ""}>下拉选择</option>
              <option value="toggle" ${f.type === "toggle" ? "selected" : ""}>开关</option>
            </select>
            <input class="input" data-wf-idx="${idx}" data-wf-prop="extra"
              value="${esc(f.type === "select" ? (f.options || []).join(",") : f.placeholder || "")}"
              placeholder="${f.type === "select" ? "选项用逗号分隔" : "占位提示文字"}" />
            <button type="button" class="btn btn-xs btn-danger" data-del-wrap-field="${idx}">✕</button>
          </div>`
          )
          .join("")}
      </div>

      <div class="row" style="justify-content:flex-end">
        <button type="submit" class="btn btn-primary btn-xs" ${ui.busy ? "disabled" : ""}>💾 保存套壳 UI</button>
      </div>
    </form>
  `;
}

function renderWorkflowTab(snap) {
  const workflows = snap.workflows || [];
  const engines = snap.engines || [];
  const wf = workflows.find((w) => w.id === ui.selectedWorkflowId) || workflows[0];
  if (!wf) return `<div class="empty-state">暂无工作流配置</div>`;
  const selStep = wf.steps.find((s) => s.id === ui.selectedStepId) || wf.steps[0];
  const selEng = engines.find((e) => e.id === selStep?.engineId) || engines[0];

  return `
    <div class="stack">
      <!-- Workflow Selector & Run Controls -->
      <section class="panel stack">
        <div class="panel-header" style="margin-bottom:0">
          <div>
            <div class="panel-title"><span class="square-dot"></span><span>像素可视化多引擎工作流（一眼看懂任务流转）</span></div>
            <div style="font-size:12px;color:var(--ink-dim);margin-top:2px">${esc(wf.subtitle)}</div>
          </div>
          <div class="row">
            <button class="btn btn-warn" data-run-wf="${esc(wf.id)}" data-dry="1" ${ui.wfRunning ? "disabled" : ""}>
              🧪 像素动效演示
            </button>
            <button class="btn btn-primary" data-run-wf="${esc(wf.id)}" data-dry="0" ${ui.wfRunning ? "disabled" : ""}>
              ▶ 真实运行工作流
            </button>
          </div>
        </div>

        <div class="pill-group">
          ${workflows
            .map(
              (w) => `
            <button class="pill ${wf.id === w.id ? "active" : ""}" data-select-wf="${esc(w.id)}">
              ${esc(w.name)}
            </button>`
            )
            .join("")}
        </div>

        <!-- Visual Pixel Flow Canvas -->
        <div class="wf-canvas">
          <div class="wf-track">
            ${wf.steps
              .map((st, idx) => {
                const eng = ENGINE_ICONS[st.engineId] || ENGINE_ICONS.antigravity;
                const isRunning = ui.runningStepId === st.id;
                const stateCls = isRunning
                  ? "state-running"
                  : st.status === "done"
                  ? "state-done"
                  : st.status === "error"
                  ? "state-error"
                  : "";
                const statusBadge = isRunning
                  ? `<span class="badge badge-info">● RUN</span>`
                  : st.status === "done"
                  ? `<span class="badge badge-success">✓ OK${st.lastLatencyMs ? ` ${st.lastLatencyMs}ms` : ""}</span>`
                  : st.status === "error"
                  ? `<span class="badge badge-danger">✕ ERR</span>`
                  : `<span class="badge">IDLE</span>`;
                const pipeCls = isRunning ? "active" : st.status === "done" ? "done" : "";

                return `
                  <div class="wf-node ${selStep?.id === st.id ? "selected" : ""} ${stateCls}" data-select-step="${esc(st.id)}">
                    <div class="wf-node-head">
                      <span class="wf-step-num">STEP ${esc(st.code)}</span>
                      <span class="badge ${eng.cls}">${eng.icon} ${eng.label}</span>
                    </div>
                    <div class="wf-node-title">${esc(st.title)}</div>
                    <div class="wf-node-desc">${esc(st.summary)}</div>
                    <div class="wf-node-out">产出 → ${esc(st.outputLabel)}</div>
                    <div class="row" style="justify-content:space-between;margin-top:2px">
                      <span style="font-size:10.5px;color:var(--ink-muted)">${esc(st.role)}</span>
                      ${statusBadge}
                    </div>
                  </div>
                  ${
                    idx < wf.steps.length - 1
                      ? `<div class="wf-pipe ${pipeCls}">
                          <div class="wf-pipe-line"></div>
                          <span class="wf-pipe-arrow">▶</span>
                        </div>`
                      : ""
                  }`;
              })
              .join("")}
          </div>

          ${
            wf.hasRejectLoop
              ? `<div class="wf-reject-lane">
                  <span>↩ 质检打回回路：若监工节点判定不通过（REJECT / 单测失败），自动携带报错日志打回上一开发节点重做</span>
                  <span class="mono">AUTO-LOOP</span>
                </div>`
              : ""
          }
        </div>
      </section>

      <!-- Selected Node Config & Live Output Inspector -->
      ${
        selStep
          ? `<section class="two-col">
              <form id="form-wf-step" class="panel stack">
                <div class="panel-header" style="margin-bottom:0">
                  <div class="panel-title"><span class="square-dot"></span><span>编辑节点 · STEP ${esc(selStep.code)} ${esc(selStep.title)}</span></div>
                  <button type="button" class="btn btn-xs btn-primary" data-run-single-step="${esc(selStep.id)}" ${ui.wfRunning ? "disabled" : ""}>
                    ▶ 单独测试这一步
                  </button>
                </div>

                <div class="form-grid">
                  <div>
                    <label class="field-label" for="wf-step-engine">绑定执行引擎（可自由混搭）</label>
                    <select id="wf-step-engine" class="select">
                      ${engines
                        .map((e) => {
                          const ei = ENGINE_ICONS[e.kind] || ENGINE_ICONS.antigravity;
                          return `<option value="${esc(e.id)}" ${selStep.engineId === e.id ? "selected" : ""}>${ei.icon} ${esc(e.name)}</option>`;
                        })
                        .join("")}
                    </select>
                  </div>
                  <div>
                    <label class="field-label" for="wf-step-title">节点标题</label>
                    <input id="wf-step-title" class="input" value="${esc(selStep.title)}" />
                  </div>
                </div>

                <div>
                  <label class="field-label" for="wf-step-summary">白话说明（让任何人一眼看懂这一步在干嘛）</label>
                  <input id="wf-step-summary" class="input" value="${esc(selStep.summary)}" />
                </div>

                <div>
                  <label class="field-label" for="wf-step-prompt">节点执行指令 (Prompt)</label>
                  <textarea id="wf-step-prompt" class="textarea" rows="3">${esc(selStep.prompt)}</textarea>
                </div>

                <div class="row" style="justify-content:space-between">
                  <button type="button" class="btn btn-xs" data-tab="engines">去配置 ${esc(selEng?.name || "网关")} ↗</button>
                  <button type="submit" class="btn btn-primary btn-xs">保存节点配置</button>
                </div>
              </form>

              <div class="panel stack">
                <div class="panel-header" style="margin-bottom:0">
                  <div class="panel-title"><span class="square-dot"></span><span>节点最近输出 · LIVE OUTPUT</span></div>
                  <span class="badge">${selStep.lastLatencyMs ? `${selStep.lastLatencyMs} ms` : "未运行"}</span>
                </div>
                ${
                  selStep.lastOutput
                    ? `<div class="code-box" style="max-height:240px;margin:0">${esc(selStep.lastOutput)}</div>`
                    : `<div class="empty-state">尚未运行此节点。点击上方 <strong>「🧪 像素动效演示」</strong> 看像素能量流演示，或点 <strong>「▶ 单独测试这一步」</strong> 真实调用绑定引擎！</div>`
                }
              </div>
            </section>`
          : ""
      }
    </div>
  `;
}

function renderEnginesTab(snap) {
  const engines = snap.engines || [];
  const serverEntry = (snap.meta?.serverEntry || "C:/Users/Administrator/.gemini/config/plugins/agent-command-center/src/server.mjs").replace(/\\/g, "/");
  const dataDir = (snap.meta?.dataDir || "").replace(/\\/g, "/");

  const openclawSnippet = JSON.stringify(
    {
      mcpServers: {
        "agent-command-center": {
          command: "node",
          args: [serverEntry, `--data-dir=${dataDir}`],
        },
      },
      hooks: {
        enabled: true,
        token: "YOUR-HOOK-TOKEN",
        path: "/hooks",
        allowedAgentIds: ["main"],
      },
    },
    null,
    2
  );

  const hermesSnippet = `mcp_servers:\n  agent_command_center:\n    command: "node"\n    args:\n      - "${serverEntry}"\n      - "--data-dir=${dataDir}"\n\n# 并在 ~/.hermes/.env 中开启 API Gateway:\n# API_SERVER_ENABLED=true\n# API_SERVER_KEY=your-hermes-key\n# 启动网关: hermes gateway`;

  return `
    <div class="stack">
      <section class="panel stack" style="padding:12px 14px">
        <div class="panel-header" style="margin-bottom:0">
          <div class="panel-title"><span class="square-dot"></span><span>${tr("Multi-Engine Gateway Hub (MyClaw / OpenClaw · Hermes · Fox Cloud · Webhook)", "多引擎实时网关中心（MyClaw / OpenClaw · Hermes · Fox Cloud · Webhook）")}</span></div>
          <div class="row">
            <button class="btn btn-xs btn-warn" data-action="autodetect-gateways" ${ui.busy ? "disabled" : ""}>
              🔍 ${tr("Auto-Detect Local Claw/Hermes", "一键扫描本机 MyClaw / Hermes")}
            </button>
            <button class="btn btn-xs btn-primary" data-action="toggle-add-engine">
              ${ui.showAddEngine ? tr("Close", "收起") : tr("+ Add Claw / Hermes Node", "+ 添加更多 Claw / Hermes 实例")}
            </button>
            <button class="btn btn-xs" data-tab="workflow">${tr("Pixel Flows ↗", "去编排像素工作流 ↗")}</button>
          </div>
        </div>
        <div style="font-size:12px;color:var(--ink-dim)">
          支持<strong>双向打通</strong>：① 点「一键扫描」或添加你的 MyClaw / OpenClaw / Hermes 网关（本地或 VPS 均可），立即在 AI Office、Skill 套壳表单与像素工作流里调用；② 在下方一键将本中控台注入 openclaw.json，让 MyClaw 反向点亮像素办公室！
        </div>

        ${
          ui.showAddEngine
            ? `<form id="form-add-engine" class="item-card stack" style="gap:8px">
                <div style="font-size:12px;font-weight:700;color:var(--accent)">+ 新增自定义 MyClaw / OpenClaw / Hermes / Webhook 节点</div>
                <div class="form-grid">
                  <input id="new-eng-name" class="input" placeholder="名称（如：我的 MyClaw VPS 节点）" required />
                  <select id="new-eng-kind" class="select">
                    <option value="openclaw">🦞 MyClaw / OpenClaw (/hooks/agent)</option>
                    <option value="hermes">🪽 Hermes / OpenAI 兼容 (/v1/chat/completions)</option>
                    <option value="webhook">🔗 通用 Webhook / 飞书 / n8n</option>
                  </select>
                </div>
                <div class="form-grid">
                  <input id="new-eng-url" class="input mono" type="url" placeholder="http://127.0.0.1:18789/hooks/agent" required />
                  <input id="new-eng-token" class="input mono" type="password" placeholder="Bearer Token / API Key（可选）" />
                  <input id="new-eng-agent" class="input mono" placeholder="Agent ID / Model（默认 main）" value="main" />
                </div>
                <div class="row" style="justify-content:flex-end">
                  <button type="submit" class="btn btn-primary btn-xs" ${ui.busy ? "disabled" : ""}>添加并启用</button>
                </div>
              </form>`
            : ""
        }
      </section>

      <div class="engine-grid">
        ${engines
          .map((eng) => {
            const ei = ENGINE_ICONS[eng.kind] || ENGINE_ICONS.antigravity;
            const statusCls =
              eng.lastStatus === "ready"
                ? "badge-success"
                : eng.lastStatus === "offline"
                ? "badge-danger"
                : "badge-warn";
            const statusText =
              eng.lastStatus === "ready"
                ? `● 在线${eng.lastLatencyMs ? ` (${eng.lastLatencyMs}ms)` : ""}`
                : eng.lastStatus === "offline"
                ? "✕ 未连通"
                : eng.lastStatus === "configured"
                ? "○ 已配置·待测试"
                : "○ 待配置";

            return `
              <form class="engine-card" data-engine-form="${esc(eng.id)}">
                <div class="item-head">
                  <div class="row">
                    <span class="engine-badge-lg">${ei.icon} ${esc(eng.badge)}</span>
                    <div class="item-title">${esc(eng.name)}</div>
                  </div>
                  <span class="badge ${statusCls}">${statusText}</span>
                </div>
                <div style="font-size:11.5px;color:var(--ink-dim)">${esc(eng.note)}</div>

                ${
                  eng.kind === "easyclaw"
                    ? (() => {
                        const ec = snap.meta?.easyclaw || {};
                        const ecAgents = ec.agents || [];
                        return `<div class="item-card stack" style="gap:7px;padding:9px 10px">
                          <div class="row" style="justify-content:space-between;font-size:11.5px">
                            <span>本机网关：<span class="mono">127.0.0.1:${ec.port || 10089}</span></span>
                            <span class="badge ${ec.mcpLinked ? "badge-success" : "badge-warn"}">
                              ${ec.mcpLinked ? "● MCP 已双向挂载" : "○ 未挂载 MCP（下方一键写入）"}
                            </span>
                          </div>
                          <div>
                            <label class="field-label">默认调用的 EasyClaw 角色（已自动发现 ${ecAgents.length} 个）</label>
                            <select class="select" name="agentId">
                              ${
                                ecAgents.length
                                  ? ecAgents
                                      .map(
                                        (a) => `<option value="${esc(a.id)}" ${eng.agentId === a.id ? "selected" : ""}>🦞 ${esc(a.name)} (${esc(a.id)})</option>`
                                      )
                                      .join("")
                                  : `<option value="main">main</option>`
                              }
                            </select>
                          </div>
                        </div>`;
                      })()
                    : eng.kind !== "antigravity" && eng.kind !== "hosted_cloud"
                    ? `<div>
                        <label class="field-label">Gateway Endpoint URL</label>
                        <input class="input mono" name="endpoint" value="${esc(eng.endpoint)}" placeholder="http://127.0.0.1:..." />
                      </div>
                      <div class="form-grid">
                        <div>
                          <label class="field-label">Bearer Token / API Key ${eng.hasToken ? "(已加密保存)" : ""}</label>
                          <input class="input mono" name="token" type="password" value="${esc(eng.token)}" placeholder="留空不修改" />
                        </div>
                        <div>
                          <label class="field-label">${eng.kind === "hermes" ? "Model 名" : "Agent ID"}</label>
                          <input class="input mono" name="${eng.kind === "hermes" ? "model" : "agentId"}" value="${esc(eng.kind === "hermes" ? eng.model : eng.agentId)}" />
                        </div>
                      </div>`
                    : `<div class="item-card" style="padding:8px 10px;font-size:11.5px;color:var(--ink-dim)">
                        ${
                          eng.kind === "hosted_cloud"
                            ? "统一海外 OpenRouter / Credits 托管网关，点击「配置 Key / 点数」管理。"
                            : "当前通过本机 Antigravity ConversationService 自动桥接，无需手动填写 Token。"
                        }
                      </div>`
                }

                <div class="row" style="justify-content:flex-end;margin-top:auto">
                  ${
                    eng.custom
                      ? `<button type="button" class="btn btn-xs btn-danger" style="margin-right:auto" data-del-engine="${esc(eng.id)}">移除</button>`
                      : ""
                  }
                  <button type="button" class="btn btn-xs" data-test-engine="${esc(eng.id)}" ${ui.busy ? "disabled" : ""}>
                    ⚡ 测试连通性
                  </button>
                  ${
                    eng.kind !== "antigravity" && eng.kind !== "hosted_cloud"
                      ? `<button type="submit" class="btn btn-xs btn-primary" ${ui.busy ? "disabled" : ""}>保存配置</button>`
                      : eng.kind === "hosted_cloud"
                      ? `<button type="button" class="btn btn-xs btn-primary" data-action="open-billing">配置 Key / 点数</button>`
                      : ""
                  }
                </div>
              </form>`;
          })
          .join("")}
      </div>

      <!-- Reverse MCP Integration Snippets -->
      <section class="two-col">
        <div class="panel stack">
          <div class="panel-header" style="margin-bottom:0">
            <div class="panel-title"><span>🦞 EasyClaw / OpenClaw 反向接入 (mcp-config.json)</span></div>
            <button class="btn btn-xs" data-copy-snippet="openclaw">复制 JSON</button>
          </div>
          <form id="form-link-claw" class="row" style="gap:6px">
            <input id="inp-claw-cfg-path" class="input mono" style="flex:1" value="${esc(ui.detectedClawPath || snap.meta?.easyclaw?.mcpConfigPath || "~/.easyclaw/mcp-config.json")}" placeholder="填入你的 EasyClaw mcp-config.json 路径" />
            <button type="submit" class="btn btn-xs btn-primary" ${ui.busy ? "disabled" : ""}>🔗 一键写入 EasyClaw MCP</button>
          </form>
          <div id="snippet-openclaw" class="code-box" style="margin:0;max-height:190px">${esc(openclawSnippet)}</div>
        </div>

        <div class="panel stack">
          <div class="panel-header" style="margin-bottom:0">
            <div class="panel-title"><span>🪽 Hermes Agent 反向接入 (~/.hermes/config.yaml)</span></div>
            <button class="btn btn-xs" data-copy-snippet="hermes">复制 YAML</button>
          </div>
          <div id="snippet-hermes" class="code-box" style="margin:0;max-height:210px">${esc(hermesSnippet)}</div>
        </div>
      </section>
    </div>
  `;
}

function renderDraftsTab(snap) {
  const drafts = snap.drafts || [];
  return `
    <section class="panel stack">
      <div class="panel-header" style="margin-bottom:0">
        <div class="panel-title"><span class="square-dot"></span><span>对话草稿箱（可复用指令模板）</span></div>
        <span class="badge">${drafts.length} 条草稿</span>
      </div>
      ${
        drafts.length > 0
          ? `<div class="list">
              ${drafts
                .map(
                  (d) => `
                <div class="item-card">
                  <div class="item-head">
                    <div class="row">
                      <span class="badge badge-info">${esc(d.agentName)}</span>
                      <span class="badge">${esc(d.model || "flash")}</span>
                      <span class="item-meta" style="margin:0">${fmtTime(d.createdAt)}</span>
                    </div>
                    <div class="row">
                      <button class="btn btn-xs btn-primary" data-load-draft="${esc(d.id)}">载入到编辑器</button>
                      <button class="btn btn-xs btn-danger" data-del-draft="${esc(d.id)}">删除</button>
                    </div>
                  </div>
                  <div class="item-body" style="white-space:pre-wrap">${esc(d.prompt)}</div>
                </div>`
                )
                .join("")}
            </div>`
          : `<div class="empty-state">还没有保存任何草稿。回到 <strong>AI Office</strong> 底部输入框写好常用指令后点「保存草稿」，就会沉淀到这里随时复用。</div>`
      }
    </section>
  `;
}

function renderRightInspector(snap) {
  const ag = getSelectedAgent();
  const metric = agentLiveMetric(ag, snap);
  const running = (snap.kpis?.runningAgents || 0) > 0;

  return `
    <aside class="right-inspector">
      <div class="row" style="justify-content:space-between;color:var(--ink-dim);font-size:12px">
        <span>角色详情</span>
        <span>↗</span>
      </div>

      <div class="inspector-monogram">${ag.letter}</div>

      <div>
        <div class="eyebrow">YOUR AI TEAM</div>
        <div class="inspector-name">${esc(ag.name)}</div>
        <div style="font-size:12.5px;color:var(--ink-dim);margin-bottom:8px">${esc(ag.cn)}</div>
        <span class="badge ${running ? "badge-success" : "badge-info"}">${running ? "● 协作在线" : "就绪 · 可派发"}</span>
      </div>

      <div class="item-card" style="padding:8px 10px">
        <div style="font-size:11px;color:var(--ink-muted)">当前状态</div>
        <div style="font-weight:700;margin-top:2px;color:var(--accent)">${esc(metric)}</div>
      </div>

      <div>
        <div style="font-size:11.5px;color:var(--ink-muted);margin-bottom:5px">角色方向</div>
        <div style="font-size:12.5px;color:var(--ink-dim);line-height:1.6">${esc(ag.direction)}</div>
      </div>

      <div class="stack" style="gap:7px">
        <div style="font-size:11.5px;color:var(--ink-muted)">可以从这里开始</div>
        ${ag.starters
          .map(
            (st, idx) => `
          <button class="starter-btn" data-starter-idx="${idx}">
            <span>${esc(st.label)}</span>
            <span style="color:var(--ink-muted)">↗</span>
          </button>`
          )
          .join("")}
      </div>

      <div style="margin-top:auto;padding-top:10px;border-top:var(--border-w) solid var(--border)" class="stack">
        <button class="btn btn-primary" style="width:100%" data-action="quick-dispatch-inspector" ${ui.busy ? "disabled" : ""}>
          立即派发 ${esc(ag.name)} ↗
        </button>
        <button class="btn" style="width:100%" data-tab="${ag.targetTab}">
          进入对应专项面板
        </button>
      </div>
    </aside>
  `;
}

function renderSupervisorTab(snap) {
  const repos = snap.repos || [];
  const reviews = snap.reviews || [];
  return `
    <div class="two-col">
      <div class="panel stack">
        <div class="panel-header" style="margin-bottom:0">
          <div class="panel-title"><span class="square-dot"></span><span>受监控 Git 仓库（实时巡检）</span></div>
          <span class="badge">${repos.length} 仓库</span>
        </div>
        <form id="form-add-repo" class="form-grid">
          <input id="inp-repo-name" class="input" placeholder="仓库别名（可选）" />
          <input id="inp-repo-path" class="input" placeholder="本地 Git 路径，如 D:\\work\\app" required />
          <button type="submit" class="btn btn-primary" ${ui.busy ? "disabled" : ""}>+ 添加并扫描</button>
        </form>
        ${
          repos.length > 0
            ? `<div class="list">
                ${repos
                  .map((r) => {
                    const g = r.gitSummary || {};
                    return `
                      <div class="item-card">
                        <div class="item-head">
                          <div>
                            <div class="item-title">${esc(r.name)}</div>
                            <div class="item-meta mono">${esc(r.path)}</div>
                          </div>
                          <div class="row">
                            <span class="badge badge-info">🌿 ${esc(g.branch || "-")}</span>
                            <span class="badge ${(g.dirtyCount || 0) > 0 ? "badge-warn" : "badge-success"}">
                              ${(g.dirtyCount || 0) > 0 ? `${g.dirtyCount} 未提交` : "干净"}
                            </span>
                          </div>
                        </div>
                        ${
                          g.changedFiles?.length
                            ? `<div class="code-box">${g.changedFiles.map((f) => `${esc(f.code.padEnd(2, " "))} ${esc(f.file)}`).join("\n")}</div>`
                            : ""
                        }
                        ${
                          g.recentCommits?.length
                            ? `<div class="item-body">
                                ${g.recentCommits
                                  .slice(0, 3)
                                  .map((c) => `<div><span class="mono" style="color:var(--accent)">${esc(c.hash)}</span> ${esc(c.subject)} <span style="color:var(--ink-muted)">(${esc(c.relTime)})</span></div>`)
                                  .join("")}
                              </div>`
                            : ""
                        }
                        <div class="kanban-actions">
                          <button class="btn btn-xs" data-scan-repo="${esc(r.id)}" ${ui.busy ? "disabled" : ""}>刷新 Git</button>
                          <button class="btn btn-xs btn-warn" data-supervise-repo="${esc(r.path)}" data-repo-name="${esc(r.name)}">派发监工审查</button>
                          <button class="btn btn-xs btn-danger" data-remove-repo="${esc(r.id)}">移除</button>
                        </div>
                      </div>`;
                  })
                  .join("")}
              </div>`
            : `<div class="empty-state">尚未添加业务仓库。输入本地代码目录后即可一键扫描分支/未提交改动并派发监工。</div>`
        }
      </div>

      <div class="panel stack">
        <div class="panel-header" style="margin-bottom:0">
          <div class="panel-title"><span class="square-dot"></span><span>监工审查 & 打回日志</span></div>
          <button class="btn btn-xs" data-action="toggle-manual-review">${ui.showManualReview ? "收起" : "+ 手动录入"}</button>
        </div>
        ${
          ui.showManualReview
            ? `<form id="form-manual-review" class="item-card stack" style="gap:8px">
                <div class="form-grid">
                  <input id="rev-agent" class="input" placeholder="被审 Agent / 模块名" required />
                  <select id="rev-status" class="select">
                    <option value="pass">通过 (pass)</option>
                    <option value="reject">打回修复 (reject)</option>
                    <option value="warn">风险预警 (warn)</option>
                  </select>
                </div>
                <div class="form-grid">
                  <input id="rev-branch" class="input" placeholder="分支名（可选）" />
                  <input id="rev-test" class="input" placeholder="测试结果，如 32/32 passed" />
                </div>
                <textarea id="rev-summary" class="textarea" placeholder="审查核心结论" required></textarea>
                <input id="rev-issues" class="input" placeholder="阻塞问题清单（分号 ; 分隔，可选）" />
                <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary btn-xs">保存记录</button></div>
              </form>`
            : ""
        }
        ${
          reviews.length > 0
            ? `<div class="list" style="max-height:480px;overflow:auto">
                ${reviews
                  .map((rv) => {
                    const badgeCls = rv.status === "pass" ? "badge-success" : rv.status === "reject" ? "badge-danger" : "badge-warn";
                    const label = rv.status === "pass" ? "PASS 通过" : rv.status === "reject" ? "REJECT 打回" : "WARN 警告";
                    return `
                      <div class="item-card">
                        <div class="item-head">
                          <div class="item-title">${esc(rv.agentName)}</div>
                          <span class="badge ${badgeCls}">${label}</span>
                        </div>
                        <div class="item-meta">
                          <span>测试: ${esc(rv.testSummary || "-")}</span>
                          ${rv.branch ? `<span class="mono">🌿 ${esc(rv.branch)}</span>` : ""}
                          <span>${fmtTime(rv.createdAt)}</span>
                        </div>
                        <div class="item-body">${esc(rv.summary)}</div>
                        ${
                          rv.issues?.length
                            ? `<ul style="margin:6px 0 0;padding-left:18px;font-size:12px;color:var(--red)">
                                ${rv.issues.map((iss) => `<li>${esc(iss)}</li>`).join("")}
                              </ul>`
                            : ""
                        }
                      </div>`;
                  })
                  .join("")}
              </div>`
            : `<div class="empty-state">暂无审查记录。</div>`
        }
      </div>
    </div>
  `;
}

function renderKanbanTab(snap) {
  const tasks = snap.tasks || [];
  const repos = snap.repos || [];
  return `
    <div class="stack">
      <div class="panel">
        <div class="panel-header" style="margin-bottom:${ui.showNewTask ? "10px" : "0"}">
          <div class="panel-title"><span class="square-dot"></span><span>任务流转看板（待分配 → 开发中 → 监工验收 → 已完成）</span></div>
          <button class="btn btn-primary btn-xs" data-action="toggle-new-task">${ui.showNewTask ? "收起" : "+ 新建任务"}</button>
        </div>
        ${
          ui.showNewTask
            ? `<form id="form-new-task" class="stack" style="gap:8px;padding-top:8px;border-top:var(--border-w) solid var(--border)">
                <div class="form-grid">
                  <input id="task-title" class="input" placeholder="任务标题" required />
                  <input id="task-assignee" class="input" placeholder="指派 Agent" value="Frontend" />
                  <select id="task-priority" class="select">
                    <option value="P0">P0 · 紧急</option>
                    <option value="P1" selected>P1 · 高优</option>
                    <option value="P2">P2 · 普通</option>
                  </select>
                  <select id="task-role" class="select">
                    <option value="dev">开发执行</option>
                    <option value="supervisor">监工验收</option>
                    <option value="collector">热点收集</option>
                  </select>
                </div>
                <input id="task-repo" class="input" list="repo-datalist" placeholder="关联本地仓库路径（可选）" />
                <datalist id="repo-datalist">${repos.map((r) => `<option value="${esc(r.path)}">${esc(r.name)}</option>`).join("")}</datalist>
                <textarea id="task-desc" class="textarea" placeholder="具体要求与验收标准…"></textarea>
                <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary btn-xs">创建任务卡</button></div>
              </form>`
            : ""
        }
      </div>

      <div class="kanban-grid">
        ${KANBAN_COLS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.key);
          return `
            <div class="kanban-col">
              <div class="kanban-col-head">
                <span>${col.label}</span>
                <span class="badge">${colTasks.length}</span>
              </div>
              ${
                colTasks.length > 0
                  ? colTasks
                      .map((t) => {
                        const prioCls = t.priority === "P0" ? "badge-danger" : t.priority === "P1" ? "badge-warn" : "badge-info";
                        const isRejecting = ui.rejectingTaskId === t.id;
                        return `
                          <div class="kanban-card">
                            <div class="item-head">
                              <div class="item-title">${esc(t.title)}</div>
                              <span class="badge ${prioCls}">${esc(t.priority || "P1")}</span>
                            </div>
                            <div class="item-meta"><span>@ ${esc(t.assignee || "未指派")}</span><span>${fmtTime(t.updatedAt)}</span></div>
                            ${t.description ? `<div class="item-body">${esc(t.description)}</div>` : ""}
                            ${
                              isRejecting
                                ? `<div style="margin-top:8px" class="stack">
                                    <input id="reject-reason-${esc(t.id)}" class="input" placeholder="输入打回原因（同步写入监工日志）" />
                                    <div class="row">
                                      <button class="btn btn-xs btn-danger" data-confirm-reject="${esc(t.id)}">确认打回</button>
                                      <button class="btn btn-xs" data-cancel-reject="1">取消</button>
                                    </div>
                                  </div>`
                                : `<div class="kanban-actions">
                                    ${col.key === "todo" ? `<button class="btn btn-xs btn-primary" data-dispatch-task="${esc(t.id)}" data-dispatch-kind="dev">派开发</button><button class="btn btn-xs" data-move-task="${esc(t.id)}" data-to="in_progress">→</button>` : ""}
                                    ${col.key === "in_progress" ? `<button class="btn btn-xs btn-warn" data-dispatch-task="${esc(t.id)}" data-dispatch-kind="supervisor">叫监工</button><button class="btn btn-xs" data-move-task="${esc(t.id)}" data-to="review">→</button>` : ""}
                                    ${col.key === "review" ? `<button class="btn btn-xs btn-success" data-move-task="${esc(t.id)}" data-to="done">通过</button><button class="btn btn-xs btn-danger" data-start-reject="${esc(t.id)}">打回</button>` : ""}
                                    ${col.key === "done" ? `<button class="btn btn-xs" data-move-task="${esc(t.id)}" data-to="in_progress">重开</button>` : ""}
                                    <button class="btn btn-xs" style="margin-left:auto" data-del-task="${esc(t.id)}">✕</button>
                                  </div>`
                            }
                          </div>`;
                      })
                      .join("")
                  : `<div class="empty-state" style="padding:14px 6px">空</div>`
              }
            </div>`;
        }).join("")}
      </div>
    </div>
  `;
}

function renderIntelTab(snap) {
  const allIntel = snap.intel || [];
  const filtered = ui.intelFilter === "all" ? allIntel : allIntel.filter((i) => i.category === ui.intelFilter);
  const sources = snap.sources || [];
  const schedules = snap.schedules || [];

  return `
    <div class="two-col">
      <div class="panel stack">
        <div class="panel-header" style="margin-bottom:0">
          <div class="panel-title"><span class="square-dot"></span><span>全领域即时热点情报流</span></div>
          <div class="row">
            <button class="btn btn-xs btn-primary" data-action="refresh-feeds" ${ui.busy ? "disabled" : ""}>⚡ 实时抓取</button>
            <button class="btn btn-xs btn-warn" data-action="dispatch-intel-agent">派收集 Agent</button>
            <button class="btn btn-xs" data-action="toggle-add-intel">${ui.showAddIntel ? "收起" : "+ 录入"}</button>
          </div>
        </div>

        <div class="pill-group">
          <button class="pill ${ui.intelFilter === "all" ? "active" : ""}" data-intel-filter="all">全部 (${allIntel.length})</button>
          ${Object.entries(CATEGORY_META)
            .map(([k, m]) => {
              const cnt = allIntel.filter((i) => i.category === k).length;
              return `<button class="pill ${ui.intelFilter === k ? "active" : ""}" data-intel-filter="${k}">${m.label} (${cnt})</button>`;
            })
            .join("")}
        </div>

        ${
          ui.showAddIntel
            ? `<form id="form-add-intel" class="item-card stack" style="gap:8px">
                <div class="form-grid">
                  <input id="intel-title" class="input" placeholder="情报标题" required />
                  <select id="intel-cat" class="select">${Object.entries(CATEGORY_META).map(([k, m]) => `<option value="${k}">${m.label}</option>`).join("")}</select>
                  <select id="intel-urg" class="select"><option value="hot">高热异动</option><option value="watch" selected>重点关注</option><option value="normal">常规追踪</option></select>
                </div>
                <div class="form-grid">
                  <input id="intel-source" class="input" placeholder="来源" />
                  <input id="intel-url" class="input" placeholder="链接（可选）" />
                </div>
                <textarea id="intel-summary" class="textarea" placeholder="核心摘要…"></textarea>
                <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary btn-xs">发布</button></div>
              </form>`
            : ""
        }

        ${
          filtered.length > 0
            ? `<div class="list" style="max-height:500px;overflow:auto">
                ${filtered
                  .map((item) => {
                    const cat = CATEGORY_META[item.category] || CATEGORY_META.ai_tech;
                    const urg = URGENCY_META[item.urgency] || URGENCY_META.watch;
                    return `
                      <div class="item-card">
                        <div class="item-head">
                          <div class="item-title">
                            ${item.url ? `<button class="link-btn" data-open-url="${esc(item.url)}">${esc(item.title)}</button>` : esc(item.title)}
                          </div>
                          <div class="row" style="flex-shrink:0">
                            <span class="badge ${urg.cls}">${urg.label}</span>
                            <button class="btn btn-xs" data-del-intel="${esc(item.id)}">✕</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span class="badge ${cat.cls}">${cat.label}</span>
                          <span>${esc(item.source || "-")}</span>
                          <span>${fmtTime(item.createdAt)}</span>
                        </div>
                        ${item.summary ? `<div class="item-body">${esc(item.summary)}</div>` : ""}
                      </div>`;
                  })
                  .join("")}
              </div>`
            : `<div class="empty-state">当前分类暂无情报，点击「⚡ 实时抓取」拉取最新源。</div>`
        }
      </div>

      <div class="stack">
        <div class="panel stack" style="gap:8px">
          <div class="panel-header" style="margin-bottom:0">
            <div class="panel-title"><span class="square-dot"></span><span>情报源开关 & RSS</span></div>
            <button class="btn btn-xs" data-action="toggle-add-source">${ui.showAddSource ? "收起" : "+ 添加源"}</button>
          </div>
          ${
            ui.showAddSource
              ? `<form id="form-add-source" class="item-card stack" style="gap:6px">
                  <input id="src-name" class="input" placeholder="名称" required />
                  <select id="src-cat" class="select">${Object.entries(CATEGORY_META).map(([k, m]) => `<option value="${k}">${m.label}</option>`).join("")}</select>
                  <input id="src-url" class="input" type="url" placeholder="https://example.com/rss.xml" required />
                  <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary btn-xs">保存</button></div>
                </form>`
              : ""
          }
          <div class="list" style="max-height:220px;overflow:auto">
            ${sources
              .map((s) => {
                const cat = CATEGORY_META[s.category] || CATEGORY_META.ai_tech;
                return `
                  <div class="item-card" style="padding:8px 10px">
                    <div class="item-head">
                      <div>
                        <div class="item-title" style="font-size:12px">${esc(s.name)}</div>
                        <div class="item-meta"><span class="badge ${cat.cls}">${cat.tag}</span><span>${s.lastFetchedAt ? fmtTime(s.lastFetchedAt) : "未抓取"}</span></div>
                      </div>
                      <div class="row">
                        <button class="btn btn-xs ${s.enabled ? "btn-success" : ""}" data-toggle-source="${esc(s.id)}">${s.enabled ? "开启" : "暂停"}</button>
                        <button class="btn btn-xs" data-del-source="${esc(s.id)}">✕</button>
                      </div>
                    </div>
                  </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="panel stack" style="gap:8px">
          <div class="panel-header" style="margin-bottom:0">
            <div class="panel-title"><span class="square-dot"></span><span>后台定时调度（Cron）</span></div>
            <button class="btn btn-xs btn-primary" data-action="toggle-add-schedule">${ui.showAddSchedule ? "收起" : "+ 新建定时"}</button>
          </div>
          ${
            ui.showAddSchedule
              ? `<form id="form-add-schedule" class="item-card stack" style="gap:7px">
                  <div class="pill-group">
                    <button type="button" class="pill" data-sched-preset="intel1h">1h 多渠道热点</button>
                    <button type="button" class="pill" data-sched-preset="intel30">30m 抓热点</button>
                    <button type="button" class="pill" data-sched-preset="daily9">09:00 早报</button>
                    <button type="button" class="pill" data-sched-preset="sup2h">2h 监工巡检</button>
                  </div>
                  <div class="form-grid">
                    <input id="sched-slug" class="input" placeholder="英文 ID: hot-intel-30m" required />
                    <input id="sched-name" class="input" placeholder="展示名称" required />
                  </div>
                  <input id="sched-cron" class="input mono" placeholder="*/30 * * * *" required />
                  <textarea id="sched-prompt" class="textarea" placeholder="定时触发指令…" required></textarea>
                  <div class="row" style="justify-content:flex-end"><button type="submit" class="btn btn-primary btn-xs">生成定时任务</button></div>
                </form>`
              : ""
          }
          ${
            schedules.length > 0
              ? `<div class="list" style="max-height:190px;overflow:auto">
                  ${schedules
                    .map(
                      (sc) => `
                    <div class="item-card" style="padding:8px 10px">
                      <div class="item-head">
                        <div class="item-title" style="font-size:12px">${esc(sc.displayName)}</div>
                        <span class="badge badge-info mono">${esc(sc.cron)}</span>
                      </div>
                      <div class="item-body" style="margin-top:4px">${esc(sc.description || sc.prompt.slice(0, 90))}</div>
                    </div>`
                    )
                    .join("")}
                </div>`
              : `<div class="empty-state" style="padding:14px 8px">暂无定时调度 · 点击「+ 新建定时」一键生成 Cron 配置。</div>`
          }
        </div>
      </div>
    </div>
  `;
}

function getPaletteCommands() {
  const cmds = [
    ...THEMES.map((t) => ({
      id: `theme:${t.id}`,
      label: `切换皮肤 · ${t.name} (${t.en})`,
      hint: `快捷键 ${t.key}`,
      run: () => switchStudioTheme(t.id),
    })),
    ...TEAM_AGENTS.map((a) => ({
      id: `agent:${a.id}`,
      label: `聚焦角色 · ${a.name} (${a.cn})`,
      hint: "AI TEAM",
      run: () => { ui.activeTab = "radar"; selectAgent(a.id); },
    })),
    { id: "act:feeds", label: "立即抓取全部实时热点情报源", hint: "INTEL", run: () => { ui.activeTab = "intel"; callTool("app_refresh_feeds", { category: "all" }); } },
    { id: "act:refresh", label: "同步刷新中控台全部数据", hint: "SYNC", run: () => callTool("app_refresh_state").then(() => toast("已同步", "success")) },
    { id: "act:pure", label: ui.pureDiorama ? "显示像素办公室工位标签" : "切换像素办公室纯净视野", hint: "VIEW", run: () => { ui.pureDiorama = !ui.pureDiorama; render(); } },
    { id: "act:sfx", label: ui.sfxEnabled ? "关闭 8-bit 交互音效" : "开启 8-bit 交互音效", hint: "SFX", run: () => { ui.sfxEnabled = !ui.sfxEnabled; playSfx("theme"); toast(ui.sfxEnabled ? "8-bit 音效已开启" : "音效已静音", "info"); render(); } },
    { id: "nav:skills", label: "前往 · Skill 商店 & 像素 UI 套壳工坊", hint: "SKILL", run: () => { ui.activeTab = "skills"; render(); } },
    { id: "nav:workflow", label: "前往 · 像素可视化工作流（MyClaw/Hermes/AGY）", hint: "FLOW", run: () => { ui.activeTab = "workflow"; render(); } },
    { id: "nav:engines", label: "前往 · 多引擎网关配置（MyClaw / Hermes / Webhook）", hint: "GATEWAY", run: () => { ui.activeTab = "engines"; render(); } },
    { id: "nav:supervisor", label: "前往 · 开发监工面板", hint: "TAB", run: () => { ui.activeTab = "supervisor"; render(); } },
    { id: "nav:kanban", label: "前往 · 任务流转看板", hint: "TAB", run: () => { ui.activeTab = "kanban"; render(); } },
    { id: "nav:drafts", label: "前往 · 对话草稿箱", hint: "TAB", run: () => { ui.activeTab = "drafts"; render(); } },
  ];
  const q = ui.paletteQuery.trim().toLowerCase();
  return q ? cmds.filter((c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)) : cmds;
}

function renderLiveRunsSection(snap) {
  const runs = snap.runs || [];
  if (!runs.length) return "";
  return `
    <section class="panel stack">
      <div class="panel-header" style="margin-bottom:0">
        <div class="panel-title">
          <span class="square-dot"></span>
          <span>${tr("Live Cloud Output Cards", "云端执行结果卡片")}</span>
        </div>
        <div class="row">
          <span class="badge badge-info">${runs.length} ${tr("runs", "条结果")}</span>
          <button class="btn btn-xs" data-action="clear-runs">${tr("Clear", "清空")}</button>
        </div>
      </div>
      <div class="list" style="max-height:360px;overflow:auto">
        ${runs
          .slice(0, 6)
          .map(
            (r) => `
          <div class="result-card">
            <div class="item-head">
              <div class="item-title">${esc(r.title)}</div>
              <div class="row" style="gap:5px">
                <span class="badge ${r.status === "ok" ? "badge-success" : r.status === "simulated" ? "badge-warn" : "badge-danger"}">
                  ${r.status === "ok" ? "LIVE" : r.status === "simulated" ? "SANDBOX" : "ERROR"}
                </span>
                <span class="badge badge-info mono">-${r.creditsCharged || 0} Cr</span>
                <span class="badge mono">${esc(r.model || "-")}</span>
                <span class="badge mono">${r.latencyMs || 0}ms</span>
              </div>
            </div>
            <div class="result-output">${renderLiteMarkdown(r.output)}</div>
            <div class="row" style="justify-content:space-between">
              <span class="item-meta" style="margin:0">${fmtTime(r.createdAt)}</span>
              <div class="row" style="gap:6px;flex-wrap:wrap">
                <button class="btn btn-xs" data-copy-run="${esc(r.id)}">📋 ${tr("Copy", "复制")}</button>
                <button class="btn btn-xs" data-download-run="${esc(r.id)}">⬇ .md</button>
                <button class="btn btn-xs" data-task-run="${esc(r.id)}">📌 ${tr("To Task", "转任务")}</button>
                <button class="btn btn-xs btn-primary" data-push-run-intel="${esc(r.id)}">${tr("Save to Intel", "存入情报流")}</button>
              </div>
            </div>
          </div>`
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderBillingModal(snap) {
  if (!ui.showBillingModal) return "";
  const b = snap.billing || {};
  const g = snap.gateway || {};
  const plans = b.plans || [];
  const txs = b.transactions || [];
  const estRetailUsd = ((b.totalSpentCredits || 0) * 0.018).toFixed(2);

  return `
    <div class="modal-backdrop" id="billing-backdrop">
      <div class="modal-box">
        <div class="item-head">
          <div>
            <div class="eyebrow">FOX CLOUD RELAY · OVERSEAS CREDITS & TOKEN GATEWAY</div>
            <h2 style="margin:2px 0;font-size:18px">${tr("Credits, Plans & OpenRouter Gateway", "能量点充值 · 海外套餐 & OpenRouter 托管网关")}</h2>
          </div>
          <button class="btn btn-xs" data-action="close-billing">✕</button>
        </div>

        <!-- Balance + Safety Cap + Margin Strip -->
        <div class="form-grid">
          <div class="item-card">
            <div style="font-size:11px;color:var(--ink-muted)">${tr("Available Balance", "可用能量点")}</div>
            <div style="font-size:22px;font-weight:800;color:var(--accent)" class="mono">⚡ ${b.credits ?? 50} Cr</div>
            <div class="item-meta">${tr("Plan:", "当前套餐:")} <strong style="color:var(--ink)">${esc((b.plan || "free").toUpperCase())}</strong></div>
          </div>
          <div class="item-card">
            <div style="font-size:11px;color:var(--ink-muted)">${tr("Daily Safety Cap", "每日熔断上限")}</div>
            <div style="font-size:18px;font-weight:700" class="mono">${b.todaySpentCredits || 0} / ${b.dailyCapCredits || 200} Cr</div>
            <div class="item-meta">${tr("Prevents runaway automation spend", "防止定时任务失控扣费")}</div>
          </div>
          <div class="item-card">
            <div style="font-size:11px;color:var(--ink-muted)">${tr("Founder Margin Telemetry", "站长成本/毛利看板")}</div>
            <div style="font-size:14px;font-weight:700" class="mono">Rev ~$${estRetailUsd} · Cost $${Number(b.totalEstimatedCostUsd || 0).toFixed(4)}</div>
            <div class="item-meta">${tr("Tier pricing: Lite 1Cr · Flash 2Cr · Pro 5Cr", "扣费档位：Lite 1点 · Flash 2点 · Pro 5点")}</div>
          </div>
        </div>

        <!-- 3 Overseas Credit Packs -->
        <div>
          <div style="font-size:12px;font-weight:700;margin-bottom:8px">
            ${tr("Top Up Credits (Polar.sh / Lemon Squeezy Ready)", "海外 Credits 能量包（已对接 Polar.sh / Lemon Squeezy Webhook）")}
          </div>
          <div class="plans-grid">
            ${plans
              .map(
                (p) => `
              <div class="plan-card ${p.id === "pro" ? "featured" : ""}">
                <div class="row" style="justify-content:space-between">
                  <strong>${esc(tr(p.nameEn, p.nameZh))}</strong>
                  <span class="badge badge-info">${esc(tr(p.badgeEn, p.badgeZh))}</span>
                </div>
                <div class="plan-price">$${p.priceUsd}<span style="font-size:12px;font-weight:500;color:var(--ink-muted)">${p.recurring ? "/mo" : ""}</span></div>
                <ul class="plan-perks">
                  ${(ui.lang === "en" ? p.perksEn : p.perksZh).map((pk) => `<li>${esc(pk)}</li>`).join("")}
                </ul>
                ${
                  p.checkoutUrl
                    ? `<button class="btn btn-primary btn-xs" data-open-url="${esc(p.checkoutUrl)}" data-checkout-plan="${esc(p.id)}">${tr("Checkout →", "前往支付 →")}</button>`
                    : snap.meta?.publicMode
                    ? `<button class="btn btn-xs" disabled>${tr("Configure Polar Checkout URL", "待配置 Polar 支付链接")}</button>`
                    : `<button class="btn ${p.id === "pro" ? "btn-primary" : ""} btn-xs" data-demo-topup="${esc(p.id)}" ${ui.busy ? "disabled" : ""}>
                        ${tr(`⚡ Sandbox Top-Up (+${p.credits} Cr)`, `⚡ 沙盒测试充值 (+${p.credits} 点)`)}
                      </button>`
                }
              </div>`
              )
              .join("")}
          </div>
        </div>

        <!-- Unified OpenRouter / DeepSeek / OpenAI-Codex / Claude / Gemini Config + BYOK -->
        <form id="form-save-gateway" class="item-card stack" style="gap:8px">
          <div class="row" style="justify-content:space-between">
            <strong style="font-size:12.5px">☁️ ${tr("Connect Your Preferred LLM Provider (1-Click Presets)", "一键接入你常用的模型厂商（OpenRouter / DeepSeek / Codex / Claude / Gemini）")}</strong>
            <span class="badge ${g.hasKey ? "badge-success" : "badge-warn"}">
              ${g.hasKey ? `● ${tr("Encrypted Key Active", "加密 Key 已生效")} (${esc(g.keySource)})` : tr("○ Sandbox Mode (No Key)", "○ 沙盒预览（未填 Key）")}
            </span>
          </div>

          <input type="hidden" id="gw-provider" value="${esc(g.provider || "openrouter")}" />
          <div class="pill-group">
            ${(g.presets || [])
              .filter((pr) => pr.id !== "openai_compatible")
              .map(
                (pr) => `
              <button type="button" class="pill ${(g.provider || "openrouter") === pr.id ? "active" : ""}" data-gw-preset="${esc(pr.id)}">
                ${esc(pr.label)} <span style="opacity:0.7;font-size:10px">${esc(pr.badge)}</span>
              </button>`
              )
              .join("")}
          </div>

          <div class="form-grid">
            <div>
              <label class="field-label">Gateway Base URL</label>
              <input id="gw-url" class="input mono" value="${esc(g.baseUrl || "https://openrouter.ai/api/v1")}" />
            </div>
            <div>
              <label class="field-label">API Key ${g.hasKey ? "(AES-256-GCM encrypted)" : ""}</label>
              <input id="gw-key" class="input mono" type="password" value="${esc(g.apiKey || "")}" placeholder="sk-or-v1-... / sk-ant-... / sk-..." />
            </div>
          </div>
          <div class="form-grid">
            <div>
              <label class="field-label">Fast Model (2 Credits)</label>
              <input id="gw-fast" class="input mono" value="${esc(g.fastModel || "google/gemini-2.5-flash")}" />
            </div>
            <div>
              <label class="field-label">Pro Model (5 Credits)</label>
              <input id="gw-pro" class="input mono" value="${esc(g.proModel || "anthropic/claude-sonnet-4")}" />
            </div>
            <div>
              <label class="field-label">${tr("Daily Cap (Credits)", "每日安全上限")}</label>
              <input id="gw-cap" class="input mono" type="number" min="10" max="50000" value="${b.dailyCapCredits || 200}" />
            </div>
          </div>
          <div class="row" style="justify-content:space-between">
            <label class="row" style="cursor:pointer;font-size:12px">
              <input id="gw-byok" type="checkbox" ${b.byokEnabled ? "checked" : ""} />
              <span>${tr("BYOK Mode (use own key, 0 Credits charged)", "BYOK 模式（自带 Key，不扣能量点）")}</span>
            </label>
            <button type="submit" class="btn btn-primary btn-xs" ${ui.busy ? "disabled" : ""}>${tr("Save Gateway & Limits", "保存网关与限额")}</button>
          </div>
        </form>

        <!-- Transaction Ledger -->
        <div>
          <div style="font-size:12px;font-weight:700;margin-bottom:6px">${tr("Recent Credit Ledger", "近期能量点明细")}</div>
          <div class="list" style="max-height:140px;overflow:auto">
            ${txs
              .slice(0, 8)
              .map(
                (t) => `
              <div class="row" style="justify-content:space-between;padding:5px 8px;background:var(--input-bg);border:1px solid var(--border);border-radius:var(--radius-sm);font-size:11.5px">
                <span>${esc(t.label)} <span class="mono" style="color:var(--ink-muted)">${esc(t.modelUsed !== "-" ? t.modelUsed : "")}</span></span>
                <span class="mono" style="font-weight:700;color:${t.creditsDelta >= 0 ? "var(--green)" : "var(--amber)"}">
                  ${t.creditsDelta >= 0 ? `+${t.creditsDelta}` : t.creditsDelta} Cr
                </span>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPersonaBanner(snap) {
  const show = ui.showPersonaBar || (snap.meta && !snap.meta.onboardingDone);
  if (!show) return "";
  const cards = [
    {
      id: "builder",
      icon: "🚀",
      title: tr("Indie Builder & Dev Ops", "独立开发者 / 监工模式"),
      desc: tr("Focus on AI Office, Skill Store, Git Supervisor, Quest Kanban & Multi-Engine Flows.", "聚焦 AI Office、Skill 套壳、Git 开发监工、任务看板与跨引擎工作流。"),
    },
    {
      id: "creator",
      icon: "🔥",
      title: tr("Creator, Intel & Research", "情报 / 内容 / 投研工厂"),
      desc: tr("Focus on AI Office, Skill Store, Live 4-Domain Intel Feed, Flows & Drafts.", "聚焦 AI Office、爆款改写 Skill、4 大领域热点情报流与定时简报。"),
    },
    {
      id: "all",
      icon: "⚡",
      title: tr("Full Command Center (All)", "全功能总控（全部模块）"),
      desc: tr("Keep every module visible including OpenClaw/MyClaw, Hermes & Webhook Gateways.", "展开全部 8 大模块，包含 MyClaw / Hermes / Webhook 多引擎网关。"),
    },
  ];
  return `
    <section class="persona-banner">
      <div class="row" style="justify-content:space-between">
        <strong style="font-size:12.5px">🎭 ${tr("Pick Your Workspace Focus (hides clutter, switch anytime)", "选择你的工作台剧本（自动精简侧栏，随时可切换）")}</strong>
        <button class="btn btn-xs" data-set-persona="${esc(ui.persona)}">${tr("Skip", "跳过")}</button>
      </div>
      <div class="persona-grid">
        ${cards
          .map(
            (c) => `
          <button class="persona-card ${ui.persona === c.id ? "active" : ""}" data-set-persona="${c.id}">
            <div style="font-weight:700;font-size:12.5px">${c.icon} ${esc(c.title)}</div>
            <div style="font-size:11.5px;color:var(--ink-dim)">${esc(c.desc)}</div>
          </button>`
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderProPreviewBanner() {
  if (!ui.proPreviewTheme) return "";
  const meta = getThemeMeta(ui.proPreviewTheme);
  return `
    <div class="pro-preview-bar">
      <span>✦ ${tr(`Live Previewing Pro Studio "${meta.en}" — Unlock all 5 dynamic pixel studios forever with the $9 Starter Pack (includes 500 Credits).`, `正在限时预览 Pro 皮肤「${meta.name}」— 仅需 \$9 入门包（含 500 能量点）即可永久解锁全套 5 款像素工作室。`)}</span>
      <button class="btn btn-primary btn-xs" data-action="open-billing">${tr("Unlock All 5 ($9) →", "立即解锁 (\$9) →")}</button>
    </div>
  `;
}

function renderPalette() {
  if (!ui.paletteOpen) return "";
  const items = getPaletteCommands();
  return `
    <div class="palette-backdrop" id="palette-backdrop">
      <div class="palette-box">
        <div class="palette-input-wrap">
          <span style="color:var(--accent)">⌘</span>
          <input id="palette-input" class="palette-input" placeholder="搜索皮肤、Agent、面板或快捷操作…" value="${esc(ui.paletteQuery)}" />
          <span class="kbd-hint">ESC</span>
        </div>
        <div class="palette-list">
          ${
            items.length
              ? items
                  .map(
                    (c, idx) => `
                  <button class="palette-item" data-palette-idx="${idx}">
                    <span>${esc(c.label)}</span>
                    <span class="kbd-hint">${esc(c.hint)}</span>
                  </button>`
                  )
                  .join("")
              : `<div class="empty-state" style="border:none">未找到匹配指令</div>`
          }
        </div>
        <div class="palette-foot">
          <span>支持直接按数字键 1–5 秒切皮肤</span>
          <span>点击执行</span>
        </div>
      </div>
    </div>
  `;
}

function render() {
  const root = document.getElementById("root");
  if (!root) return;
  if (!ui.snapshot) {
    root.innerHTML = `<div class="loading-screen"><div class="spinner"></div><div>正在连接 FOX STUDIO · AI Office…</div></div>`;
    return;
  }

  const tm = getThemeMeta();
  const isOffice = ui.activeTab === "radar";

  let mainBody = "";
  if (isOffice) mainBody = renderOfficeView(ui.snapshot);
  else if (ui.activeTab === "skills") mainBody = renderSkillsTab(ui.snapshot);
  else if (ui.activeTab === "workflow") mainBody = renderWorkflowTab(ui.snapshot);
  else if (ui.activeTab === "engines") mainBody = renderEnginesTab(ui.snapshot);
  else if (ui.activeTab === "drafts") mainBody = renderDraftsTab(ui.snapshot);
  else if (ui.activeTab === "supervisor") mainBody = renderSupervisorTab(ui.snapshot);
  else if (ui.activeTab === "kanban") mainBody = renderKanbanTab(ui.snapshot);
  else if (ui.activeTab === "intel") mainBody = renderIntelTab(ui.snapshot);

  root.innerHTML = `
    <div class="studio-layout ${isOffice ? "" : "no-right"}">
      ${renderLeftRail(ui.snapshot)}
      <main class="center-stage">
        <header class="editorial-head">
          <div>
            <div class="eyebrow">${esc(tm.eyebrow)}</div>
            <h1 class="hero-title">${esc(tm.title)}</h1>
            <div class="hero-sub">${esc(ui.lang === "en" ? (tm.subtitleEn || tm.subtitle) : tm.subtitle)}</div>
          </div>
          <div class="header-tools">
            <button class="credits-pill" data-action="open-billing" title="${tr("Manage Credits, Plans & OpenRouter Gateway", "管理能量点、套餐与 OpenRouter 网关")}">
              <span>⚡ ${ui.snapshot.billing?.credits ?? 50}</span>
              <span style="font-size:10.5px;opacity:0.85">${tr("Credits", "点数")}</span>
            </button>
            <div class="swatch-bar" title="${tr("Switch 5 Pixel Themes (Keys 1-5)", "一键秒切 5 套像素皮肤（或按 1-5 键）")}">
              ${THEMES.map(
                (t) => `<button class="swatch-dot ${ui.theme === t.id ? "active" : ""}" style="background:${t.swatch}" data-set-theme="${t.id}" title="${t.key}. ${esc(ui.lang === "en" ? t.en : t.name)}"></button>`
              ).join("")}
            </div>
            <button class="btn ${ui.showThemePicker ? "btn-primary" : ""}" data-action="toggle-themes">
              ✦ ${tr("Themes", "皮肤")}
            </button>
            <button class="btn mono" data-action="toggle-lang" title="Switch English / 中文">
              ${ui.lang === "en" ? "EN" : "中"}
            </button>
            <button class="btn" data-action="toggle-persona" title="${tr("Workspace Focus Persona", "切换工作台剧本")}">🎭</button>
            <button class="btn" data-action="toggle-sfx" title="8-bit SFX">
              ${ui.sfxEnabled ? "🔊" : "🔇"}
            </button>
            <button class="btn ${ui.autoRefresh ? "btn-success" : ""}" data-action="toggle-auto">
              ${ui.autoRefresh ? "● 10s" : "○"}
            </button>
            <button class="btn" data-action="refresh" ${ui.busy ? "disabled" : ""}>↻</button>
          </div>
        </header>

        ${renderProPreviewBanner()}
        ${renderPersonaBanner(ui.snapshot)}
        ${ui.showThemePicker ? renderThemePicker() : ""}
        ${mainBody}
      </main>
      ${isOffice ? renderRightInspector(ui.snapshot) : ""}
    </div>
    ${renderPalette()}
    ${renderBillingModal(ui.snapshot)}
  `;
  bindEvents();
  if (ui.paletteOpen) {
    const inp = document.getElementById("palette-input");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  }
}

function bindEvents() {
  document.querySelectorAll("[data-tab]").forEach((el) => {
    el.addEventListener("click", () => {
      ui.activeTab = el.getAttribute("data-tab");
      playSfx("click");
      render();
    });
  });

  document.querySelectorAll("[data-select-agent]").forEach((el) => {
    el.addEventListener("click", () => {
      ui.activeTab = "radar";
      selectAgent(el.getAttribute("data-select-agent"));
    });
  });

  document.querySelectorAll('[data-action="toggle-themes"]').forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.showThemePicker = !ui.showThemePicker;
      playSfx("click");
      render();
    });
  });

  document.querySelector('[data-action="toggle-pure"]')?.addEventListener("click", () => {
    ui.pureDiorama = !ui.pureDiorama;
    playSfx("click");
    render();
  });

  document.querySelector('[data-action="toggle-persona"]')?.addEventListener("click", () => {
    ui.showPersonaBar = !ui.showPersonaBar;
    playSfx("click");
    render();
  });

  document.querySelectorAll("[data-set-persona]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const persona = btn.getAttribute("data-set-persona");
      ui.persona = persona;
      ui.showPersonaBar = false;
      playSfx("theme");
      render();
      await callTool("app_set_persona", { persona, onboardingDone: true }, true);
      toast(tr(`Workspace preset: ${persona}`, `已切换工作台剧本：${persona}`), "success");
    });
  });

  document.querySelectorAll("[data-export-skill]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const skillId = btn.getAttribute("data-export-skill");
      const res = await callTool("app_export_skill_bundle", { skillId });
      if (res?.exportedBundle) {
        const jsonStr = JSON.stringify(res.exportedBundle, null, 2);
        try {
          await navigator.clipboard.writeText(jsonStr);
          toast(tr("Shareable Skill + UI JSON copied! Anyone can import it in 1 click.", "已复制可分享的 Skill + 像素表单 JSON 包！"), "success");
        } catch {
          toast(tr("Exported bundle ready", "已导出 Skill 分享包"), "info");
        }
      }
    });
  });

  document.querySelector('[data-action="toggle-lang"]')?.addEventListener("click", async () => {
    ui.lang = ui.lang === "en" ? "zh" : "en";
    playSfx("click");
    render();
    await callTool("app_set_lang", { lang: ui.lang }, true);
  });

  document.querySelector('[data-action="open-billing"]')?.addEventListener("click", () => {
    ui.showBillingModal = true;
    playSfx("click");
    render();
  });

  document.querySelector('[data-action="close-billing"]')?.addEventListener("click", () => {
    ui.showBillingModal = false;
    render();
  });

  document.getElementById("billing-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "billing-backdrop") {
      ui.showBillingModal = false;
      render();
    }
  });

  document.querySelectorAll("[data-demo-topup]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const planId = btn.getAttribute("data-demo-topup");
      const ok = await callTool("app_demo_topup", { planId });
      if (ok) {
        playSfx("theme");
        toast(tr(`Credits topped up (${planId.toUpperCase()})!`, `沙盒充值成功 (${planId.toUpperCase()})！`), "success");
      }
    });
  });

  document.querySelectorAll("[data-gw-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pid = btn.getAttribute("data-gw-preset");
      const pr = (ui.snapshot?.gateway?.presets || []).find((x) => x.id === pid);
      if (!pr) return;
      document.getElementById("gw-provider").value = pr.id;
      document.getElementById("gw-url").value = pr.baseUrl;
      document.getElementById("gw-fast").value = pr.fastModel;
      document.getElementById("gw-pro").value = pr.proModel;
      const keyInp = document.getElementById("gw-key");
      if (keyInp && pr.keyHint) keyInp.placeholder = pr.keyHint;
      document.querySelectorAll("[data-gw-preset]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      playSfx("click");
      toast(tr(`Preset loaded: ${pr.label} (${pr.proModel})`, `已填入 ${pr.label} 预设，粘贴 Key 保存即可使用`), "info");
    });
  });

  document.getElementById("form-save-gateway")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const provider = document.getElementById("gw-provider")?.value || "openrouter";
    const baseUrl = document.getElementById("gw-url").value.trim();
    const apiKey = document.getElementById("gw-key").value.trim();
    const fastModel = document.getElementById("gw-fast").value.trim();
    const proModel = document.getElementById("gw-pro").value.trim();
    const dailyCapCredits = Number(document.getElementById("gw-cap").value) || 200;
    const byokEnabled = Boolean(document.getElementById("gw-byok").checked);
    if (IS_STANDALONE_WEB && !ui.snapshot?.meta?.user) {
      const prev = loadGuestByok() || {};
      const nextKey = apiKey === "" ? "" : apiKey === "••••••••" ? prev.apiKey || "" : apiKey;
      saveGuestByok(
        nextKey
          ? { provider, baseUrl, apiKey: nextKey, fastModel, proModel, byokEnabled: byokEnabled || Boolean(nextKey) }
          : null
      );
    }
    await callTool("app_save_gateway", { provider, baseUrl, apiKey, fastModel, proModel });
    const ok = await callTool("app_update_billing_prefs", { dailyCapCredits, byokEnabled });
    if (ok) {
      toast(
        tr(
          IS_STANDALONE_WEB && !ui.snapshot?.meta?.user
            ? "BYOK key saved privately in your browser (cold-start safe!)"
            : "Encrypted gateway & billing settings saved",
          IS_STANDALONE_WEB && !ui.snapshot?.meta?.user
            ? "BYOK 密钥已安全存在你本机浏览器（永不因无服务器重启丢失）"
            : "加密网关与限额配置已保存"
        ),
        "success"
      );
    }
  });

  document.querySelector('[data-action="clear-runs"]')?.addEventListener("click", async () => {
    await callTool("app_clear_runs");
  });

  document.querySelectorAll("[data-copy-run]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-copy-run");
      const run = (ui.snapshot?.runs || []).find((r) => r.id === id);
      if (!run) return;
      try {
        await navigator.clipboard.writeText(run.output);
        toast(tr("Output copied!", "已复制结果"), "success");
      } catch {
        toast(tr("Copy failed", "请手动复制"), "warn");
      }
    });
  });

  document.querySelectorAll("[data-push-run-intel]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-push-run-intel");
      const run = (ui.snapshot?.runs || []).find((r) => r.id === id);
      if (!run) return;
      const ok = await callTool("publish_intel_item", {
        title: run.title,
        category: "ai_tech",
        urgency: "watch",
        source: `Fox Cloud (${run.model})`,
        summary: run.output.slice(0, 220),
      });
      if (ok) toast(tr("Saved to Intel Feed!", "已写入热点情报流"), "success");
    });
  });

  document.querySelectorAll("[data-download-run]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-download-run");
      const run = (ui.snapshot?.runs || []).find((r) => r.id === id);
      if (!run) return;
      const slug = String(run.title || "fox-output").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 42) || "fox-output";
      const md = `# ${run.title}\n\n- Model: ${run.model || "-"}\n- Generated: ${run.createdAt || ""}\n\n---\n\n${run.output || ""}\n`;
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${slug}.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      toast(tr(`Downloaded ${slug}.md`, `已下载 ${slug}.md`), "success");
    });
  });

  document.querySelectorAll("[data-task-run]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-task-run");
      const run = (ui.snapshot?.runs || []).find((r) => r.id === id);
      if (!run) return;
      const ok = await callTool("upsert_task", {
        title: String(run.title || "AI Output Follow-up").slice(0, 80),
        owner: "fox-cloud",
        status: "todo",
        priority: "P1",
        notes: String(run.output || "").slice(0, 500),
      });
      if (ok) toast(tr("Added to Kanban Tasks!", "已转为任务看板卡片"), "success");
    });
  });

  document.querySelectorAll("[data-copy-preset-link]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const slug = btn.getAttribute("data-copy-preset-link");
      const base = IS_STANDALONE_WEB ? `${location.origin}/app` : "https://foxlee.me/app";
      const shareUrl = `${base}?preset=${encodeURIComponent(slug)}&theme=${encodeURIComponent(ui.theme || "obsidian-studio")}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast(tr("Share link copied!", "直达分享链接已复制！"), "success");
      } catch {
        toast(shareUrl, "info");
      }
    });
  });

  document.querySelector('[data-action="toggle-sfx"]')?.addEventListener("click", () => {
    ui.sfxEnabled = !ui.sfxEnabled;
    if (ui.sfxEnabled) playSfx("theme");
    toast(ui.sfxEnabled ? "已开启 8-bit 交互音效" : "已静音", "info");
    render();
  });

  document.querySelector('[data-action="open-palette"]')?.addEventListener("click", () => {
    ui.paletteOpen = true;
    ui.paletteQuery = "";
    render();
  });

  document.getElementById("palette-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "palette-backdrop") {
      ui.paletteOpen = false;
      render();
    }
  });

  document.getElementById("palette-input")?.addEventListener("input", (e) => {
    ui.paletteQuery = e.target.value;
    render();
  });

  document.querySelectorAll("[data-palette-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-palette-idx"));
      const cmd = getPaletteCommands()[idx];
      ui.paletteOpen = false;
      ui.paletteQuery = "";
      if (cmd) cmd.run();
    });
  });

  document.querySelectorAll("[data-set-theme]").forEach((btn) => {
    btn.addEventListener("click", () => switchStudioTheme(btn.getAttribute("data-set-theme")));
  });

  document.querySelector('[data-action="refresh"]')?.addEventListener("click", () => {
    callTool("app_refresh_state").then(() => toast("中控台数据已同步", "success"));
  });

  document.querySelector('[data-action="toggle-auto"]')?.addEventListener("click", toggleAutoRefresh);

  document.getElementById("inp-composer-engine")?.addEventListener("change", (e) => {
    ui.composerEngine = e.target.value;
  });

  document.getElementById("inp-composer-model")?.addEventListener("change", (e) => {
    ui.composerModel = e.target.value;
  });

  document.getElementById("inp-composer-prompt")?.addEventListener("input", (e) => {
    ui.composerPrompt = e.target.value;
  });

  // Skill Deck & UI Wrapper events
  document.querySelector('[data-action="toggle-install-skill"]')?.addEventListener("click", () => {
    ui.showInstallSkill = !ui.showInstallSkill;
    playSfx("click");
    render();
  });

  document.querySelectorAll("[data-install-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.installMode = btn.getAttribute("data-install-mode");
      render();
    });
  });

  document.querySelectorAll("[data-install-preset]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pr = COMMUNITY_SKILL_PRESETS[Number(btn.getAttribute("data-install-preset"))];
      if (!pr) return;
      const res = await callTool("app_install_skill", {
        sourceType: "markdown",
        slug: pr.slug,
        markdown: pr.markdown,
        displayName: pr.displayName,
        icon: pr.icon,
        category: pr.category,
      });
      if (res?.installedSkill) {
        ui.selectedSkillId = res.installedSkill.id;
        ui.showInstallSkill = false;
        ui.editingWrapper = false;
        playSfx("theme");
        toast(`已安装「${pr.displayName}」并自动套上像素表单 UI！`, "success");
        render();
      }
    });
  });

  document.getElementById("form-install-skill")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      sourceType: ui.installMode,
      slug: document.getElementById("inst-slug")?.value.trim() || undefined,
      displayName: document.getElementById("inst-display")?.value.trim() || undefined,
      category: document.getElementById("inst-cat")?.value.trim() || undefined,
      url: document.getElementById("inst-url")?.value.trim() || undefined,
      localPath: document.getElementById("inst-local")?.value.trim() || undefined,
      markdown: document.getElementById("inst-md")?.value.trim() || undefined,
    };
    const res = await callTool("app_install_skill", payload);
    if (res?.installedSkill) {
      ui.selectedSkillId = res.installedSkill.id;
      ui.showInstallSkill = false;
      ui.editingWrapper = false;
      playSfx("theme");
      toast(`Skill「${res.installedSkill.slug}」安装成功，已自动生成像素 UI！`, "success");
      render();
    }
  });

  document.querySelectorAll("[data-skill-scope]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.skillScopeFilter = btn.getAttribute("data-skill-scope");
      render();
    });
  });

  document.getElementById("inp-skill-search")?.addEventListener("input", (e) => {
    ui.skillSearch = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const nextInp = document.getElementById("inp-skill-search");
    if (nextInp) {
      nextInp.focus();
      nextInp.setSelectionRange(pos, pos);
    }
  });

  document.querySelectorAll("[data-select-skill]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.selectedSkillId = btn.getAttribute("data-select-skill");
      ui.editingWrapper = false;
      ui.wrapperDraft = null;
      const sel = getSelectedSkill(ui.snapshot);
      if (sel?.ui?.defaultEngine) ui.skillRunEngine = sel.ui.defaultEngine;
      playSfx("click");
      render();
    });
  });

  document.querySelector('[data-action="toggle-edit-wrapper"]')?.addEventListener("click", () => {
    ui.editingWrapper = !ui.editingWrapper;
    ui.wrapperDraft = null;
    playSfx("click");
    render();
  });

  document.querySelectorAll("[data-del-user-skill]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const slug = btn.getAttribute("data-del-user-skill");
      const ok = await callTool("app_delete_user_skill", { slug });
      if (ok) {
        ui.selectedSkillId = "";
        toast(`已卸载用户 Skill: ${slug}`, "warn");
        render();
      }
    });
  });

  // Live form inputs inside Wrapped Skill Runner
  document.querySelectorAll("[data-skill-field]").forEach((el) => {
    const key = el.getAttribute("data-skill-field");
    const evt = el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evt, () => {
      const sel = getSelectedSkill(ui.snapshot);
      if (!sel) return;
      if (!ui.skillFormValues[sel.id]) ui.skillFormValues[sel.id] = {};
      ui.skillFormValues[sel.id][key] = el.type === "checkbox" ? String(el.checked) : el.value;
    });
  });

  document.getElementById("skill-run-engine")?.addEventListener("change", (e) => {
    ui.skillRunEngine = e.target.value;
  });

  document.getElementById("skill-run-model")?.addEventListener("change", (e) => {
    ui.skillRunModel = e.target.value;
  });

  document.getElementById("form-run-skill")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const sel = getSelectedSkill(ui.snapshot);
    if (!sel) return;
    const fields = sel.ui?.fields || [];
    const vals = ui.skillFormValues[sel.id] || {};
    const paramLines = fields
      .map((f) => {
        const v = vals[f.key] !== undefined ? vals[f.key] : f.defaultValue || "";
        return v ? `- ${f.label}: ${v}` : "";
      })
      .filter(Boolean)
      .join("\n");
    const prompt = `请先读取并严格遵循技能文件 ${sel.filePath}（Skill: ${sel.name}）的全部规范与流程，按以下图形化表单参数执行任务：\n${paramLines || "- 按默认标准执行"}`;
    dispatchAgent({
      title: `${sel.ui?.icon || "🧩"} ${sel.ui?.displayName || sel.name}`,
      role: "custom",
      engineId: ui.skillRunEngine || sel.ui?.defaultEngine || "antigravity",
      model: ui.skillRunModel,
      prompt,
      tags: ["skill", sel.slug],
    });
  });

  document.querySelector('[data-action="add-skill-wf"]')?.addEventListener("click", async () => {
    const sel = getSelectedSkill(ui.snapshot);
    const wfId = document.getElementById("skill-target-wf")?.value;
    if (!sel || !wfId) return;
    const ok = await callTool("app_add_skill_to_workflow", {
      workflowId: wfId,
      skillName: sel.ui?.displayName || sel.name,
      skillFilePath: sel.filePath,
      summary: sel.description || sel.snippet,
      engineId: ui.skillRunEngine || sel.ui?.defaultEngine || "antigravity",
    });
    if (ok) {
      ui.selectedWorkflowId = wfId;
      toast(`已将「${sel.ui?.displayName || sel.name}」加入像素工作流！`, "success");
    }
  });

  // Custom UI Wrapper Editor events
  document.querySelectorAll("[data-pick-icon]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!ui.wrapperDraft) return;
      ui.wrapperDraft.icon = btn.getAttribute("data-pick-icon");
      render();
    });
  });

  document.getElementById("wrap-name")?.addEventListener("input", (e) => {
    if (ui.wrapperDraft) ui.wrapperDraft.displayName = e.target.value;
  });
  document.getElementById("wrap-cat")?.addEventListener("input", (e) => {
    if (ui.wrapperDraft) ui.wrapperDraft.category = e.target.value;
  });
  document.getElementById("wrap-engine")?.addEventListener("change", (e) => {
    if (ui.wrapperDraft) ui.wrapperDraft.defaultEngine = e.target.value;
  });

  document.querySelector('[data-action="add-wrap-field"]')?.addEventListener("click", () => {
    if (!ui.wrapperDraft) return;
    ui.wrapperDraft.fields.push({
      key: `field_${ui.wrapperDraft.fields.length + 1}`,
      label: "新参数项",
      type: "text",
      placeholder: "输入内容…",
      options: [],
      defaultValue: "",
    });
    render();
  });

  document.querySelectorAll("[data-del-wrap-field]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!ui.wrapperDraft) return;
      const idx = Number(btn.getAttribute("data-del-wrap-field"));
      ui.wrapperDraft.fields.splice(idx, 1);
      render();
    });
  });

  document.querySelectorAll("[data-wf-idx]").forEach((el) => {
    const idx = Number(el.getAttribute("data-wf-idx"));
    const prop = el.getAttribute("data-wf-prop");
    const evt = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evt, () => {
      const f = ui.wrapperDraft?.fields?.[idx];
      if (!f) return;
      if (prop === "label") f.label = el.value;
      else if (prop === "type") {
        f.type = el.value;
        render();
      } else if (prop === "extra") {
        if (f.type === "select") {
          f.options = el.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
        } else {
          f.placeholder = el.value;
        }
      }
    });
  });

  document.getElementById("form-save-wrapper")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const sel = getSelectedSkill(ui.snapshot);
    if (!sel || !ui.wrapperDraft) return;
    const cleanFields = (ui.wrapperDraft.fields || [])
      .filter((f) => f.label && f.label.trim())
      .map((f, i) => ({
        key: f.key || `f_${i + 1}`,
        label: f.label.trim(),
        type: f.type || "text",
        placeholder: f.placeholder || "",
        options: f.type === "select" ? (f.options?.length ? f.options : ["默认"]) : undefined,
        defaultValue: f.defaultValue || "",
      }));
    const ok = await callTool("app_save_skill_wrapper", {
      skillId: sel.id,
      displayName: ui.wrapperDraft.displayName.trim() || sel.name,
      icon: ui.wrapperDraft.icon || "🧩",
      category: ui.wrapperDraft.category.trim() || "自定义技能",
      defaultEngine: ui.wrapperDraft.defaultEngine || "antigravity",
      fields: cleanFields,
    });
    if (ok) {
      ui.editingWrapper = false;
      ui.wrapperDraft = null;
      playSfx("theme");
      toast("Skill 像素套壳 UI 已保存！", "success");
      render();
    }
  });

  // Workflow Canvas events
  document.querySelectorAll("[data-select-wf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.selectedWorkflowId = btn.getAttribute("data-select-wf");
      const wf = (ui.snapshot?.workflows || []).find((w) => w.id === ui.selectedWorkflowId);
      ui.selectedStepId = wf?.steps?.[0]?.id || "";
      playSfx("click");
      render();
    });
  });

  document.querySelectorAll("[data-select-step]").forEach((el) => {
    el.addEventListener("click", () => {
      ui.selectedStepId = el.getAttribute("data-select-step");
      playSfx("click");
      render();
    });
  });

  document.querySelectorAll("[data-run-wf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wfId = btn.getAttribute("data-run-wf");
      const dryRun = btn.getAttribute("data-dry") === "1";
      runEntireWorkflow(wfId, dryRun);
    });
  });

  document.querySelector("[data-run-single-step]")?.addEventListener("click", async (e) => {
    const stepId = e.currentTarget.getAttribute("data-run-single-step");
    ui.runningStepId = stepId;
    ui.wfRunning = true;
    render();
    const res = await callTool("app_run_workflow_step", {
      workflowId: ui.selectedWorkflowId,
      stepId,
      dryRun: false,
    }, true);
    ui.runningStepId = null;
    ui.wfRunning = false;
    const sr = res?.workflowStepResult;
    toast(sr?.ok ? `节点执行成功 (${sr.latencyMs}ms)` : `执行失败：${sr?.output || "请检查引擎配置"}`, sr?.ok ? "success" : "danger");
    render();
  });

  document.getElementById("form-wf-step")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await callTool("app_update_workflow_step", {
      workflowId: ui.selectedWorkflowId,
      stepId: ui.selectedStepId,
      engineId: document.getElementById("wf-step-engine").value,
      title: document.getElementById("wf-step-title").value.trim(),
      summary: document.getElementById("wf-step-summary").value.trim(),
      prompt: document.getElementById("wf-step-prompt").value.trim(),
    });
    if (ok) toast("工作流节点已保存", "success");
  });

  // Engine Hub events
  document.querySelector('[data-action="autodetect-gateways"]')?.addEventListener("click", async () => {
    const res = await callTool("app_autodetect_gateways");
    const ar = res?.autodetectResult;
    if (ar) {
      if (ar.clawConfigPath) ui.detectedClawPath = ar.clawConfigPath;
      const msg = ar.findings?.length
        ? ar.findings.join("；")
        : "未检测到默认路径的本地 MyClaw/Hermes，可点「+ 添加实例」直接填写地址。";
      toast(msg, ar.findings?.length ? "success" : "info");
      render();
    }
  });

  document.querySelector('[data-action="toggle-add-engine"]')?.addEventListener("click", () => {
    ui.showAddEngine = !ui.showAddEngine;
    playSfx("click");
    render();
  });

  document.getElementById("form-add-engine")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const kind = document.getElementById("new-eng-kind").value;
    const agentVal = document.getElementById("new-eng-agent").value.trim() || "main";
    const ok = await callTool("app_add_engine", {
      name: document.getElementById("new-eng-name").value.trim(),
      kind,
      endpoint: document.getElementById("new-eng-url").value.trim(),
      token: document.getElementById("new-eng-token").value.trim() || undefined,
      agentId: kind === "hermes" ? undefined : agentVal,
      model: kind === "hermes" ? agentVal : undefined,
    });
    if (ok) {
      ui.showAddEngine = false;
      playSfx("theme");
      toast("新引擎实例已添加，可在 AI Office 与工作流中直接选择！", "success");
      render();
    }
  });

  document.querySelectorAll("[data-del-engine]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await callTool("app_delete_engine", { engineId: btn.getAttribute("data-del-engine") });
      toast("已移除自定义引擎实例", "info");
    });
  });

  document.getElementById("form-link-claw")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const configPath = document.getElementById("inp-claw-cfg-path").value.trim();
    if (!configPath) return;
    const res = await callTool("app_link_claw_mcp", { configPath });
    if (res?.linkedClawPath) {
      playSfx("theme");
      toast(`已安全写入 MCP 配置（已备份 .bak）: ${res.linkedClawPath}`, "success");
    }
  });

  document.querySelectorAll("[data-engine-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const engineId = form.getAttribute("data-engine-form");
      const fd = new FormData(form);
      const ok = await callTool("app_save_engine", {
        engineId,
        endpoint: fd.get("endpoint") !== null ? String(fd.get("endpoint")) : undefined,
        token: fd.get("token") !== null ? String(fd.get("token")) : undefined,
        agentId: fd.get("agentId") !== null ? String(fd.get("agentId")) : undefined,
        model: fd.get("model") !== null ? String(fd.get("model")) : undefined,
        enabled: true,
      });
      if (ok) toast("网关配置已保存", "success");
    });
  });

  document.querySelectorAll("[data-test-engine]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const engineId = btn.getAttribute("data-test-engine");
      const res = await callTool("app_test_engine", { engineId });
      const tr = res?.engineTestResult;
      if (tr) toast(tr.detail, tr.ok ? "success" : "warn");
    });
  });

  document.querySelectorAll("[data-copy-snippet]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.getAttribute("data-copy-snippet");
      const text = document.getElementById(`snippet-${id}`)?.textContent || "";
      try {
        await navigator.clipboard.writeText(text);
        toast(`已复制 ${id} 反向接入配置`, "success");
      } catch {
        toast("请手动选中代码块复制", "warn");
      }
    });
  });

  document.querySelector('[data-action="save-draft"]')?.addEventListener("click", async () => {
    const ag = getSelectedAgent();
    if (!ui.composerPrompt.trim()) {
      toast("草稿内容不能为空", "warn");
      return;
    }
    const ok = await callTool("app_save_draft", {
      agentId: ag.id,
      agentName: ag.name,
      model: ui.composerModel,
      prompt: ui.composerPrompt.trim(),
    });
    if (ok) toast("已保存到「对话草稿」", "success");
  });

  document.querySelectorAll("[data-load-draft]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-load-draft");
      const draft = (ui.snapshot?.drafts || []).find((d) => d.id === id);
      if (!draft) return;
      ui.selectedAgentId = TEAM_AGENTS.some((a) => a.id === draft.agentId) ? draft.agentId : "intel";
      ui.composerModel = draft.model || "flash";
      ui.composerPrompt = draft.prompt;
      ui.activeTab = "radar";
      toast("已载入草稿到 AI Office 编辑器", "success");
      render();
    });
  });

  document.querySelectorAll("[data-del-draft]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await callTool("app_delete_draft", { draftId: btn.getAttribute("data-del-draft") });
    });
  });

  document.querySelector('[data-action="submit-composer"]')?.addEventListener("click", () => {
    const ag = getSelectedAgent();
    if (!ui.composerPrompt.trim()) {
      toast("请填写派发指令", "warn");
      return;
    }
    dispatchAgent({
      title: `${ag.name} · ${ag.cn}`,
      role: ag.role,
      engineId: ui.composerEngine,
      model: ui.composerModel,
      prompt: ui.composerPrompt.trim(),
      tags: [ag.id],
    });
  });

  document.querySelectorAll("[data-starter-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ag = getSelectedAgent();
      const idx = Number(btn.getAttribute("data-starter-idx"));
      const st = ag.starters[idx];
      if (!st) return;
      ui.composerPrompt = st.prompt;
      playSfx("click");
      render();
      toast(`已填入「${st.label}」指令`, "info");
    });
  });

  document.querySelector('[data-action="quick-dispatch-inspector"]')?.addEventListener("click", () => {
    const ag = getSelectedAgent();
    dispatchAgent({
      title: `${ag.name} · ${ag.cn}`,
      role: ag.role,
      model: ui.composerModel,
      prompt: (ui.composerPrompt || ag.starters[0].prompt).trim(),
      tags: [ag.id],
    });
  });

  document.querySelector('[data-action="copy-fallback"]')?.addEventListener("click", async () => {
    if (!ui.lastFallbackPrompt?.prompt) return;
    try {
      await navigator.clipboard.writeText(ui.lastFallbackPrompt.prompt);
      toast("已复制派发指令", "success");
    } catch {
      toast("请手动选中复制", "warn");
    }
  });

  // Supervisor
  document.getElementById("form-add-repo")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("inp-repo-name").value.trim();
    const repoPath = document.getElementById("inp-repo-path").value.trim();
    if (!repoPath) return;
    const ok = await callTool("app_add_repo", { name: name || undefined, repoPath });
    if (ok) toast("仓库已添加并完成 Git 扫描", "success");
  });

  document.querySelectorAll("[data-scan-repo]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const ok = await callTool("app_scan_git", { repoId: btn.getAttribute("data-scan-repo") });
      if (ok) toast("Git 状态已刷新", "success");
    });
  });

  document.querySelectorAll("[data-remove-repo]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await callTool("app_remove_repo", { repoId: btn.getAttribute("data-remove-repo") });
    });
  });

  document.querySelectorAll("[data-supervise-repo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const repoPath = btn.getAttribute("data-supervise-repo");
      const repoName = btn.getAttribute("data-repo-name");
      dispatchAgent({
        title: `监工审查 · ${repoName}`,
        role: "supervisor",
        model: "pro",
        prompt: `你是「开发监工 Agent」。请检查仓库 ${repoPath} 的 git status、git diff 和近期提交，运行核心测试，然后调用 record_supervisor_review 将审查结论写入中控台。`,
        tags: ["supervisor", repoName],
      });
    });
  });

  document.querySelector('[data-action="toggle-manual-review"]')?.addEventListener("click", () => {
    ui.showManualReview = !ui.showManualReview;
    render();
  });

  document.getElementById("form-manual-review")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const issuesRaw = document.getElementById("rev-issues").value.trim();
    const issues = issuesRaw ? issuesRaw.split(/[;；]/).map((s) => s.trim()).filter(Boolean) : [];
    const ok = await callTool("record_supervisor_review", {
      agentName: document.getElementById("rev-agent").value.trim(),
      status: document.getElementById("rev-status").value,
      branch: document.getElementById("rev-branch").value.trim() || undefined,
      testSummary: document.getElementById("rev-test").value.trim() || undefined,
      summary: document.getElementById("rev-summary").value.trim(),
      issues,
    });
    if (ok) {
      ui.showManualReview = false;
      toast("已写入监工审查日志", "success");
      render();
    }
  });

  // Kanban
  document.querySelector('[data-action="toggle-new-task"]')?.addEventListener("click", () => {
    ui.showNewTask = !ui.showNewTask;
    render();
  });

  document.getElementById("form-new-task")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await callTool("upsert_task", {
      title: document.getElementById("task-title").value.trim(),
      assignee: document.getElementById("task-assignee").value.trim() || "Frontend",
      priority: document.getElementById("task-priority").value,
      role: document.getElementById("task-role").value,
      repoPath: document.getElementById("task-repo").value.trim() || undefined,
      description: document.getElementById("task-desc").value.trim() || undefined,
      status: "todo",
    });
    if (ok) {
      ui.showNewTask = false;
      toast("任务卡已创建", "success");
      render();
    }
  });

  document.querySelectorAll("[data-move-task]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await callTool("upsert_task", { id: btn.getAttribute("data-move-task"), status: btn.getAttribute("data-to") });
    });
  });

  document.querySelectorAll("[data-del-task]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await callTool("app_delete_task", { taskId: btn.getAttribute("data-del-task") });
    });
  });

  document.querySelectorAll("[data-start-reject]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.rejectingTaskId = btn.getAttribute("data-start-reject");
      render();
    });
  });

  document.querySelectorAll("[data-cancel-reject]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.rejectingTaskId = null;
      render();
    });
  });

  document.querySelectorAll("[data-confirm-reject]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const taskId = btn.getAttribute("data-confirm-reject");
      const reason = document.getElementById(`reject-reason-${taskId}`)?.value.trim();
      if (!reason) {
        toast("请填写打回原因", "warn");
        return;
      }
      const ok = await callTool("app_reject_task", { taskId, reason });
      if (ok) {
        ui.rejectingTaskId = null;
        toast("已打回并写入监工日志", "warn");
        render();
      }
    });
  });

  document.querySelectorAll("[data-dispatch-task]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const taskId = btn.getAttribute("data-dispatch-task");
      const kind = btn.getAttribute("data-dispatch-kind");
      const task = (ui.snapshot?.tasks || []).find((t) => t.id === taskId);
      if (!task) return;
      const prompt =
        kind === "supervisor"
          ? `你是「开发监工 Agent」，请验收任务「${task.title}」（仓库：${task.repoPath || "当前工作区"}）。完成后调用 record_supervisor_review 并更新任务状态。`
          : `你是「开发执行 Agent」，请完成任务「${task.title}」（仓库：${task.repoPath || "当前工作区"}）。要求：${task.description || "高质量实现并自测"}。完成后调用 upsert_task(id="${task.id}", status="review")。`;
      dispatchAgent({
        title: `${kind === "supervisor" ? "监工验收" : "开发执行"} · ${task.title}`,
        role: kind === "supervisor" ? "supervisor" : "dev",
        model: "pro",
        prompt,
        taskId,
      });
    });
  });

  // Intel
  document.querySelectorAll("[data-intel-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.intelFilter = btn.getAttribute("data-intel-filter");
      render();
    });
  });

  document.querySelector('[data-action="refresh-feeds"]')?.addEventListener("click", async () => {
    const res = await callTool("app_refresh_feeds", { category: ui.intelFilter });
    const fr = res?.feedRefreshResult;
    if (fr) {
      const dedupText = typeof fr.dedupSkipped === "number" ? ` · 去重 ${fr.dedupSkipped}` : "";
      const hotText = typeof fr.hotCount === "number" ? ` · 高热 ${fr.hotCount}` : "";
      toast(`扫描 ${fr.checkedSources} 源 · 新增 ${fr.addedCount} 条${hotText}${dedupText}`, fr.addedCount > 0 ? "success" : "info");
    }
  });

  document.querySelector('[data-action="dispatch-intel-agent"]')?.addEventListener("click", () => {
    dispatchAgent({
      title: `热点收集 · ${ui.intelFilter}`,
      role: "collector",
      model: "flash",
      prompt: TEAM_AGENTS[0].starters[0].prompt,
      tags: ["intel", ui.intelFilter],
    });
  });

  document.querySelector('[data-action="toggle-add-intel"]')?.addEventListener("click", () => {
    ui.showAddIntel = !ui.showAddIntel;
    render();
  });

  document.getElementById("form-add-intel")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await callTool("publish_intel_item", {
      title: document.getElementById("intel-title").value.trim(),
      category: document.getElementById("intel-cat").value,
      urgency: document.getElementById("intel-urg").value,
      source: document.getElementById("intel-source").value.trim() || "手动录入",
      url: document.getElementById("intel-url").value.trim() || undefined,
      summary: document.getElementById("intel-summary").value.trim() || undefined,
    });
    if (ok) {
      ui.showAddIntel = false;
      toast("情报已发布", "success");
      render();
    }
  });

  document.querySelectorAll("[data-del-intel]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await callTool("app_delete_intel", { intelId: btn.getAttribute("data-del-intel") });
    });
  });

  document.querySelectorAll("[data-open-url]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const planId = btn.getAttribute("data-checkout-plan");
      if (planId) trackFunnel("checkout_click", { planId });
      openExternalUrl(btn.getAttribute("data-open-url"));
    });
  });

  document.querySelector('[data-action="toggle-add-source"]')?.addEventListener("click", () => {
    ui.showAddSource = !ui.showAddSource;
    render();
  });

  document.getElementById("form-add-source")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await callTool("app_add_source", {
      name: document.getElementById("src-name").value.trim(),
      category: document.getElementById("src-cat").value,
      url: document.getElementById("src-url").value.trim(),
    });
    if (ok) {
      ui.showAddSource = false;
      toast("自定义源已添加", "success");
      render();
    }
  });

  document.querySelectorAll("[data-toggle-source]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await callTool("app_toggle_source", { sourceId: btn.getAttribute("data-toggle-source") });
    });
  });

  document.querySelectorAll("[data-del-source]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await callTool("app_delete_source", { sourceId: btn.getAttribute("data-del-source") });
    });
  });

  document.querySelector('[data-action="toggle-add-schedule"]')?.addEventListener("click", () => {
    ui.showAddSchedule = !ui.showAddSchedule;
    render();
  });

  document.querySelectorAll("[data-sched-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = btn.getAttribute("data-sched-preset");
      if (p === "intel1h") {
        document.getElementById("sched-slug").value = "hourly-hot-intel";
        document.getElementById("sched-name").value = "多渠道热点每小时定时采集流";
        document.getElementById("sched-cron").value = "0 * * * *";
        document.getElementById("sched-prompt").value =
          "你是热点情报收集 Agent。请运行多渠道采集脚本收集 AI 开源、社媒热搜、财经快讯与竞品 RSS 最新动态，执行 URL 归一化与标题相似度去重，并将高热条目推送到 Agent 中控台。";
      } else if (p === "intel30") {
        document.getElementById("sched-slug").value = "hot-intel-30m";
        document.getElementById("sched-name").value = "每 30 分钟热点情报收集";
        document.getElementById("sched-cron").value = "*/30 * * * *";
        document.getElementById("sched-prompt").value = TEAM_AGENTS[0].starters[0].prompt;
      } else if (p === "daily9") {
        document.getElementById("sched-slug").value = "morning-intel-brief";
        document.getElementById("sched-name").value = "每日 09:00 全领域热点早报";
        document.getElementById("sched-cron").value = "0 9 * * *";
        document.getElementById("sched-prompt").value = TEAM_AGENTS[0].starters[0].prompt;
      } else if (p === "sup2h") {
        document.getElementById("sched-slug").value = "dev-supervisor-2h";
        document.getElementById("sched-name").value = "每 2 小时开发监工自动巡检";
        document.getElementById("sched-cron").value = "0 */2 * * *";
        document.getElementById("sched-prompt").value = TEAM_AGENTS[1].starters[0].prompt;
      }
    });
  });

  document.getElementById("form-add-schedule")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await callTool("app_create_schedule", {
      slug: document.getElementById("sched-slug").value.trim(),
      displayName: document.getElementById("sched-name").value.trim(),
      cron: document.getElementById("sched-cron").value.trim(),
      timezone: ui.snapshot?.meta?.timezone,
      prompt: document.getElementById("sched-prompt").value.trim(),
    });
    if (res?.scheduleCreated) {
      ui.showAddSchedule = false;
      toast(`已生成定时任务「${res.scheduleCreated.displayName}」，请在 Scheduled Tasks 启用`, "success");
      render();
    }
  });
}

// Global Keyboard Shortcuts (Ctrl+K / ⌘K palette, ESC close, 1-5 instant theme swap)
window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    ui.paletteOpen = !ui.paletteOpen;
    ui.paletteQuery = "";
    render();
    return;
  }
  if (e.key === "Escape" && ui.paletteOpen) {
    ui.paletteOpen = false;
    render();
    return;
  }
  const tag = (e.target?.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return;
  if (!e.ctrlKey && !e.metaKey && !e.altKey) {
    const match = THEMES.find((t) => t.key === e.key);
    if (match) {
      switchStudioTheme(match.id);
    }
  }
});

// ---------------------------------------------------------------------------
// MCP Apps Lifecycle
// ---------------------------------------------------------------------------
app.ontoolinput = (params) => {
  const tab = params?.arguments?.tab;
  if (tab && ["radar", "skills", "workflow", "engines", "drafts", "supervisor", "kanban", "intel"].includes(tab)) {
    ui.activeTab = tab;
  }
};

app.ontoolresult = (result) => {
  if (result?.structuredContent) {
    ui.snapshot = result.structuredContent;
    if (result.structuredContent.meta?.theme) {
      applyStudioTheme(result.structuredContent.meta.theme);
    }
    if (result.structuredContent.meta?.lang) {
      ui.lang = result.structuredContent.meta.lang;
    }
    if (result.structuredContent.initialTab) {
      ui.activeTab = result.structuredContent.initialTab;
    }
    render();
  }
};

app.onhostcontextchanged = (ctx) => {
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

async function applyUrlDeepLinks() {
  if (!IS_STANDALONE_WEB) return;
  try {
    const params = new URLSearchParams(location.search);
    const themeParam = params.get("theme");
    const tabParam = params.get("tab");
    const presetParam = params.get("preset");
    const billingParam = params.get("billing");

    if (themeParam && THEMES.some((t) => t.id === themeParam)) {
      switchStudioTheme(themeParam);
    }
    if (tabParam && ["radar", "skills", "workflow", "engines", "drafts", "supervisor", "kanban", "intel"].includes(tabParam)) {
      ui.activeTab = tabParam;
    }
    if (billingParam === "1" || billingParam === "true") {
      ui.showBillingModal = true;
    }
    if (presetParam) {
      const pr = COMMUNITY_SKILL_PRESETS.find((p) => p.slug === presetParam);
      if (pr) {
        ui.activeTab = "skills";
        const existing = (ui.snapshot?.skills || []).find((s) => s.slug === pr.slug || s.id === pr.slug);
        if (existing) {
          ui.selectedSkillId = existing.id;
        } else {
          const res = await callTool("app_install_skill", {
            sourceType: "markdown",
            slug: pr.slug,
            markdown: pr.markdown,
            displayName: pr.displayName,
            icon: pr.icon,
            category: pr.category,
          }, true);
          if (res?.installedSkill) {
            ui.selectedSkillId = res.installedSkill.id;
          }
        }
        toast(tr(`Loaded skill app: ${pr.displayName}`, `已直达技能应用：${pr.displayName}`), "success");
      }
    }
  } catch {
    // ignore malformed query strings
  }
}

async function boot() {
  if (IS_STANDALONE_WEB) {
    try {
      await callTool("app_refresh_state", {}, true);
      await applyUrlDeepLinks();
      render();
    } catch (err) {
      const root = document.getElementById("root");
      if (root) {
        root.innerHTML = `<div class="loading-screen"><div style="color:var(--red)">Failed to reach Web SaaS server: ${esc(err?.message || err)}</div></div>`;
      }
    }
    return;
  }

  try {
    await app.connect();
    const ctx = app.getHostContext?.();
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    setTimeout(() => {
      if (!ui.snapshot) {
        callTool("app_refresh_state", {}, true).then(() => render());
      }
    }, 350);
  } catch (err) {
    const root = document.getElementById("root");
    if (root) {
      root.innerHTML = `<div class="loading-screen"><div style="color:var(--red)">连接宿主失败：${esc(err?.message || err)}</div></div>`;
    }
  }
}

boot();
