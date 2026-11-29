import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from "@modelcontextprotocol/ext-apps";

const app = new App({ name: "Agent Command Center", version: "1.1.0" }, {});

// ---------------------------------------------------------------------------
// 8-bit Crisp Pixel SVG Sprites (zero external assets, CSP-safe)
// ---------------------------------------------------------------------------
const PIXEL_ICONS = {
  radar: (sz = 20) => `<svg class="px-ico" width="${sz}" height="${sz}" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="5" y="2" width="6" height="1" fill="var(--px-accent)"/>
    <rect x="5" y="13" width="6" height="1" fill="var(--px-accent)"/>
    <rect x="2" y="5" width="1" height="6" fill="var(--px-accent)"/>
    <rect x="13" y="5" width="1" height="6" fill="var(--px-accent)"/>
    <rect x="3" y="3" width="2" height="2" fill="var(--px-accent)"/>
    <rect x="11" y="3" width="2" height="2" fill="var(--px-accent)"/>
    <rect x="3" y="11" width="2" height="2" fill="var(--px-accent)"/>
    <rect x="11" y="11" width="2" height="2" fill="var(--px-accent)"/>
    <rect x="7" y="7" width="2" height="2" fill="var(--px-accent)"/>
    <rect x="9" y="6" width="1" height="1" fill="var(--px-green)"/>
    <rect x="10" y="5" width="2" height="2" fill="var(--px-green)"/>
    <rect x="4" y="9" width="2" height="2" fill="var(--px-amber)"/>
  </svg>`,

  collector: (sz = 24) => `<svg class="px-ico" width="${sz}" height="${sz}" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="7" y="1" width="2" height="2" fill="var(--px-red)"/>
    <rect x="4" y="3" width="8" height="2" fill="var(--px-amber)"/>
    <rect x="3" y="5" width="10" height="6" fill="var(--px-accent)"/>
    <rect x="5" y="7" width="2" height="2" fill="#0b101d"/>
    <rect x="9" y="7" width="2" height="2" fill="#0b101d"/>
    <rect x="6" y="10" width="4" height="1" fill="#0b101d"/>
    <rect x="4" y="11" width="8" height="3" fill="var(--px-amber)"/>
    <rect x="4" y="14" width="3" height="2" fill="var(--px-ink)"/>
    <rect x="9" y="14" width="3" height="2" fill="var(--px-ink)"/>
  </svg>`,

  supervisor: (sz = 24) => `<svg class="px-ico" width="${sz}" height="${sz}" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="3" y="2" width="10" height="2" fill="var(--px-red)"/>
    <rect x="4" y="4" width="8" height="1" fill="var(--px-amber)"/>
    <rect x="3" y="5" width="10" height="6" fill="var(--px-purple)"/>
    <rect x="4" y="7" width="8" height="2" fill="#0b101d"/>
    <rect x="5" y="7" width="2" height="2" fill="var(--px-red)"/>
    <rect x="9" y="7" width="2" height="2" fill="var(--px-red)"/>
    <rect x="4" y="11" width="8" height="3" fill="var(--px-ink-dim)"/>
    <rect x="4" y="14" width="3" height="2" fill="var(--px-ink)"/>
    <rect x="9" y="14" width="3" height="2" fill="var(--px-ink)"/>
  </svg>`,

  dev: (sz = 24) => `<svg class="px-ico" width="${sz}" height="${sz}" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="4" y="2" width="8" height="2" fill="var(--px-green)"/>
    <rect x="3" y="4" width="10" height="7" fill="var(--px-green)"/>
    <rect x="5" y="6" width="2" height="2" fill="#0b101d"/>
    <rect x="9" y="6" width="2" height="2" fill="#0b101d"/>
    <rect x="6" y="9" width="4" height="1" fill="#0b101d"/>
    <rect x="2" y="11" width="12" height="3" fill="var(--px-accent)"/>
    <rect x="4" y="14" width="3" height="2" fill="var(--px-ink)"/>
    <rect x="9" y="14" width="3" height="2" fill="var(--px-ink)"/>
  </svg>`,

  flame: (sz = 16) => `<svg class="px-ico" width="${sz}" height="${sz}" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="7" y="1" width="2" height="2" fill="var(--px-red)"/>
    <rect x="6" y="3" width="4" height="2" fill="var(--px-red)"/>
    <rect x="4" y="5" width="8" height="4" fill="var(--px-red)"/>
    <rect x="3" y="8" width="10" height="5" fill="var(--px-amber)"/>
    <rect x="6" y="8" width="4" height="4" fill="#fff7b2"/>
    <rect x="5" y="13" width="6" height="2" fill="var(--px-amber)"/>
  </svg>`,

  eye: (sz = 16) => `<svg class="px-ico" width="${sz}" height="${sz}" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="4" y="4" width="8" height="2" fill="var(--px-amber)"/>
    <rect x="2" y="6" width="12" height="4" fill="var(--px-amber)"/>
    <rect x="4" y="10" width="8" height="2" fill="var(--px-amber)"/>
    <rect x="6" y="6" width="4" height="4" fill="#0b101d"/>
    <rect x="7" y="7" width="2" height="2" fill="var(--px-red)"/>
  </svg>`,

  quest: (sz = 16) => `<svg class="px-ico" width="${sz}" height="${sz}" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="3" y="2" width="10" height="12" fill="var(--px-accent)"/>
    <rect x="5" y="1" width="6" height="2" fill="var(--px-amber)"/>
    <rect x="5" y="5" width="6" height="2" fill="#0b101d"/>
    <rect x="5" y="8" width="6" height="2" fill="#0b101d"/>
    <rect x="5" y="11" width="4" height="2" fill="#0b101d"/>
  </svg>`,

  clock: (sz = 16) => `<svg class="px-ico" width="${sz}" height="${sz}" viewBox="0 0 16 16" shape-rendering="crispEdges">
    <rect x="4" y="2" width="8" height="2" fill="var(--px-green)"/>
    <rect x="4" y="12" width="8" height="2" fill="var(--px-green)"/>
    <rect x="2" y="4" width="2" height="8" fill="var(--px-green)"/>
    <rect x="12" y="4" width="2" height="8" fill="var(--px-green)"/>
    <rect x="7" y="4" width="2" height="5" fill="var(--px-amber)"/>
    <rect x="9" y="7" width="3" height="2" fill="var(--px-amber)"/>
  </svg>`,
};

const CATEGORY_META = {
  ai_tech: { label: "AI/科技开源", tag: "AI", cls: "badge-info" },
  social_trend: { label: "社媒/流量热搜", tag: "HOT", cls: "badge-warn" },
  finance: { label: "财经/金融异动", tag: "FIN", cls: "badge-success" },
  competitor: { label: "竞品/网站追踪", tag: "RIVAL", cls: "badge-muted" },
};

const URGENCY_META = {
  hot: { label: "★ 高热异动", cls: "badge-danger" },
  watch: { label: "▲ 重点关注", cls: "badge-warn" },
  normal: { label: "■ 常规追踪", cls: "badge-muted" },
};

const KANBAN_COLS = [
  { key: "todo", label: "待分配", code: "LV.1" },
  { key: "in_progress", label: "开发中", code: "LV.2" },
  { key: "review", label: "监工验收", code: "BOSS" },
  { key: "done", label: "已完成", code: "CLEAR" },
];

const ui = {
  snapshot: null,
  activeTab: "radar",
  busy: false,
  autoRefresh: false,
  autoTimer: null,
  dispatchRole: "collector",
  dispatchCategory: "all",
  dispatchModel: "flash",
  dispatchTitle: "实时热点情报收集任务",
  dispatchPrompt: "",
  dispatchRepo: "",
  lastFallbackPrompt: null,
  showManualReview: false,
  showNewTask: false,
  rejectingTaskId: null,
  intelFilter: "all",
  showAddIntel: false,
  showAddSource: false,
  showAddSchedule: false,
};

function esc(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
  el.textContent = `[SYS] ${msg}`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function defaultDispatchPreset(role, category = "all", repo = "") {
  if (role === "collector") {
    const catLabel =
      category === "all"
        ? "AI/科技开源、社媒/流量热搜、财经/金融异动、竞品动态全部 4 大领域"
        : CATEGORY_META[category]?.label || category;
    return {
      title: `热点情报收集 · ${category === "all" ? "全领域" : CATEGORY_META[category]?.label}`,
      model: "flash",
      prompt: `你现在是「热点情报收集 Agent」。请检索最近 24 小时内【${catLabel}】最具即时性和业务价值的热点与异动（5~8 条），去重并提炼每条的核心影响，然后逐条调用 MCP 工具 publish_intel_item 写入 Agent 中控台，最后给我输出一份 3 句话总览。`,
    };
  }
  if (role === "supervisor") {
    const target = repo || "<请替换为你的项目目录>";
    return {
      title: `开发监工巡检 · ${repo ? repo.split(/[\\/]/).pop() : "当前仓库"}`,
      model: "pro",
      prompt: `你现在是「开发监工 Agent」。请检查仓库 ${target} 的当前 git status、git diff 和近期提交，运行核心测试/构建检查，评估是否存在 Bug、边界遗漏或偏离需求，然后调用 MCP 工具 record_supervisor_review 将审查结论（pass/reject/warn、测试摘要与问题清单）写入中控台。`,
    };
  }
  if (role === "dev") {
    const target = repo || "<请替换为你的项目目录>";
    return {
      title: `开发执行任务 · ${repo ? repo.split(/[\\/]/).pop() : "新功能"}`,
      model: "pro",
      prompt: `你现在是「开发执行 Agent」，负责在仓库 ${target} 中完成以下开发需求：\n1. \n完成后运行测试，并调用 MCP 工具 upsert_task 将对应任务状态更新为 review，等待监工 Agent 验收。`,
    };
  }
  return {
    title: "自定义多 Agent 任务",
    model: "flash",
    prompt: "请执行以下任务，并将关键结果汇总回报：",
  };
}

function initDefaultPreset() {
  const p = defaultDispatchPreset(ui.dispatchRole, ui.dispatchCategory, ui.dispatchRepo);
  ui.dispatchTitle = p.title;
  ui.dispatchModel = p.model;
  ui.dispatchPrompt = p.prompt;
}
initDefaultPreset();

async function callTool(name, args = {}, silent = false) {
  if (!silent) {
    ui.busy = true;
    render();
  }
  try {
    const res = await app.callServerTool({ name, arguments: args });
    if (res?.isError) {
      toast(res.content?.[0]?.text || "操作失败", "danger");
      return null;
    }
    if (res?.structuredContent) {
      ui.snapshot = res.structuredContent;
    }
    return res?.structuredContent || null;
  } catch (err) {
    toast(err?.message || "调用失败", "danger");
    return null;
  } finally {
    if (!silent) {
      ui.busy = false;
      render();
    }
  }
}

async function dispatchAgent({ title, role, model, prompt, tags = [], taskId }) {
  const data = await callTool("app_dispatch_agent", {
    title,
    role,
    model,
    prompt,
    tags,
    taskId,
  });
  const dr = data?.dispatchResult;
  if (!dr) return;

  if (dr.ok) {
    ui.lastFallbackPrompt = null;
    toast(`已后台出动 Agent「${title}」`, "success");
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
      toast(`已通过宿主出动 Agent「${title}」`, "success");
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
    toast("AUTO-SCAN 10s 已开启", "success");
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

// ---------------------------------------------------------------------------
// Renderers (Pixel-Art Command Center)
// ---------------------------------------------------------------------------
function renderHeader(snap) {
  const live = snap.meta?.liveApiConnected;
  return `
    <header class="topbar">
      <div class="brand">
        <div class="brand-icon">${PIXEL_ICONS.radar(22)}</div>
        <div>
          <div class="brand-title">
            <span>AGENT 指挥中控台</span>
            <span class="ver-tag">8-BIT HQ</span>
          </div>
          <div class="brand-sub">
            <span class="status-dot ${live ? "live" : "local"}"></span>
            <span>${live ? "ONLINE · 直连 ANTIGRAVITY 引擎" : "LOCAL · 持久化指挥模式"}</span>
            <span>|</span>
            <span>SYNC ${fmtTime(snap.meta?.updatedAt)}</span>
          </div>
        </div>
      </div>
      <div class="topbar-actions">
        <button class="btn ${ui.autoRefresh ? "btn-success" : ""}" data-action="toggle-auto">
          ${ui.autoRefresh ? "[●] 10s 自动扫描" : "[ ] 自动扫描"}
        </button>
        <button class="btn" data-action="refresh" ${ui.busy ? "disabled" : ""}>
          [↻] 刷新状态
        </button>
      </div>
    </header>
  `;
}

function renderPixelStage(snap) {
  const k = snap.kpis || {};
  const running = k.runningAgents || 0;
  const inDev = (snap.tasks || []).filter((t) => t.status === "in_progress").length;
  const inReview = (snap.tasks || []).filter((t) => t.status === "review").length;
  const intelCount = k.totalIntel || 0;

  return `
    <section class="pixel-stage">
      <div class="stage-head">
        <span><strong>[PIXEL COMMAND FLOOR]</strong> · 点击任意像素工位直达对应控制台</span>
        <span class="badge ${running > 0 ? "badge-success" : "badge-muted"}">
          ${running > 0 ? `● ${running} AGENT 作业中` : "STANDBY 待命"}
        </span>
      </div>
      <div class="stage-grid">
        <div class="sprite-bay ${intelCount > 0 ? "active-bay" : ""}" data-tab="intel">
          <div class="sprite-avatar ${intelCount > 0 ? "bobbing" : ""}">${PIXEL_ICONS.collector(26)}</div>
          <div class="sprite-info">
            <div class="sprite-name">情报侦察兵 · COLLECTOR</div>
            <div class="sprite-bubble">${intelCount > 0 ? `已入库 ${intelCount} 条情报 (${k.hotIntel || 0}高热)` : "待命中 · 点击抓取热点"}</div>
          </div>
        </div>
        <div class="sprite-bay ${inReview > 0 || (k.rejectAlerts || 0) > 0 ? "active-bay" : ""}" data-tab="supervisor">
          <div class="sprite-avatar ${inReview > 0 ? "bobbing" : ""}">${PIXEL_ICONS.supervisor(26)}</div>
          <div class="sprite-info">
            <div class="sprite-name">代码监工官 · SUPERVISOR</div>
            <div class="sprite-bubble">${inReview > 0 ? `盯着 ${inReview} 项待验收任务!` : `已审查 ${snap.reviews?.length || 0} 次 · 监控 ${snap.repos?.length || 0} 仓`}</div>
          </div>
        </div>
        <div class="sprite-bay ${inDev > 0 || running > 0 ? "active-bay" : ""}" data-tab="kanban">
          <div class="sprite-avatar ${inDev > 0 || running > 0 ? "bobbing" : ""}">${PIXEL_ICONS.dev(26)}</div>
          <div class="sprite-info">
            <div class="sprite-name">开发突击队 · DEV SQUAD</div>
            <div class="sprite-bubble">${inDev > 0 ? `${inDev} 个任务并行开发中` : `看板共 ${k.activeTasks || 0} 项活跃任务`}</div>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderKpis(snap) {
  const k = snap.kpis || {};
  const convPct = k.totalConversations ? Math.min(100, Math.round(((k.runningAgents || 0) / k.totalConversations) * 100)) : 0;
  const taskTotal = Math.max(1, (snap.tasks || []).length);
  const doneCnt = (snap.tasks || []).filter((t) => t.status === "done").length;
  const donePct = Math.round((doneCnt / taskTotal) * 100);

  return `
    <section class="kpi-grid">
      <div class="kpi-card" data-tab="radar">
        <div class="kpi-label"><span>ACTIVE AGENTS</span>${PIXEL_ICONS.radar(14)}</div>
        <div class="kpi-value">${k.runningAgents ?? 0} <span class="kpi-sub">/ ${k.totalConversations ?? 0}</span></div>
        <div class="hp-bar"><div class="hp-fill" style="width:${convPct}%;background:var(--px-green)"></div></div>
      </div>
      <div class="kpi-card" data-tab="kanban">
        <div class="kpi-label"><span>QUEST TASKS</span>${PIXEL_ICONS.quest(14)}</div>
        <div class="kpi-value">${k.activeTasks ?? 0} <span class="kpi-sub">${k.reviewTasks ?? 0} 待审</span></div>
        <div class="hp-bar"><div class="hp-fill" style="width:${donePct}%;background:var(--px-accent)"></div></div>
      </div>
      <div class="kpi-card" data-tab="supervisor">
        <div class="kpi-label"><span>REJECT ALERTS</span>${PIXEL_ICONS.eye(14)}</div>
        <div class="kpi-value" style="color:${(k.rejectAlerts || 0) > 0 ? "var(--px-red)" : "inherit"}">
          ${k.rejectAlerts ?? 0} <span class="kpi-sub">${snap.repos?.length || 0} 仓库</span>
        </div>
        <div class="hp-bar"><div class="hp-fill" style="width:${Math.min(100, (k.rejectAlerts || 0) * 25)}%;background:var(--px-red)"></div></div>
      </div>
      <div class="kpi-card" data-tab="intel">
        <div class="kpi-label"><span>HOT INTEL</span>${PIXEL_ICONS.flame(14)}</div>
        <div class="kpi-value">${k.totalIntel ?? 0} <span class="kpi-sub">${k.hotIntel ?? 0} 高热</span></div>
        <div class="hp-bar"><div class="hp-fill" style="width:${Math.min(100, (k.totalIntel || 0) * 4)}%;background:var(--px-amber)"></div></div>
      </div>
      <div class="kpi-card" data-tab="intel">
        <div class="kpi-label"><span>CRON JOBS</span>${PIXEL_ICONS.clock(14)}</div>
        <div class="kpi-value">${k.schedulesCount ?? 0} <span class="kpi-sub">定时</span></div>
        <div class="hp-bar"><div class="hp-fill" style="width:${Math.min(100, (k.schedulesCount || 0) * 25)}%;background:var(--px-purple)"></div></div>
      </div>
    </section>
  `;
}

function renderNav(snap) {
  const k = snap.kpis || {};
  const tabs = [
    { id: "radar", icon: PIXEL_ICONS.radar(15), label: "Agent 雷达 & 派发", count: k.totalConversations ?? 0 },
    { id: "supervisor", icon: PIXEL_ICONS.eye(15), label: "开发监工面板", count: snap.reviews?.length ?? 0 },
    { id: "kanban", icon: PIXEL_ICONS.quest(15), label: "任务流转看板", count: k.activeTasks ?? 0 },
    { id: "intel", icon: PIXEL_ICONS.flame(15), label: "热点情报 & 定时", count: k.totalIntel ?? 0 },
  ];
  return `
    <nav class="nav-tabs">
      ${tabs
        .map(
          (t) => `
        <button class="nav-tab ${ui.activeTab === t.id ? "active" : ""}" data-tab="${t.id}">
          ${t.icon}
          <span>${t.label}</span>
          <span class="count-pill">${t.count}</span>
        </button>`
        )
        .join("")}
    </nav>
  `;
}

function renderRadarTab(snap) {
  const roles = [
    { id: "collector", label: "[热点收集]" },
    { id: "supervisor", label: "[开发监工]" },
    { id: "dev", label: "[开发执行]" },
    { id: "custom", label: "[自定义]" },
  ];

  const convs = snap.conversations || [];
  const dispatches = snap.dispatchLog || [];
  const repos = snap.repos || [];

  return `
    <div class="two-col">
      <!-- Left: Dispatch Studio -->
      <div class="panel stack">
        <div class="panel-header" style="margin-bottom:0">
          <div class="panel-title">${PIXEL_ICONS.dev(18)}<span>一键派发新 Agent · DISPATCH</span></div>
          <span class="badge badge-info">READY</span>
        </div>

        <div>
          <span class="field-label">1. 选择出战岗位</span>
          <div class="pill-group">
            ${roles
              .map(
                (r) => `
              <button class="pill ${ui.dispatchRole === r.id ? "active" : ""}" data-dispatch-role="${r.id}">
                ${r.label}
              </button>`
              )
              .join("")}
          </div>
        </div>

        ${
          ui.dispatchRole === "collector"
            ? `<div>
                <span class="field-label">2. 侦察热点领域</span>
                <div class="pill-group">
                  <button class="pill ${ui.dispatchCategory === "all" ? "active" : ""}" data-dispatch-cat="all">[ALL] 全部4类</button>
                  ${Object.entries(CATEGORY_META)
                    .map(
                      ([k, m]) => `
                    <button class="pill ${ui.dispatchCategory === k ? "active" : ""}" data-dispatch-cat="${k}">
                      [${m.tag}] ${m.label}
                    </button>`
                    )
                    .join("")}
                </div>
              </div>`
            : ""
        }

        ${
          (ui.dispatchRole === "supervisor" || ui.dispatchRole === "dev") && repos.length > 0
            ? `<div>
                <span class="field-label">2. 锁定项目仓库</span>
                <select class="select" id="dispatch-repo-select">
                  <option value="">-- 选择受监控仓库 --</option>
                  ${repos
                    .map(
                      (r) => `<option value="${esc(r.path)}" ${ui.dispatchRepo === r.path ? "selected" : ""}>${esc(r.name)} (${esc(r.path)})</option>`
                    )
                    .join("")}
                </select>
              </div>`
            : ""
        }

        <div class="form-grid">
          <div>
            <label class="field-label" for="inp-dispatch-title">任务代号</label>
            <input id="inp-dispatch-title" class="input" value="${esc(ui.dispatchTitle)}" />
          </div>
          <div>
            <label class="field-label" for="inp-dispatch-model">算力核心 (MODEL)</label>
            <select id="inp-dispatch-model" class="select">
              <option value="flash" ${ui.dispatchModel === "flash" ? "selected" : ""}>FLASH (高速侦察)</option>
              <option value="pro" ${ui.dispatchModel === "pro" ? "selected" : ""}>PRO (深度开发/监工)</option>
              <option value="flash_lite" ${ui.dispatchModel === "flash_lite" ? "selected" : ""}>FLASH_LITE (轻量)</option>
            </select>
          </div>
        </div>

        <div>
          <label class="field-label" for="inp-dispatch-prompt">任务指令 (已自动植入回写中控台协议)</label>
          <textarea id="inp-dispatch-prompt" class="textarea" rows="4">${esc(ui.dispatchPrompt)}</textarea>
        </div>

        <div class="row" style="justify-content:space-between">
          <span class="item-meta" style="margin:0">&gt; 结果将自动同步回传中控台</span>
          <button class="btn btn-primary" data-action="submit-dispatch" ${ui.busy ? "disabled" : ""}>
            ▶ 立即出动 AGENT
          </button>
        </div>

        ${
          ui.lastFallbackPrompt
            ? `<div class="fallback-box">
                <div class="row" style="justify-content:space-between;margin-bottom:6px">
                  <strong style="font-size:12px">[!] 已生成派发指令（点击复制或从右侧面板直接启动）</strong>
                  <button class="btn btn-xs" data-action="copy-fallback">复制指令</button>
                </div>
                <div class="code-box" style="margin:0">${esc(ui.lastFallbackPrompt.prompt)}</div>
              </div>`
            : ""
        }
      </div>

      <!-- Right: Live Radar & Dispatch Log -->
      <div class="stack">
        <div class="panel">
          <div class="panel-header">
            <div class="panel-title">${PIXEL_ICONS.radar(16)}<span>活跃 AGENT 雷达 · RADAR</span></div>
            <span class="badge ${snap.meta?.liveApiConnected ? "badge-success" : "badge-muted"}">
              ${snap.meta?.liveApiConnected ? `${convs.length} NODES` : "LOCAL MODE"}
            </span>
          </div>
          ${
            convs.length > 0
              ? `<div class="list" style="max-height:270px;overflow:auto">
                  ${convs
                    .map((c) => {
                      const running = c.runState === "RUN_STATE_RUNNING";
                      return `
                        <div class="item-card">
                          <div class="item-head">
                            <div class="item-title">&gt; ${esc(c.title)}</div>
                            <span class="badge ${running ? "badge-success" : "badge-muted"}">
                              ${running ? "● RUN" : "IDLE"}
                            </span>
                          </div>
                          <div class="item-meta">
                            <span>${fmtTime(c.updateTime)}</span>
                            <span class="mono">#${esc(c.id.slice(0, 8))}</span>
                            ${(c.tags || []).map((t) => `<span class="badge badge-info">${esc(t)}</span>`).join("")}
                          </div>
                        </div>`;
                    })
                    .join("")}
                </div>`
              : `<div class="empty-state">
                  ${
                    snap.meta?.liveApiConnected
                      ? "雷达静默 · 点击左侧派发首位 Agent。"
                      : "未检测到直连环境变量时，派发记录会保存在下方出动日志中。"
                  }
                </div>`
          }
        </div>

        <div class="panel">
          <div class="panel-header">
            <div class="panel-title"><span>📜 出动台账 · DISPATCH LOG</span></div>
            <span class="count-pill">${dispatches.length}</span>
          </div>
          ${
            dispatches.length > 0
              ? `<div class="list" style="max-height:210px;overflow:auto">
                  ${dispatches
                    .map(
                      (d) => `
                    <div class="item-card">
                      <div class="item-head">
                        <div class="item-title">${esc(d.title)}</div>
                        <span class="badge badge-info">${esc(d.role.toUpperCase())} · ${esc(d.model)}</span>
                      </div>
                      <div class="item-meta">
                        <span>${fmtTime(d.createdAt)}</span>
                        ${d.conversationId ? `<span class="mono">#${esc(d.conversationId.slice(0, 8))}</span>` : ""}
                      </div>
                    </div>`
                    )
                    .join("")}
                </div>`
              : `<div class="empty-state">暂无出动记录 · 试试左侧一键派发热点或监工 Agent。</div>`
          }
        </div>
      </div>
    </div>
  `;
}

function renderSupervisorTab(snap) {
  const repos = snap.repos || [];
  const reviews = snap.reviews || [];

  return `
    <div class="two-col">
      <!-- Left: Monitored Git Repos -->
      <div class="panel stack">
        <div class="panel-header" style="margin-bottom:0">
          <div class="panel-title">${PIXEL_ICONS.supervisor(18)}<span>受监控代码仓库 · GIT SCANNER</span></div>
          <span class="count-pill">${repos.length} REPOS</span>
        </div>

        <form id="form-add-repo" class="form-grid">
          <input id="inp-repo-name" class="input" placeholder="仓库代号（可选）" />
          <input id="inp-repo-path" class="input" placeholder="本地 Git 绝对路径，如 D:\\work\\app" required />
          <button type="submit" class="btn btn-primary" ${ui.busy ? "disabled" : ""}>[+] 添加并扫描</button>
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
                            <div class="item-title">[REPO] ${esc(r.name)}</div>
                            <div class="item-meta mono">${esc(r.path)}</div>
                          </div>
                          <div class="row">
                            <span class="badge ${g.isGit ? "badge-info" : "badge-muted"}">BR:${esc(g.branch || "-")}</span>
                            <span class="badge ${(g.dirtyCount || 0) > 0 ? "badge-warn" : "badge-success"}">
                              ${(g.dirtyCount || 0) > 0 ? `${g.dirtyCount} DIRTY` : "CLEAN"}
                            </span>
                          </div>
                        </div>

                        ${
                          g.changedFiles?.length
                            ? `<div class="code-box">${g.changedFiles
                                .map((f) => `${esc(f.code.padEnd(2, " "))} ${esc(f.file)}`)
                                .join("\n")}</div>`
                            : ""
                        }

                        ${
                          g.recentCommits?.length
                            ? `<div class="item-body">
                                <strong>RECENT COMMITS:</strong>
                                ${g.recentCommits
                                  .slice(0, 3)
                                  .map((c) => `<div><span class="mono" style="color:var(--px-accent)">${esc(c.hash)}</span> ${esc(c.subject)} <span style="color:var(--px-ink-muted)">(${esc(c.relTime)})</span></div>`)
                                  .join("")}
                              </div>`
                            : ""
                        }

                        <div class="kanban-actions">
                          <button class="btn btn-xs" data-scan-repo="${esc(r.id)}" ${ui.busy ? "disabled" : ""}>[↻] 扫 GIT</button>
                          <button class="btn btn-xs btn-warn" data-supervise-repo="${esc(r.path)}" data-repo-name="${esc(r.name)}">[!] 派监工审查</button>
                          <button class="btn btn-xs btn-danger" data-remove-repo="${esc(r.id)}">[X]</button>
                          <span class="item-meta" style="margin:0 0 0 auto">SCAN ${fmtTime(r.lastScan)}</span>
                        </div>
                      </div>`;
                  })
                  .join("")}
              </div>`
            : `<div class="empty-state">尚未锁定业务仓库 · 输入本地目录路径即可实时扫描分支、未提交改动并派发监工。</div>`
        }
      </div>

      <!-- Right: Supervisor Audit & Rejection Log -->
      <div class="panel stack">
        <div class="panel-header" style="margin-bottom:0">
          <div class="panel-title">${PIXEL_ICONS.eye(16)}<span>监工审查 & 打回日志 · AUDIT</span></div>
          <button class="btn btn-xs" data-action="toggle-manual-review">
            ${ui.showManualReview ? "[-] 收起" : "[+] 手动录入"}
          </button>
        </div>

        ${
          ui.showManualReview
            ? `<form id="form-manual-review" class="item-card stack" style="gap:8px">
                <div class="form-grid">
                  <input id="rev-agent" class="input" placeholder="被审 Agent / 模块名" required />
                  <select id="rev-status" class="select">
                    <option value="pass">[OK] PASS 通过</option>
                    <option value="reject">[!] REJECT 打回修复</option>
                    <option value="warn">[?] WARN 警告</option>
                  </select>
                </div>
                <div class="form-grid">
                  <input id="rev-branch" class="input" placeholder="分支名（可选）" />
                  <input id="rev-test" class="input" placeholder="测试结果，如 32/32 PASS" />
                </div>
                <textarea id="rev-summary" class="textarea" placeholder="审查核心结论" required></textarea>
                <input id="rev-issues" class="input" placeholder="问题清单（分号 ; 分隔，可选）" />
                <div class="row" style="justify-content:flex-end">
                  <button type="submit" class="btn btn-primary btn-xs">[SAVE] 写入日志</button>
                </div>
              </form>`
            : ""
        }

        ${
          reviews.length > 0
            ? `<div class="list" style="max-height:460px;overflow:auto">
                ${reviews
                  .map((rv) => {
                    const badgeCls =
                      rv.status === "pass"
                        ? "badge-success"
                        : rv.status === "reject"
                        ? "badge-danger"
                        : "badge-warn";
                    const label =
                      rv.status === "pass"
                        ? "PASS 通过"
                        : rv.status === "reject"
                        ? "REJECT 打回"
                        : "WARN 警告";
                    return `
                      <div class="item-card">
                        <div class="item-head">
                          <div class="item-title">&gt; ${esc(rv.agentName)}</div>
                          <span class="badge ${badgeCls}">${label}</span>
                        </div>
                        <div class="item-meta">
                          <span>TEST: ${esc(rv.testSummary || "-")}</span>
                          ${rv.branch ? `<span class="mono">BR:${esc(rv.branch)}</span>` : ""}
                          <span>${fmtTime(rv.createdAt)}</span>
                        </div>
                        <div class="item-body">${esc(rv.summary)}</div>
                        ${
                          rv.issues?.length
                            ? `<ul style="margin:6px 0 0;padding-left:18px;font-size:12px;color:var(--px-red)">
                                ${rv.issues.map((iss) => `<li>${esc(iss)}</li>`).join("")}
                              </ul>`
                            : ""
                        }
                      </div>`;
                  })
                  .join("")}
              </div>`
            : `<div class="empty-state">暂无监工审查记录 · 派发监工或打回看板任务后自动记录于此。</div>`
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
        <div class="panel-header" style="margin-bottom:${ui.showNewTask ? "10px" : "0"};padding-bottom:${ui.showNewTask ? "8px" : "0"};border-bottom:${ui.showNewTask ? "2px dashed var(--px-border-soft)" : "none"}">
          <div class="panel-title">${PIXEL_ICONS.quest(16)}<span>RPG 任务流转看板 · QUEST BOARD</span></div>
          <button class="btn btn-primary btn-xs" data-action="toggle-new-task">
            ${ui.showNewTask ? "[-] 收起" : "[+] 发布新任务"}
          </button>
        </div>

        ${
          ui.showNewTask
            ? `<form id="form-new-task" class="stack" style="gap:8px">
                <div class="form-grid">
                  <input id="task-title" class="input" placeholder="任务标题（如：重构登录鉴权接口）" required />
                  <input id="task-assignee" class="input" placeholder="指派 Agent" value="开发 Agent" />
                  <select id="task-priority" class="select">
                    <option value="P0">P0 · BOSS级紧急</option>
                    <option value="P1" selected>P1 · 主线高优</option>
                    <option value="P2">P2 · 支线普通</option>
                  </select>
                  <select id="task-role" class="select">
                    <option value="dev">开发突击</option>
                    <option value="supervisor">监工验收</option>
                    <option value="collector">情报侦察</option>
                  </select>
                </div>
                <div class="form-grid">
                  <input id="task-repo" class="input" list="repo-datalist" placeholder="关联本地仓库路径（可选）" />
                  <datalist id="repo-datalist">
                    ${repos.map((r) => `<option value="${esc(r.path)}">${esc(r.name)}</option>`).join("")}
                  </datalist>
                </div>
                <textarea id="task-desc" class="textarea" placeholder="任务目标与监工验收标准…"></textarea>
                <div class="row" style="justify-content:flex-end">
                  <button type="submit" class="btn btn-primary btn-xs">[OK] 创建任务卡</button>
                </div>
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
                <span>[${col.code}] ${col.label}</span>
                <span class="count-pill">${colTasks.length}</span>
              </div>
              ${
                colTasks.length > 0
                  ? colTasks
                      .map((t) => {
                        const prioCls =
                          t.priority === "P0"
                            ? "badge-danger"
                            : t.priority === "P1"
                            ? "badge-warn"
                            : "badge-info";
                        const isRejecting = ui.rejectingTaskId === t.id;
                        return `
                          <div class="kanban-card">
                            <div class="item-head">
                              <div class="item-title">${esc(t.title)}</div>
                              <span class="badge ${prioCls}">${esc(t.priority || "P1")}</span>
                            </div>
                            <div class="item-meta">
                              <span>@ ${esc(t.assignee || "未指派")}</span>
                              <span>${fmtTime(t.updatedAt)}</span>
                            </div>
                            ${t.description ? `<div class="item-body">${esc(t.description)}</div>` : ""}
                            ${t.repoPath ? `<div class="item-meta mono" style="margin-top:4px">DIR:${esc(t.repoPath)}</div>` : ""}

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
                                    ${
                                      col.key === "todo"
                                        ? `<button class="btn btn-xs btn-primary" data-dispatch-task="${esc(t.id)}" data-dispatch-kind="dev">▶ 派开发</button>
                                           <button class="btn btn-xs" data-move-task="${esc(t.id)}" data-to="in_progress">→</button>`
                                        : ""
                                    }
                                    ${
                                      col.key === "in_progress"
                                        ? `<button class="btn btn-xs btn-warn" data-dispatch-task="${esc(t.id)}" data-dispatch-kind="supervisor">! 叫监工</button>
                                           <button class="btn btn-xs" data-move-task="${esc(t.id)}" data-to="review">→</button>`
                                        : ""
                                    }
                                    ${
                                      col.key === "review"
                                        ? `<button class="btn btn-xs btn-success" data-move-task="${esc(t.id)}" data-to="done">✓ 通过</button>
                                           <button class="btn btn-xs btn-danger" data-start-reject="${esc(t.id)}">↩ 打回</button>`
                                        : ""
                                    }
                                    ${
                                      col.key === "done"
                                        ? `<button class="btn btn-xs" data-move-task="${esc(t.id)}" data-to="in_progress">↩ 重开</button>`
                                        : ""
                                    }
                                    <button class="btn btn-xs" style="margin-left:auto" data-del-task="${esc(t.id)}" title="删除">X</button>
                                  </div>`
                            }
                          </div>`;
                      })
                      .join("")
                  : `<div class="empty-state" style="padding:14px 8px">EMPTY</div>`
              }
            </div>`;
        }).join("")}
      </div>
    </div>
  `;
}

function renderIntelTab(snap) {
  const allIntel = snap.intel || [];
  const filtered =
    ui.intelFilter === "all"
      ? allIntel
      : allIntel.filter((i) => i.category === ui.intelFilter);
  const sources = snap.sources || [];
  const schedules = snap.schedules || [];

  return `
    <div class="two-col">
      <!-- Left: Live Business Intel Feed -->
      <div class="panel stack">
        <div class="panel-header" style="margin-bottom:0">
          <div class="panel-title">${PIXEL_ICONS.flame(16)}<span>即时热点情报流 · INTEL FEED</span></div>
          <div class="row">
            <button class="btn btn-xs btn-primary" data-action="refresh-feeds" ${ui.busy ? "disabled" : ""}>
              [⚡] 实时抓取
            </button>
            <button class="btn btn-xs btn-warn" data-action="dispatch-intel-agent">
              [▶] 派收集 Agent
            </button>
            <button class="btn btn-xs" data-action="toggle-add-intel">
              ${ui.showAddIntel ? "[-]" : "[+] 录入"}
            </button>
          </div>
        </div>

        <div class="pill-group">
          <button class="pill ${ui.intelFilter === "all" ? "active" : ""}" data-intel-filter="all">
            ALL (${allIntel.length})
          </button>
          ${Object.entries(CATEGORY_META)
            .map(([k, m]) => {
              const cnt = allIntel.filter((i) => i.category === k).length;
              return `<button class="pill ${ui.intelFilter === k ? "active" : ""}" data-intel-filter="${k}">
                [${m.tag}] ${m.label} (${cnt})
              </button>`;
            })
            .join("")}
        </div>

        ${
          ui.showAddIntel
            ? `<form id="form-add-intel" class="item-card stack" style="gap:8px">
                <div class="form-grid">
                  <input id="intel-title" class="input" placeholder="情报标题" required />
                  <select id="intel-cat" class="select">
                    ${Object.entries(CATEGORY_META)
                      .map(([k, m]) => `<option value="${k}">[${m.tag}] ${m.label}</option>`)
                      .join("")}
                  </select>
                  <select id="intel-urg" class="select">
                    <option value="hot">★ 高热/异动</option>
                    <option value="watch" selected>▲ 重点关注</option>
                    <option value="normal">■ 常规追踪</option>
                  </select>
                </div>
                <div class="form-grid">
                  <input id="intel-source" class="input" placeholder="来源名称" />
                  <input id="intel-url" class="input" placeholder="原文链接（可选）" />
                </div>
                <textarea id="intel-summary" class="textarea" placeholder="核心摘要与业务影响…"></textarea>
                <div class="row" style="justify-content:flex-end">
                  <button type="submit" class="btn btn-primary btn-xs">[PUSH] 发布情报</button>
                </div>
              </form>`
            : ""
        }

        ${
          filtered.length > 0
            ? `<div class="list" style="max-height:490px;overflow:auto">
                ${filtered
                  .map((item) => {
                    const cat = CATEGORY_META[item.category] || CATEGORY_META.ai_tech;
                    const urg = URGENCY_META[item.urgency] || URGENCY_META.watch;
                    return `
                      <div class="item-card">
                        <div class="item-head">
                          <div class="item-title">
                            ${
                              item.url
                                ? `<button class="link-btn" data-open-url="${esc(item.url)}">&gt; ${esc(item.title)}</button>`
                                : `&gt; ${esc(item.title)}`
                            }
                          </div>
                          <div class="row" style="flex-shrink:0">
                            <span class="badge ${urg.cls}">${urg.label}</span>
                            <button class="btn btn-xs" data-del-intel="${esc(item.id)}" title="删除">X</button>
                          </div>
                        </div>
                        <div class="item-meta">
                          <span class="badge ${cat.cls}">[${cat.tag}] ${cat.label}</span>
                          <span>SRC: ${esc(item.source || "-")}</span>
                          <span>${fmtTime(item.createdAt)}</span>
                        </div>
                        ${item.summary ? `<div class="item-body">${esc(item.summary)}</div>` : ""}
                      </div>`;
                  })
                  .join("")}
              </div>`
            : `<div class="empty-state">
                当前频道无数据 · 点击 <strong>[⚡ 实时抓取]</strong> 拉取 HN/GitHub/RSS，或点击 <strong>[▶ 派收集 Agent]</strong> 全网深度扫描！
              </div>`
        }
      </div>

      <!-- Right: Sources & Scheduled Cron Automations -->
      <div class="stack">
        <div class="panel stack" style="gap:8px">
          <div class="panel-header" style="margin-bottom:0">
            <div class="panel-title"><span>📡 情报源开关 · SOURCES</span></div>
            <button class="btn btn-xs" data-action="toggle-add-source">
              ${ui.showAddSource ? "[-]" : "[+] 添加 RSS"}
            </button>
          </div>

          ${
            ui.showAddSource
              ? `<form id="form-add-source" class="item-card stack" style="gap:6px">
                  <input id="src-name" class="input" placeholder="情报源名称" required />
                  <select id="src-cat" class="select">
                    ${Object.entries(CATEGORY_META)
                      .map(([k, m]) => `<option value="${k}">[${m.tag}] ${m.label}</option>`)
                      .join("")}
                  </select>
                  <input id="src-url" class="input" type="url" placeholder="https://example.com/rss.xml" required />
                  <div class="row" style="justify-content:flex-end">
                    <button type="submit" class="btn btn-primary btn-xs">[SAVE] 保存</button>
                  </div>
                </form>`
              : ""
          }

          <div class="list" style="max-height:225px;overflow:auto">
            ${sources
              .map((s) => {
                const cat = CATEGORY_META[s.category] || CATEGORY_META.ai_tech;
                return `
                  <div class="item-card" style="padding:8px 10px">
                    <div class="item-head">
                      <div>
                        <div class="item-title" style="font-size:12px">${esc(s.name)}</div>
                        <div class="item-meta">
                          <span class="badge ${cat.cls}">${cat.tag}</span>
                          <span>${s.lastFetchedAt ? `SYNC ${fmtTime(s.lastFetchedAt)}` : "NEW"}</span>
                        </div>
                      </div>
                      <div class="row">
                        <button class="btn btn-xs ${s.enabled ? "btn-success" : ""}" data-toggle-source="${esc(s.id)}">
                          ${s.enabled ? "ON" : "OFF"}
                        </button>
                        <button class="btn btn-xs" data-del-source="${esc(s.id)}">X</button>
                      </div>
                    </div>
                  </div>`;
              })
              .join("")}
          </div>
        </div>

        <div class="panel stack" style="gap:8px">
          <div class="panel-header" style="margin-bottom:0">
            <div class="panel-title">${PIXEL_ICONS.clock(15)}<span>后台定时调度 · CRON</span></div>
            <button class="btn btn-xs btn-primary" data-action="toggle-add-schedule">
              ${ui.showAddSchedule ? "[-]" : "[+] 新建定时"}
            </button>
          </div>

          ${
            ui.showAddSchedule
              ? `<form id="form-add-schedule" class="item-card stack" style="gap:7px">
                  <div class="pill-group">
                    <button type="button" class="pill" data-sched-preset="intel30">30m 抓热点</button>
                    <button type="button" class="pill" data-sched-preset="daily9">09:00 早报</button>
                    <button type="button" class="pill" data-sched-preset="sup2h">2h 监工巡检</button>
                  </div>
                  <div class="form-grid">
                    <input id="sched-slug" class="input" placeholder="ID: hot-intel-30m" required />
                    <input id="sched-name" class="input" placeholder="任务名称" required />
                  </div>
                  <input id="sched-cron" class="input mono" placeholder="*/30 * * * *" required />
                  <textarea id="sched-prompt" class="textarea" placeholder="定时触发指令…" required></textarea>
                  <div class="row" style="justify-content:space-between">
                    <span class="item-meta" style="margin:0">生成后在左侧 Scheduled Tasks 启用</span>
                    <button type="submit" class="btn btn-primary btn-xs">[CREATE]</button>
                  </div>
                </form>`
              : ""
          }

          ${
            schedules.length > 0
              ? `<div class="list" style="max-height:200px;overflow:auto">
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
              : `<div class="empty-state" style="padding:14px 8px">NO CRON JOBS · 点右上角 [+] 生成定时热点/监工任务。</div>`
          }
        </div>
      </div>
    </div>
  `;
}

function render() {
  const root = document.getElementById("root");
  if (!root) return;
  if (!ui.snapshot) {
    root.innerHTML = `<div class="loading-screen"><div class="radar-spinner"></div><div class="loading-text">BOOTING 8-BIT AGENT HQ…</div></div>`;
    return;
  }

  let bodyHtml = "";
  if (ui.activeTab === "radar") bodyHtml = renderRadarTab(ui.snapshot);
  else if (ui.activeTab === "supervisor") bodyHtml = renderSupervisorTab(ui.snapshot);
  else if (ui.activeTab === "kanban") bodyHtml = renderKanbanTab(ui.snapshot);
  else if (ui.activeTab === "intel") bodyHtml = renderIntelTab(ui.snapshot);

  root.innerHTML = `
    ${renderHeader(ui.snapshot)}
    ${renderPixelStage(ui.snapshot)}
    ${renderKpis(ui.snapshot)}
    ${renderNav(ui.snapshot)}
    <main>${bodyHtml}</main>
  `;
  bindEvents();
}

function bindEvents() {
  document.querySelectorAll("[data-tab]").forEach((el) => {
    el.addEventListener("click", () => {
      ui.activeTab = el.getAttribute("data-tab");
      render();
    });
  });

  document.querySelector('[data-action="refresh"]')?.addEventListener("click", () => {
    callTool("app_refresh_state").then(() => toast("SYNC COMPLETE", "success"));
  });
  document.querySelector('[data-action="toggle-auto"]')?.addEventListener("click", toggleAutoRefresh);

  document.querySelectorAll("[data-dispatch-role]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.dispatchRole = btn.getAttribute("data-dispatch-role");
      initDefaultPreset();
      render();
    });
  });

  document.querySelectorAll("[data-dispatch-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ui.dispatchCategory = btn.getAttribute("data-dispatch-cat");
      initDefaultPreset();
      render();
    });
  });

  document.getElementById("dispatch-repo-select")?.addEventListener("change", (e) => {
    ui.dispatchRepo = e.target.value;
    initDefaultPreset();
    render();
  });

  document.getElementById("inp-dispatch-title")?.addEventListener("input", (e) => {
    ui.dispatchTitle = e.target.value;
  });
  document.getElementById("inp-dispatch-model")?.addEventListener("change", (e) => {
    ui.dispatchModel = e.target.value;
  });
  document.getElementById("inp-dispatch-prompt")?.addEventListener("input", (e) => {
    ui.dispatchPrompt = e.target.value;
  });

  document.querySelector('[data-action="submit-dispatch"]')?.addEventListener("click", () => {
    if (!ui.dispatchTitle.trim() || !ui.dispatchPrompt.trim()) {
      toast("请填写任务代号和派发指令", "warn");
      return;
    }
    dispatchAgent({
      title: ui.dispatchTitle.trim(),
      role: ui.dispatchRole,
      model: ui.dispatchModel,
      prompt: ui.dispatchPrompt.trim(),
      tags: ui.dispatchRole === "collector" ? [ui.dispatchCategory] : [],
    });
  });

  document.querySelector('[data-action="copy-fallback"]')?.addEventListener("click", async () => {
    if (!ui.lastFallbackPrompt?.prompt) return;
    try {
      await navigator.clipboard.writeText(ui.lastFallbackPrompt.prompt);
      toast("指令已复制到剪贴板", "success");
    } catch {
      toast("请手动选中上方指令复制", "warn");
    }
  });

  document.getElementById("form-add-repo")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("inp-repo-name").value.trim();
    const repoPath = document.getElementById("inp-repo-path").value.trim();
    if (!repoPath) return;
    const ok = await callTool("app_add_repo", { name: name || undefined, repoPath });
    if (ok) toast("GIT 仓库已入库并完成扫描", "success");
  });

  document.querySelectorAll("[data-scan-repo]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const ok = await callTool("app_scan_git", { repoId: btn.getAttribute("data-scan-repo") });
      if (ok) toast("GIT 状态已刷新", "success");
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
      const preset = defaultDispatchPreset("supervisor", "all", repoPath);
      dispatchAgent({
        title: `监工审查 · ${repoName}`,
        role: "supervisor",
        model: "pro",
        prompt: preset.prompt,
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
      toast("监工审查日志已存档", "success");
      render();
    }
  });

  document.querySelector('[data-action="toggle-new-task"]')?.addEventListener("click", () => {
    ui.showNewTask = !ui.showNewTask;
    render();
  });

  document.getElementById("form-new-task")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ok = await callTool("upsert_task", {
      title: document.getElementById("task-title").value.trim(),
      assignee: document.getElementById("task-assignee").value.trim() || "开发 Agent",
      priority: document.getElementById("task-priority").value,
      role: document.getElementById("task-role").value,
      repoPath: document.getElementById("task-repo").value.trim() || undefined,
      description: document.getElementById("task-desc").value.trim() || undefined,
      status: "todo",
    });
    if (ok) {
      ui.showNewTask = false;
      toast("任务卡已发布", "success");
      render();
    }
  });

  document.querySelectorAll("[data-move-task]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await callTool("upsert_task", {
        id: btn.getAttribute("data-move-task"),
        status: btn.getAttribute("data-to"),
      });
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
        toast("任务已打回并写入监工日志", "warn");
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
          ? `你是「开发监工 Agent」，请验收任务「${task.title}」（仓库：${task.repoPath || "当前工作区"}）。\n验收标准：${task.description || "检查改动质量与测试通过率"}\n完成后调用 record_supervisor_review 记录审查结论，并调用 upsert_task(id="${task.id}") 将通过的任务改为 done，不通过则改回 in_progress。`
          : `你是「开发执行 Agent」，请完成任务「${task.title}」（仓库：${task.repoPath || "当前工作区"}）。\n详细要求：${task.description || "按项目规范高质量完成"}\n完成后自测，并调用 upsert_task(id="${task.id}", status="review") 提请监工验收。`;
      dispatchAgent({
        title: `${kind === "supervisor" ? "监工验收" : "开发执行"} · ${task.title}`,
        role: kind === "supervisor" ? "supervisor" : "dev",
        model: "pro",
        prompt,
        taskId,
      });
    });
  });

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
      toast(`扫描 ${fr.checkedSources} 源 · 新增 ${fr.addedCount} 条情报`, fr.addedCount > 0 ? "success" : "info");
    }
  });

  document.querySelector('[data-action="dispatch-intel-agent"]')?.addEventListener("click", () => {
    const preset = defaultDispatchPreset("collector", ui.intelFilter);
    dispatchAgent({
      title: preset.title,
      role: "collector",
      model: "flash",
      prompt: preset.prompt,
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
    btn.addEventListener("click", () => openExternalUrl(btn.getAttribute("data-open-url")));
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
      toast("情报源已添加", "success");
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
      if (p === "intel30") {
        document.getElementById("sched-slug").value = "hot-intel-30m";
        document.getElementById("sched-name").value = "每 30 分钟热点情报收集";
        document.getElementById("sched-cron").value = "*/30 * * * *";
        document.getElementById("sched-prompt").value =
          "请按 hot-intel-collector 规范，收集过去 1 小时内 AI 科技开源、社媒热搜、财经异动与竞品动态的高热信息，调用 publish_intel_item 写入 Agent 中控台。";
      } else if (p === "daily9") {
        document.getElementById("sched-slug").value = "morning-intel-brief";
        document.getElementById("sched-name").value = "每日 09:00 全领域热点早报";
        document.getElementById("sched-cron").value = "0 9 * * *";
        document.getElementById("sched-prompt").value =
          "请汇总过去 24 小时 AI/科技、社媒热点、财经市场与竞品动态 Top 8 重点，逐条调用 publish_intel_item 推送到 Agent 中控台，并给出今日行动建议。";
      } else if (p === "sup2h") {
        document.getElementById("sched-slug").value = "dev-supervisor-2h";
        document.getElementById("sched-name").value = "每 2 小时开发监工自动巡检";
        document.getElementById("sched-cron").value = "0 */2 * * *";
        document.getElementById("sched-prompt").value =
          "请先调用 get_console_state 读取受监控的仓库与待验收任务，对存在改动的仓库执行 git diff 审查与测试验证，并调用 record_supervisor_review 将结果写入中控台。";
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
      toast(`定时任务「${res.scheduleCreated.displayName}」已生成，请在 Scheduled Tasks 启用`, "success");
      render();
    }
  });
}

// ---------------------------------------------------------------------------
// MCP Apps SDK Lifecycle (register handlers BEFORE connect)
// ---------------------------------------------------------------------------
function applyHostTheme(ctx) {
  if (!ctx) return;
  if (ctx.theme) {
    applyDocumentTheme(ctx.theme);
    document.documentElement.classList.toggle("dark", ctx.theme === "dark");
    document.documentElement.setAttribute("data-theme", ctx.theme);
  }
  if (ctx.styles?.variables) {
    applyHostStyleVariables(ctx.styles.variables);
  }
}

app.ontoolinput = (params) => {
  const tab = params?.arguments?.tab;
  if (tab && ["radar", "supervisor", "kanban", "intel"].includes(tab)) {
    ui.activeTab = tab;
  }
};

app.ontoolresult = (result) => {
  if (result?.structuredContent) {
    ui.snapshot = result.structuredContent;
    if (result.structuredContent.initialTab) {
      ui.activeTab = result.structuredContent.initialTab;
    }
    render();
  }
};

app.onhostcontextchanged = (ctx) => {
  applyHostTheme(ctx);
};

async function boot() {
  try {
    await app.connect();
    applyHostTheme(app.getHostContext?.());
    setTimeout(() => {
      if (!ui.snapshot) {
        callTool("app_refresh_state", {}, true).then(() => render());
      }
    }, 350);
  } catch (err) {
    const root = document.getElementById("root");
    if (root) {
      root.innerHTML = `<div class="loading-screen"><div style="color:var(--px-red)">[ERR] 连接宿主失败：${esc(err?.message || err)}</div></div>`;
    }
  }
}

boot();
