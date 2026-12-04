import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { AsyncLocalStorage } from "node:async_hooks";
import {
  DEFAULT_DEDUP_RULES,
  DEFAULT_SCORING_RULES,
  defaultSources,
  reconcileSources,
  decodeEntities,
  isDuplicateIntel,
  scoreAndGradeItem,
  runIntelPipeline,
} from "./intel-pipeline.mjs";
import {
  CREDIT_PLANS,
  TIER_CREDIT_COST,
  PROVIDER_PRESETS,
  encryptSecret,
  defaultBilling,
  defaultGateway,
  getPublicPlans,
  sanitizeGateway,
  ensureDailyCounter,
  runHostedCompletion,
} from "./billing-gateway.mjs";
import {
  isPublicWebMode,
  getSupabaseConfig,
  hasSupabaseAdmin,
  loadUserStateFromSupabase,
  saveUserStateToSupabase,
  topupCreditsInSupabase,
} from "./auth-store.mjs";

const userContextStorage = new AsyncLocalStorage();
export function runWithUserContext(user, fn) {
  return userContextStorage.run(user || null, fn);
}
function getCurrentUser() {
  return userContextStorage.getStore() || null;
}

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, "..");

const APP_URI = "ui://command-center/app.html";
export const HTML_PATH = process.env.COMMAND_CENTER_HTML || path.join(PLUGIN_ROOT, "dist", "app.html");
export const LANDING_HTML_PATH = path.join(PLUGIN_ROOT, "src", "ui", "landing.html");

function parseDataDir() {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith("--data-dir=")) return arg.slice("--data-dir=".length);
    if (arg.startsWith("--data_dir=")) return arg.slice("--data_dir=".length);
  }
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  if (process.env.VERCEL) return path.join(os.tmpdir(), "fox-ai-office-data");
  return path.join(PLUGIN_ROOT, "data");
}

function safeHomeDir() {
  try {
    return os.homedir() || os.tmpdir();
  } catch {
    return os.tmpdir();
  }
}

const HOME_DIR = safeHomeDir();
const DATA_DIR = parseDataDir();
const STATE_FILE = path.join(DATA_DIR, "state.json");
const SIDECARS_DIR = path.join(HOME_DIR, ".gemini", "config", "sidecars");
const USER_SKILLS_DIR =
  process.env.VERCEL || process.env.APP_MODE === "web_public"
    ? path.join(DATA_DIR, "skills")
    : path.join(HOME_DIR, ".gemini", "config", "skills");
const USER_PLUGINS_DIR = path.join(HOME_DIR, ".gemini", "config", "plugins");
const BUILTIN_SKILLS_DIR = path.join(HOME_DIR, ".gemini", "antigravity", "builtin", "skills");
const EASYCLAW_DIR = path.join(HOME_DIR, ".easyclaw");

function uid(prefix = "id") {
  return `${prefix}_${crypto.randomBytes(4).toString("hex")}`;
}

function nowIso() {
  return new Date().toISOString();
}

function defaultEngines() {
  return [
    {
      id: "hosted_cloud",
      name: "Fox Cloud Relay (OpenRouter · Credits)",
      kind: "hosted_cloud",
      badge: "CLOUD",
      endpoint: "https://openrouter.ai/api/v1/chat/completions",
      token: "",
      agentId: "hosted",
      model: "google/gemini-2.5-flash",
      enabled: true,
      lastStatus: "ready",
      lastLatencyMs: null,
      lastCheckedAt: null,
      note: "零配置海外托管入口：支持 Credits 能量点扣费 + OpenRouter 智能路由，直接返回结构化结果卡片。",
    },
    {
      id: "easyclaw",
      name: "EasyClaw 本机直连 (Gateway + CLI)",
      kind: "easyclaw",
      badge: "EASYCLAW",
      endpoint: "http://127.0.0.1:10089",
      token: "",
      agentId: "main",
      model: "",
      enabled: true,
      lastStatus: "unconfigured",
      lastLatencyMs: null,
      lastCheckedAt: null,
      note: "原生直连本机 EasyClaw 网关 (127.0.0.1:10089) 与 easyclawcli，可直接调用你的股票大师、白毛股神、Serenity、RPA 等全部 Agent！",
    },
    {
      id: "antigravity",
      name: "Antigravity 原生引擎",
      kind: "antigravity",
      badge: "AGY",
      endpoint: "local://ConversationService",
      token: "",
      agentId: "main",
      model: "pro",
      enabled: true,
      lastStatus: "ready",
      lastLatencyMs: null,
      lastCheckedAt: null,
      note: "内置直连本机 Antigravity 对话与代码工作区，零配置开箱即用。",
    },
    {
      id: "openclaw",
      name: "MyClaw / OpenClaw Gateway",
      kind: "openclaw",
      badge: "CLAW",
      endpoint: "http://127.0.0.1:18789/hooks/agent",
      token: "",
      agentId: "main",
      model: "",
      enabled: true,
      lastStatus: "unconfigured",
      lastLatencyMs: null,
      lastCheckedAt: null,
      note: "通过 OpenClaw/MyClaw Inbound Webhook (/hooks/agent) 派发任务，也支持在 openclaw.json 中反向挂载本中控台 MCP。",
    },
    {
      id: "hermes",
      name: "Hermes Agent Gateway",
      kind: "hermes",
      badge: "HERMES",
      endpoint: "http://127.0.0.1:8642/v1/chat/completions",
      token: "",
      agentId: "hermes-agent",
      model: "hermes",
      enabled: true,
      lastStatus: "unconfigured",
      lastLatencyMs: null,
      lastCheckedAt: null,
      note: "对接 Nous Hermes Gateway OpenAI 兼容接口 (hermes gateway)，支持持久化记忆与多渠道消息回传。",
    },
    {
      id: "webhook",
      name: "通用 Webhook / n8n / 飞书",
      kind: "webhook",
      badge: "HOOK",
      endpoint: "",
      token: "",
      agentId: "",
      model: "",
      enabled: false,
      lastStatus: "unconfigured",
      lastLatencyMs: null,
      lastCheckedAt: null,
      note: "接入飞书/钉钉/Telegram 机器人、n8n、Dify 或任意自定义 HTTP Agent 接口。",
    },
  ];
}

function defaultWorkflows() {
  return [
    {
      id: "wf_cross_engine",
      name: "跨引擎联合作战流（MyClaw + Hermes + AGY）",
      subtitle: "外部事件触发 → 深度研判 → 本地写码 → 监工验收闭环",
      category: "hybrid",
      hasRejectLoop: true,
      steps: [
        {
          id: "s1",
          code: "01",
          title: "热点 / 事件捕获",
          role: "侦察触发",
          engineId: "openclaw",
          summary: "由 MyClaw / OpenClaw 监听外部消息群或定时抓热点，筛出高价值信号。",
          outputLabel: "结构化事件包",
          prompt: "收集过去 6 小时内 AI 开源与财经市场最具价值的 3 条异动信号，输出结构化要点。",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
        {
          id: "s2",
          code: "02",
          title: "深度研判 & 拆解方案",
          role: "策略大脑",
          engineId: "hermes",
          summary: "Hermes 结合长期记忆评估影响面，拆解出可落地的行动清单或代码需求。",
          outputLabel: "行动方案 / 任务单",
          prompt: "基于上一步情报，结合历史上下文给出 3 条可执行动作与优先级排序。",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
        {
          id: "s3",
          code: "03",
          title: "本地代码实现 / 写入看板",
          role: "开发执行",
          engineId: "antigravity",
          summary: "Antigravity 在本地仓库执行代码改动或自动创建看板任务卡片。",
          outputLabel: "代码 Diff / 看板卡",
          prompt: "将方案拆解为可执行任务卡调用 upsert_task 写入中控台，并推进核心实现。",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
        {
          id: "s4",
          code: "04",
          title: "监工审查 & 推送通知",
          role: "质量门禁",
          engineId: "antigravity",
          summary: "监工核验测试与 diff，通过则放行并推送 Webhook，不通过自动打回上一步。",
          outputLabel: "PASS 放行 / REJECT 打回",
          prompt: "审查最新改动并运行测试，调用 record_supervisor_review 记录审查结论。",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
      ],
    },
    {
      id: "wf_intel_pipeline",
      name: "全自动热点情报流水线",
      subtitle: "定时扫描 4 大领域 → AI 去重提炼 → 写入中控台 → 推送告警",
      category: "intel",
      hasRejectLoop: false,
      steps: [
        {
          id: "i1",
          code: "01",
          title: "多源实时抓取",
          role: "数据采集",
          engineId: "antigravity",
          summary: "拉取 Hacker News、GitHub AI、36Kr、CNBC 与自定义 RSS 最新动态。",
          outputLabel: "原始热点流",
          prompt: "__INTERNAL_REFRESH_FEEDS__",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
        {
          id: "i2",
          code: "02",
          title: "去重与热度评级",
          role: "情报分析",
          engineId: "hermes",
          summary: "过滤低质噪音，按「高热异动 / 重点关注」分级并提炼 2 句话商业影响。",
          outputLabel: "精选 Top 5 情报",
          prompt: "调用 get_console_state 读取最新情报，挑出最值得关注的 3 条并给出简明研判。",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
        {
          id: "i3",
          code: "03",
          title: "热点入库 & 推送手机",
          role: "分发触达",
          engineId: "webhook",
          summary: "将高热异动推送到飞书/钉钉/Telegram，让你不盯屏幕也能秒知大事。",
          outputLabel: "群消息 / 简报卡片",
          prompt: "将本次精选热点摘要以简报卡片格式推送给用户。",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
      ],
    },
    {
      id: "wf_dev_supervisor",
      name: "开发 + 监工自动闭环流",
      subtitle: "拆任务 → 并行编码 → 监工跑测试审查 → 失败打回重写",
      category: "dev",
      hasRejectLoop: true,
      steps: [
        {
          id: "d1",
          code: "01",
          title: "需求拆解派单",
          role: "协调官",
          engineId: "antigravity",
          summary: "把复杂需求拆分为前端/后端清晰任务卡，分配独立分支避免代码冲突。",
          outputLabel: "任务卡 + 分支",
          prompt: "检查当前看板任务，梳理下一步优先级最高的开发任务并更新状态为 in_progress。",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
        {
          id: "d2",
          code: "02",
          title: "并行编码与自测",
          role: "开发突击队",
          engineId: "antigravity",
          summary: "开发 Agent 编写功能代码与单元测试，完成后自动移交监工验收列。",
          outputLabel: "代码提交 + 单测",
          prompt: "执行当前开发中任务并运行本地测试，完成后将任务状态移至 review。",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
        {
          id: "d3",
          code: "03",
          title: "监工代码审查 & 门禁",
          role: "代码监工",
          engineId: "openclaw",
          summary: "独立视角检查 Git diff、安全隐患与测试覆盖；不达标自动打回 Step 02！",
          outputLabel: "PASS / REJECT",
          prompt: "审查最新代码改动与测试结果，调用 record_supervisor_review 写入审查结论。",
          status: "idle",
          lastOutput: "",
          lastLatencyMs: null,
        },
      ],
    },
  ];
}

function defaultState() {
  const ts = nowIso();
  return {
    version: 5,
    lang: process.env.DEFAULT_LANG || "en",
    persona: "all",
    onboardingDone: false,
    theme: "obsidian-studio",
    billing: defaultBilling(),
    gateway: defaultGateway(),
    runs: [],
    repos: [],
    drafts: [],
    skillWrappers: {},
    engines: defaultEngines(),
    workflows: defaultWorkflows(),
    tasks: [
      {
        id: uid("task"),
        title: "搭建多渠道热点定时采集流",
        description: "配置 AI 开源、社媒热搜、财经快讯与竞品 RSS 的自动抓取与去重规则，每小时推送高热条目到中控台。",
        assignee: "热点收集 Agent",
        role: "collector",
        priority: "P1",
        status: "todo",
        repoPath: "",
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: uid("task"),
        title: "配置核心仓库开发监工检查清单",
        description: "添加你的业务项目 Git 路径，由监工 Agent 定时巡检 diff、运行单测并记录审查结论。",
        assignee: "开发监工 Agent",
        role: "supervisor",
        priority: "P0",
        status: "review",
        repoPath: "",
        createdAt: ts,
        updatedAt: ts,
      },
    ],
    reviews: [],
    intel: [],
    sources: defaultSources(),
    dedupRules: { ...DEFAULT_DEDUP_RULES },
    lastPipelineRun: null,
    dispatchLog: [],
  };
}

let writeQueue = Promise.resolve();

function getActiveStateFile() {
  const user = getCurrentUser();
  if (user?.id) {
    const safeId = String(user.id).replace(/[^a-zA-Z0-9_-]/g, "");
    if (safeId) return path.join(DATA_DIR, "users", safeId, "state.json");
  }
  return STATE_FILE;
}

function hydrateState(parsed) {
  const def = defaultState();
  const engines = Array.isArray(parsed.engines) && parsed.engines.length ? parsed.engines : def.engines;
  if (!engines.some((e) => e.id === "hosted_cloud")) {
    engines.unshift(def.engines[0]);
  }
  if (!engines.some((e) => e.id === "easyclaw")) {
    const ecDefault = def.engines.find((e) => e.id === "easyclaw");
    if (ecDefault) engines.splice(1, 0, ecDefault);
  }
  return {
    ...def,
    ...parsed,
    lang: parsed.lang || def.lang,
    billing: { ...def.billing, ...(parsed.billing || {}) },
    gateway: { ...def.gateway, ...(parsed.gateway || {}) },
    runs: Array.isArray(parsed.runs) ? parsed.runs : [],
    engines,
    workflows: Array.isArray(parsed.workflows) && parsed.workflows.length ? parsed.workflows : def.workflows,
    sources: reconcileSources(parsed.sources),
    dedupRules: { ...DEFAULT_DEDUP_RULES, ...(parsed.dedupRules || {}) },
    lastPipelineRun: parsed.lastPipelineRun || null,
  };
}

async function loadState() {
  const user = getCurrentUser();
  if (user?.id && hasSupabaseAdmin()) {
    const remote = await loadUserStateFromSupabase(user);
    if (remote) return hydrateState(remote);
  }
  const file = getActiveStateFile();
  try {
    const raw = await fs.readFile(file, "utf-8");
    const parsed = JSON.parse(raw);
    return hydrateState(parsed);
  } catch {
    const initial = defaultState();
    await saveState(initial);
    return initial;
  }
}

async function saveState(state) {
  const user = getCurrentUser();
  if (user?.id && hasSupabaseAdmin()) {
    await saveUserStateToSupabase(user, state);
  }
  const file = getActiveStateFile();
  writeQueue = writeQueue.then(async () => {
    try {
      await fs.mkdir(path.dirname(file), { recursive: true });
      const tmp = `${file}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(state, null, 2), "utf-8");
      await fs.rename(tmp, file);
    } catch {
      // On ephemeral read-only hosts when Supabase already persisted, ignore local cache write error
    }
  });
  return writeQueue;
}

async function mutateState(fn) {
  const state = await loadState();
  const result = await fn(state);
  await saveState(state);
  return { state, result };
}

// ---------------------------------------------------------------------------
// Antigravity ConversationService live bridge
// ---------------------------------------------------------------------------
function getLsConfig() {
  const address = process.env.ANTIGRAVITY_LS_ADDRESS || "";
  const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN || "";
  return { address, csrf, connected: Boolean(address && csrf) };
}

async function callConversationService(method, body) {
  const { address, csrf, connected } = getLsConfig();
  if (!connected) {
    return { ok: false, reason: "no_env", data: null };
  }
  try {
    const res = await fetch(
      `http://${address}/product.v1.ConversationService/${method}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Connect-Protocol-Version": "1",
          "x-antigravity-csrf-token": csrf,
        },
        body: JSON.stringify(body || {}),
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) {
      return { ok: false, reason: `http_${res.status}`, data: null };
    }
    const data = await res.json();
    return { ok: true, reason: null, data };
  } catch (err) {
    return { ok: false, reason: err?.message || "fetch_failed", data: null };
  }
}

async function fetchLiveConversations() {
  const res = await callConversationService("ListConversations", {
    pageSize: 30,
    includeArchived: false,
  });
  if (!res.ok || !res.data) {
    return { connected: false, reason: res.reason, items: [] };
  }
  const items = (res.data.conversations || []).map((c) => ({
    id: c.id,
    title: c.annotations?.title || c.state?.summary || "未命名对话",
    runState: c.state?.runState || "RUN_STATE_IDLE",
    updateTime: c.state?.updateTime || c.metadata?.createTime || "",
    tags: c.annotations?.tags?.length ? c.annotations.tags : c.metadata?.tags || [],
    pinned: Boolean(c.annotations?.pinned),
    starred: Boolean(c.annotations?.starred),
  }));
  return { connected: true, reason: null, items };
}

// ---------------------------------------------------------------------------
// Skill Discovery, Auto-UI Schema Inference & Installer
// ---------------------------------------------------------------------------
function parseSkillMarkdown(raw, fallbackName) {
  let name = fallbackName;
  let description = "";
  let body = raw;
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (fmMatch) {
    const fm = fmMatch[1];
    body = fmMatch[2] || "";
    const nameM = fm.match(/^name:\s*(.+)$/m);
    if (nameM) name = nameM[1].trim().replace(/^['"]|['"]$/g, "");
    const descMulti = fm.match(/^description:\s*>-?\r?\n((?:[ \t]+.+\r?\n?)+)/m);
    const descSingle = fm.match(/^description:\s*(.+)$/m);
    if (descMulti) {
      description = descMulti[1].replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
    } else if (descSingle) {
      description = descSingle[1].trim().replace(/^['"]|['"]$/g, "");
    }
  }
  const headings = (body.match(/^#{2,3}\s+(.+)$/gm) || [])
    .map((h) => h.replace(/^#{2,3}\s+/, "").trim())
    .filter((h) => h.length > 0 && h.length < 48)
    .slice(0, 6);
  const snippet = body
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[#>*`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 260);
  return { name, description, headings, snippet };
}

function inferDefaultWrapper(skill) {
  const hay = `${skill.name} ${skill.description} ${skill.snippet}`.toLowerCase();
  let icon = "🧩";
  let category = "通用技能";
  let defaultEngine = "antigravity";
  const fields = [];

  if (/git|repo|code|review|supervisor|test|build|debug/.test(hay)) {
    icon = "🛡️";
    category = "开发与监工";
    fields.push({
      key: "repoPath",
      label: "目标仓库 / 目录路径",
      type: "text",
      placeholder: "如 D:\\work\\my-project（留空用当前工作区）",
      defaultValue: "",
    });
  } else if (/intel|news|trend|rss|hot|search|market|finance|competitor|热点|情报/.test(hay)) {
    icon = "🔥";
    category = "热点与情报";
    fields.push({
      key: "topic",
      label: "追踪主题 / 关键词",
      type: "text",
      placeholder: "如 AI Agent、美股科技、竞品动态",
      defaultValue: "",
    });
    fields.push({
      key: "timeRange",
      label: "时间范围",
      type: "select",
      options: ["最近 6 小时", "最近 24 小时", "最近 7 天"],
      defaultValue: "最近 24 小时",
    });
  } else if (/ui|design|html|widget|app|frontend|style|页面|像素/.test(hay)) {
    icon = "🎨";
    category = "UI 与前端";
    fields.push({
      key: "style",
      label: "视觉风格偏好",
      type: "select",
      options: ["像素工作室风", "极简现代", "赛博霓虹", "浅色治愈"],
      defaultValue: "像素工作室风",
    });
  } else if (/mail|gmail|doc|write|article|blog|copy|小红书|公众号|文案/.test(hay)) {
    icon = "✍️";
    category = "内容与办公";
    fields.push({
      key: "tone",
      label: "语气 / 风格",
      type: "select",
      options: ["专业干练", "爆款种草", "深度研报", "轻松口语"],
      defaultValue: "专业干练",
    });
  } else if (/schedule|cron|automation|workflow|定时/.test(hay)) {
    icon = "⏱️";
    category = "自动化调度";
    fields.push({
      key: "cadence",
      label: "执行频率",
      type: "select",
      options: ["每 30 分钟", "每小时", "每天 09:00", "每周一 09:00"],
      defaultValue: "每天 09:00",
    });
  }

  fields.push({
    key: "goal",
    label: "本次任务要求 / 输入内容",
    type: "textarea",
    placeholder: `告诉 ${skill.name} 你想完成什么…`,
    defaultValue: "",
  });

  return {
    displayName: skill.name,
    icon,
    category,
    defaultEngine,
    fields,
  };
}

async function scanSkillsFromDir(baseDir, scope, pluginName = "") {
  const found = [];
  try {
    const entries = await fs.readdir(baseDir, { withFileTypes: true });
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      const skillFile = path.join(baseDir, ent.name, "SKILL.md");
      try {
        const raw = await fs.readFile(skillFile, "utf-8");
        const parsed = parseSkillMarkdown(raw, ent.name);
        const id = `${scope}:${pluginName ? `${pluginName}/` : ""}${ent.name}`;
        found.push({
          id,
          slug: ent.name,
          scope,
          pluginName,
          filePath: skillFile,
          name: parsed.name,
          description: parsed.description,
          headings: parsed.headings,
          snippet: parsed.snippet,
        });
      } catch {
        // skip folders without SKILL.md
      }
    }
  } catch {
    // dir may not exist
  }
  return found;
}

async function discoverAllSkills(state) {
  const all = [];
  // Load state-persisted skills first (works identically on Vercel serverless + Supabase)
  const installedMap = state?.installedSkills || {};
  for (const [slug, entry] of Object.entries(installedMap)) {
    if (!entry?.markdown) continue;
    const parsed = parseSkillMarkdown(entry.markdown, slug);
    all.push({
      id: `user:${slug}`,
      slug,
      scope: "user",
      pluginName: "",
      filePath: path.join(USER_SKILLS_DIR, slug, "SKILL.md"),
      name: parsed.name,
      description: parsed.description,
      headings: parsed.headings,
      snippet: parsed.snippet,
    });
  }

  all.push(...(await scanSkillsFromDir(USER_SKILLS_DIR, "user")));
  all.push(...(await scanSkillsFromDir(path.join(PLUGIN_ROOT, "skills"), "plugin", "agent-command-center")));

  // In public Web SaaS mode, never scan host OS directories (EasyClaw / MyClaw / OpenClaw / local plugins)
  if (!isPublicWebMode()) {
    const home = HOME_DIR;
    const externalSkillRoots = [
      { dir: path.join(EASYCLAW_DIR, "skills"), scope: "claw", label: "EasyClaw" },
      { dir: path.join(EASYCLAW_DIR, "bundled-skills"), scope: "claw", label: "EasyClaw" },
      { dir: path.join(EASYCLAW_DIR, "workspace", "skills"), scope: "claw", label: "EasyClaw" },
      { dir: path.join(home, ".myclaw", "skills"), scope: "claw", label: "MyClaw" },
      { dir: path.join(home, ".myclaw", "workspace", "skills"), scope: "claw", label: "MyClaw" },
      { dir: path.join(home, ".openclaw", "skills"), scope: "claw", label: "OpenClaw" },
      { dir: path.join(home, ".openclaw", "workspace", "skills"), scope: "claw", label: "OpenClaw" },
      { dir: path.join(home, ".hermes", "skills"), scope: "hermes", label: "Hermes" },
      { dir: path.join(home, ".claude", "skills"), scope: "user", label: "Claude" },
    ];
    try {
      const ecEntries = await fs.readdir(EASYCLAW_DIR, { withFileTypes: true });
      for (const ent of ecEntries) {
        if (ent.isDirectory() && ent.name.startsWith("workspace-")) {
          externalSkillRoots.push({
            dir: path.join(EASYCLAW_DIR, ent.name, "skills"),
            scope: "claw",
            label: `EasyClaw/${ent.name.replace(/^workspace-/, "")}`,
          });
        }
      }
    } catch {
      // EasyClaw dir may not exist
    }
    for (const root of externalSkillRoots) {
      all.push(...(await scanSkillsFromDir(root.dir, root.scope, root.label)));
    }

    try {
      const plugins = await fs.readdir(USER_PLUGINS_DIR, { withFileTypes: true });
      for (const p of plugins) {
        if (!p.isDirectory()) continue;
        const pSkills = await scanSkillsFromDir(
          path.join(USER_PLUGINS_DIR, p.name, "skills"),
          "plugin",
          p.name
        );
        all.push(...pSkills);
      }
    } catch {
      // ignore
    }

    all.push(...(await scanSkillsFromDir(BUILTIN_SKILLS_DIR, "builtin")));
  }

  // Deduplicate by resolved filePath
  const seenPaths = new Set();
  const unique = [];
  for (const sk of all) {
    const key = path.resolve(sk.filePath).toLowerCase();
    if (seenPaths.has(key)) continue;
    seenPaths.add(key);
    unique.push(sk);
  }

  const wrappers = state.skillWrappers || {};
  return unique.map((sk) => {
    const auto = inferDefaultWrapper(sk);
    const saved = wrappers[sk.id] || {};
    return {
      ...sk,
      customized: Boolean(wrappers[sk.id]),
      ui: {
        ...auto,
        ...saved,
        fields: Array.isArray(saved.fields) && saved.fields.length ? saved.fields : auto.fields,
      },
    };
  });
}

function toRawSkillUrl(urlStr) {
  const u = urlStr.trim();
  const ghBlob = u.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
  if (ghBlob) {
    return `https://raw.githubusercontent.com/${ghBlob[1]}/${ghBlob[2]}/${ghBlob[3]}`;
  }
  return u;
}

// ---------------------------------------------------------------------------
// Scheduled Sidecars Reader (read-only) & Creator (writes sidecar.json only)
// ---------------------------------------------------------------------------
async function listSchedules() {
  const schedules = [];
  try {
    const entries = await fs.readdir(SIDECARS_DIR, { withFileTypes: true });
    for (const ent of entries) {
      if (!ent.isDirectory()) continue;
      const filePath = path.join(SIDECARS_DIR, ent.name, "sidecar.json");
      try {
        const raw = await fs.readFile(filePath, "utf-8");
        const cfg = JSON.parse(raw);
        if (cfg.builtin === "schedule") {
          const args = Array.isArray(cfg.args) ? cfg.args : [];
          const dashIdx = args.indexOf("--");
          const prompt = dashIdx >= 0 ? args.slice(dashIdx + 1).join(" ") : "";
          schedules.push({
            id: ent.name,
            displayName: cfg.display_name || ent.name,
            description: cfg.description || "",
            cron: args[0] || "",
            prompt,
            filePath,
          });
        }
      } catch {
        // Skip invalid sidecar.json
      }
    }
  } catch {
    // Sidecars dir may not exist yet
  }
  return schedules;
}

// ---------------------------------------------------------------------------
// Git Repository Scanner (safe execFile, read-only)
// ---------------------------------------------------------------------------
async function runGit(repoPath, args) {
  const { stdout } = await execFileAsync("git", args, {
    cwd: repoPath,
    timeout: 8000,
    windowsHide: true,
    maxBuffer: 512 * 1024,
  });
  return stdout.trim();
}

async function scanGitRepo(repoPath) {
  const resolved = path.resolve(repoPath);
  const stat = await fs.stat(resolved);
  if (!stat.isDirectory()) {
    throw new Error(`路径不是文件夹: ${resolved}`);
  }
  let isGit = false;
  try {
    const inside = await runGit(resolved, ["rev-parse", "--is-inside-work-tree"]);
    isGit = inside === "true";
  } catch {
    isGit = false;
  }
  if (!isGit) {
    return {
      isGit: false,
      branch: "-",
      dirtyCount: 0,
      changedFiles: [],
      diffStat: "",
      recentCommits: [],
      scannedAt: nowIso(),
    };
  }
  const [branch, statusRaw, diffStat, logRaw] = await Promise.all([
    runGit(resolved, ["branch", "--show-current"]).catch(() => "detached"),
    runGit(resolved, ["status", "--short"]).catch(() => ""),
    runGit(resolved, ["diff", "--stat"]).catch(() => ""),
    runGit(resolved, ["log", "-n", "6", "--pretty=format:%h|%s|%cr|%an"]).catch(() => ""),
  ]);
  const changedFiles = statusRaw
    ? statusRaw
        .split(/\r?\n/)
        .filter(Boolean)
        .slice(0, 25)
        .map((line) => ({
          code: line.slice(0, 2).trim() || "M",
          file: line.slice(3).trim(),
        }))
    : [];
  const recentCommits = logRaw
    ? logRaw
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          const [hash, subject, relTime, author] = line.split("|");
          return { hash, subject, relTime, author };
        })
    : [];
  return {
    isGit: true,
    branch: branch || "HEAD",
    dirtyCount: changedFiles.length,
    changedFiles,
    diffStat: diffStat.slice(0, 1200),
    recentCommits,
    scannedAt: nowIso(),
  };
}

// Real-time Intel Fetchers, Deduplication & Scoring live in ./intel-pipeline.mjs

// ---------------------------------------------------------------------------
// Build full console snapshot (capped well below 1 MiB)
// ---------------------------------------------------------------------------
async function inspectLocalEasyClaw() {
  const cfgPath = path.join(EASYCLAW_DIR, "easyclaw.json");
  const cliPath = path.join(EASYCLAW_DIR, "easyclawcli.cmd");
  const mcpPath = path.join(EASYCLAW_DIR, "mcp-config.json");
  try {
    const raw = await fs.readFile(cfgPath, "utf-8");
    const cfg = JSON.parse(raw);
    const port = cfg.gateway?.port || 10089;
    const agents = (cfg.agents?.list || []).map((a) => ({
      id: a.id,
      name: a.name || a.id,
      isDefault: Boolean(a.default),
    }));
    let online = false;
    try {
      const r = await fetch(`http://127.0.0.1:${port}/health`, {
        signal: AbortSignal.timeout(1200),
      });
      online = r.ok;
    } catch {
      online = false;
    }
    let mcpLinked = false;
    try {
      const mcpRaw = await fs.readFile(mcpPath, "utf-8");
      const mcpCfg = JSON.parse(mcpRaw);
      mcpLinked = Boolean(mcpCfg?.mcpServers?.["agent-command-center"]);
    } catch {
      mcpLinked = false;
    }
    return {
      installed: true,
      online,
      port,
      cliPath,
      configPath: cfgPath,
      mcpConfigPath: mcpPath,
      mcpLinked,
      agents,
    };
  } catch {
    return {
      installed: false,
      online: false,
      port: 10089,
      cliPath,
      configPath: cfgPath,
      mcpConfigPath: mcpPath,
      mcpLinked: false,
      agents: [],
    };
  }
}

async function buildSnapshot(extra = {}) {
  const [state, conversations, schedules, easyclaw] = await Promise.all([
    loadState(),
    fetchLiveConversations(),
    listSchedules(),
    inspectLocalEasyClaw(),
  ]);
  const skills = await discoverAllSkills(state);
  const runningCount = conversations.items.filter(
    (c) => c.runState === "RUN_STATE_RUNNING"
  ).length;
  const rejectCount = state.reviews.filter((r) => r.status === "reject").length;
  const hotIntelCount = state.intel.filter((i) => i.urgency === "hot").length;

  const { gateway: effectiveGateway, billing } = getEffectiveGatewayAndBilling(state);
  ensureDailyCounter(billing);
  const rawUser = getCurrentUser();
  const currentUser = rawUser?.id
    ? { id: rawUser.id, email: rawUser.email || "", name: rawUser.name || "", avatar: rawUser.avatar || "" }
    : null;
  const supaCfg = getSupabaseConfig();
  const publicMode = isPublicWebMode();

  return {
    meta: {
      updatedAt: nowIso(),
      dataDir: publicMode ? "" : DATA_DIR,
      pluginRoot: publicMode ? "" : PLUGIN_ROOT,
      serverEntry: publicMode ? "" : path.join(PLUGIN_ROOT, "src", "server.mjs"),
      userSkillsDir: publicMode ? "" : USER_SKILLS_DIR,
      publicMode,
      auth: {
        enabled: supaCfg.enabled,
        user: currentUser,
      },
      lang: state.lang || "en",
      persona: state.persona || "all",
      onboardingDone: Boolean(state.onboardingDone),
      theme: state.theme || "obsidian-studio",
      liveApiConnected: publicMode ? false : conversations.connected,
      liveApiReason: conversations.reason,
      easyclaw: publicMode ? { installed: false, online: false, agents: [] } : easyclaw,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai",
    },
    kpis: {
      runningAgents: runningCount,
      totalConversations: conversations.items.length,
      activeTasks: state.tasks.filter((t) => t.status !== "done").length,
      reviewTasks: state.tasks.filter((t) => t.status === "review").length,
      rejectAlerts: rejectCount,
      totalIntel: state.intel.length,
      hotIntel: hotIntelCount,
      schedulesCount: schedules.length,
      draftsCount: (state.drafts || []).length,
      enginesReady: (state.engines || []).filter((e) => e.enabled && (e.lastStatus === "ready" || e.kind === "antigravity" || e.kind === "hosted_cloud")).length,
      workflowsCount: (state.workflows || []).length,
      skillsCount: skills.length,
      credits: billing.credits ?? 50,
    },
    billing: {
      plan: billing.plan || "free",
      credits: billing.credits ?? 50,
      totalSpentCredits: billing.totalSpentCredits || 0,
      totalEstimatedCostUsd: Number((billing.totalEstimatedCostUsd || 0).toFixed(4)),
      dailyCapCredits: billing.dailyCapCredits || 200,
      todaySpentCredits: billing.todaySpentCredits || 0,
      byokEnabled: Boolean(billing.byokEnabled),
      tierCosts: TIER_CREDIT_COST,
      plans: getPublicPlans(),
      transactions: (billing.transactions || []).slice(0, 20),
    },
    gateway: sanitizeGateway(effectiveGateway),
    runs: (state.runs || []).slice(0, 25),
    conversations: conversations.items.slice(0, 30),
    dispatchLog: state.dispatchLog.slice(0, 20),
    drafts: (state.drafts || []).slice(0, 30),
    skills: skills.slice(0, 60),
    engines: (state.engines || []).map((e) => ({
      ...e,
      lastStatus: e.kind === "easyclaw" ? (easyclaw.online ? "ready" : easyclaw.installed ? "offline" : "unconfigured") : e.lastStatus,
      endpoint: e.kind === "easyclaw" && easyclaw.installed ? `http://127.0.0.1:${easyclaw.port}` : e.endpoint,
      hasToken: Boolean(e.token),
      token: e.token ? "••••••••" : "",
    })),
    workflows: (state.workflows || []).slice(0, 12),
    repos: state.repos.slice(0, 15),
    tasks: state.tasks.slice(0, 60),
    reviews: state.reviews.slice(0, 40),
    intel: state.intel.slice(0, 60),
    sources: state.sources.slice(0, 30),
    dedupRules: state.dedupRules || DEFAULT_DEDUP_RULES,
    lastPipelineRun: state.lastPipelineRun || null,
    schedules,
    ...extra,
  };
}

// ---------------------------------------------------------------------------
// MCP Server Setup
// ---------------------------------------------------------------------------
const server = new McpServer({
  name: "agent-command-center",
  version: "4.0.0",
});

// Capture every registered tool so the standalone Web SaaS server shares 100% of handlers
export const toolRegistry = new Map();
const _origRegisterTool = server.registerTool.bind(server);
server.registerTool = (name, config, cb) => {
  toolRegistry.set(name, { config, cb });
  return _origRegisterTool(name, config, cb);
};

export async function applyBillingTopup({ planId, credits, amountUsd, label, orderId }) {
  const plan = CREDIT_PLANS.find((p) => p.id === planId);
  const addCredits = Number(credits || plan?.credits || 500);
  const nextPlan = plan?.id === "pro" ? "pro" : plan?.id === "starter" ? "starter" : undefined;
  const user = getCurrentUser();

  let duplicate = false;
  let remoteNewCredits = null;
  if (user?.id && orderId && hasSupabaseAdmin()) {
    const rpcRes = await topupCreditsInSupabase({
      userId: user.id,
      orderId,
      credits: addCredits,
      amountUsd: amountUsd ?? plan?.priceUsd ?? 0,
      plan: nextPlan || "starter",
      label: label || `Top-up: ${plan?.nameEn || planId || "Credits"} (+${addCredits} Credits)`,
    });
    if (rpcRes) {
      if (!rpcRes.applied) duplicate = true;
      remoteNewCredits = rpcRes.newCredits;
    }
  }

  await mutateState((state) => {
    if (!state.billing) state.billing = defaultBilling();
    if (!Array.isArray(state.billing.processedOrderIds)) state.billing.processedOrderIds = [];
    if (duplicate || (orderId && state.billing.processedOrderIds.includes(orderId))) {
      duplicate = true;
      if (remoteNewCredits !== null) state.billing.credits = remoteNewCredits;
      return;
    }
    if (orderId) {
      state.billing.processedOrderIds.unshift(orderId);
      state.billing.processedOrderIds = state.billing.processedOrderIds.slice(0, 200);
    }
    state.billing.credits = remoteNewCredits !== null ? remoteNewCredits : (state.billing.credits || 0) + addCredits;
    if (nextPlan && state.billing.plan !== "pro") {
      state.billing.plan = nextPlan;
    }
    if (!Array.isArray(state.billing.transactions)) state.billing.transactions = [];
    state.billing.transactions.unshift({
      id: uid("tx"),
      orderId: orderId || undefined,
      type: "topup",
      creditsDelta: addCredits,
      costUsd: amountUsd ?? plan?.priceUsd ?? 0,
      label: label || `Top-up: ${plan?.nameEn || planId || "Credits"} (+${addCredits} Credits)`,
      modelUsed: "-",
      createdAt: nowIso(),
    });
    state.billing.transactions = state.billing.transactions.slice(0, 60);
  });
  return buildSnapshot({ topupDuplicate: duplicate });
}

// UI Resource
registerAppResource(
  server,
  "Agent Command Center Console",
  APP_URI,
  {
    description: "多 Agent 可视化指挥中控台 UI",
    _meta: {
      ui: {
        prefersBorder: false,
      },
    },
  },
  async () => {
    let html;
    try {
      html = await fs.readFile(HTML_PATH, "utf-8");
    } catch (err) {
      html = `<!doctype html><html><body><p>UI bundle missing at ${HTML_PATH}: ${err.message}</p></body></html>`;
    }
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: { ui: { prefersBorder: false } },
        },
      ],
    };
  }
);

// Primary UI Entrypoint Tool (aux_pane + global sidebar full-page + inline)
registerAppTool(
  server,
  "open_command_center",
  {
    title: "Agent 中控台",
    description:
      "打开多 Agent 可视化指挥中控台，查看实时 Agent 雷达、一键派发新 Agent、开发监工 Git/测试审查、任务流转看板及全领域热点情报流。",
    inputSchema: {
      tab: z
        .enum(["radar", "skills", "workflow", "engines", "drafts", "supervisor", "kanban", "intel"])
        .optional()
        .describe("初始打开的视图标签: radar | skills | workflow | engines | drafts | supervisor | kanban | intel"),
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      "com.google.antigravity/ui": {
        entrypoints: [
          { type: "aux_pane", title: "Agent 中控台" },
          { type: "global", title: "Agent 中控台" },
        ],
      },
    },
  },
  async (args) => {
    const snapshot = await buildSnapshot({ initialTab: args?.tab || "radar" });
    return {
      content: [
        {
          type: "text",
          text: `已打开 Agent 中控台：运行中对话 ${snapshot.kpis.runningAgents} 个，活跃任务 ${snapshot.kpis.activeTasks} 条，情报 ${snapshot.kpis.totalIntel} 条，定时任务 ${snapshot.kpis.schedulesCount} 个。`,
        },
      ],
      structuredContent: snapshot,
    };
  }
);

// Model + App Tool: Get Console State
server.registerTool(
  "get_console_state",
  {
    title: "获取中控台实时状态",
    description: "读取当前多 Agent 中控台的任务看板、监工审查记录、热点情报流与活跃对话状态。",
    inputSchema: {},
  },
  async () => {
    const snapshot = await buildSnapshot();
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              kpis: snapshot.kpis,
              tasksCount: snapshot.tasks.length,
              latestIntel: snapshot.intel.slice(0, 5).map((i) => `[${i.category}] ${i.title}`),
              latestReviews: snapshot.reviews.slice(0, 5).map((r) => `[${r.status}] ${r.agentName}: ${r.summary}`),
            },
            null,
            2
          ),
        },
      ],
      structuredContent: snapshot,
    };
  }
);

// Model + App Tool: Publish Intel Item (called by Hot-Intel Collector Agents & UI)
server.registerTool(
  "publish_intel_item",
  {
    title: "发布热点情报到中控台",
    description: "将收集到的即时热点、科技开源、社媒热搜、财经异动或竞品动态写入中控台情报流。",
    inputSchema: {
      title: z.string().min(1).describe("情报标题"),
      category: z
        .enum(["ai_tech", "social_trend", "finance", "competitor"])
        .describe("分类: ai_tech | social_trend | finance | competitor"),
      urgency: z
        .enum(["hot", "watch", "normal"])
        .optional()
        .describe("热度等级: hot(高热/异动) | watch(关注) | normal(常规)"),
      source: z.string().optional().describe("来源名称"),
      url: z.string().optional().describe("原文链接"),
      summary: z.string().optional().describe("核心摘要与业务影响"),
    },
  },
  async (args) => {
    const { result } = await mutateState((state) => {
      const dedupRules = { ...DEFAULT_DEDUP_RULES, ...(state.dedupRules || {}) };
      const cleanTitle = decodeEntities(args.title || "").trim();
      const cleanSummary = decodeEntities(args.summary || "").trim();
      const cleanUrl = (args.url || "").trim();
      const dup = isDuplicateIntel(
        { title: cleanTitle, url: cleanUrl, category: args.category },
        state.intel,
        dedupRules
      );
      if (dup.duplicate) {
        return { skipped: true, reason: dup.reason, title: cleanTitle, category: args.category };
      }

      const graded = scoreAndGradeItem(
        {
          title: cleanTitle,
          category: args.category,
          summary: cleanSummary,
          baseScore: args.urgency === "hot" ? 76 : args.urgency === "normal" ? 30 : 50,
        },
        DEFAULT_SCORING_RULES
      );
      const item = {
        id: uid("intel"),
        title: cleanTitle,
        category: args.category,
        urgency: args.urgency || graded.urgency,
        heatScore: graded.heatScore,
        source: (args.source || "热点收集 Agent").trim(),
        url: cleanUrl,
        summary: cleanSummary,
        createdAt: nowIso(),
      };
      state.intel.unshift(item);
      state.intel = state.intel.slice(0, DEFAULT_SCORING_RULES.maxStoredIntel);
      return { skipped: false, item };
    });
    const snapshot = await buildSnapshot();
    const msg = result.skipped
      ? `去重跳过重复情报「${result.title}」(${result.reason})`
      : `已发布情报「${result.item.title}」(${result.item.category}, ${result.item.urgency})`;
    return {
      content: [{ type: "text", text: msg }],
      structuredContent: snapshot,
    };
  }
);

// Model + App Tool: Record Supervisor Review (called by Dev Supervisor Agents & UI)
server.registerTool(
  "record_supervisor_review",
  {
    title: "记录开发监工审查结论",
    description: "将代码审查、单测结果和是否打回修改的结论写入开发监工面板。",
    inputSchema: {
      repoPath: z.string().optional().describe("项目仓库路径"),
      branch: z.string().optional().describe("检查分支名"),
      agentName: z.string().min(1).describe("被检查的开发 Agent 或模块名"),
      status: z.enum(["pass", "reject", "warn"]).describe("审查结论: pass | reject | warn"),
      testSummary: z.string().optional().describe("测试结果摘要，如 24/24 passed"),
      summary: z.string().min(1).describe("审查核心结论"),
      issues: z.array(z.string()).optional().describe("发现的问题清单"),
    },
  },
  async (args) => {
    const { result } = await mutateState((state) => {
      const review = {
        id: uid("rev"),
        repoPath: (args.repoPath || "").trim(),
        branch: (args.branch || "").trim(),
        agentName: args.agentName.trim(),
        status: args.status,
        testSummary: (args.testSummary || "未提供").trim(),
        summary: args.summary.trim(),
        issues: Array.isArray(args.issues) ? args.issues.filter(Boolean) : [],
        createdAt: nowIso(),
      };
      state.reviews.unshift(review);
      state.reviews = state.reviews.slice(0, 80);
      return review;
    });
    const snapshot = await buildSnapshot();
    return {
      content: [
        {
          type: "text",
          text: `已记录监工审查 [${result.status.toUpperCase()}] ${result.agentName}: ${result.summary}`,
        },
      ],
      structuredContent: snapshot,
    };
  }
);

// Model + App Tool: Create / Update Kanban Task
server.registerTool(
  "upsert_task",
  {
    title: "新增或更新任务看板卡片",
    description: "在任务流转看板中创建任务，或更新任务状态（todo -> in_progress -> review -> done）。",
    inputSchema: {
      id: z.string().optional().describe("已有任务 ID；省略则新建"),
      title: z.string().optional().describe("任务标题（新建时必填）"),
      description: z.string().optional().describe("任务说明与验收标准"),
      assignee: z.string().optional().describe("指派给哪个 Agent"),
      role: z.enum(["dev", "supervisor", "collector", "general"]).optional(),
      priority: z.enum(["P0", "P1", "P2"]).optional(),
      status: z.enum(["todo", "in_progress", "review", "done"]).optional(),
      repoPath: z.string().optional(),
    },
  },
  async (args) => {
    const { result } = await mutateState((state) => {
      const ts = nowIso();
      if (args.id) {
        const existing = state.tasks.find((t) => t.id === args.id);
        if (existing) {
          if (args.title !== undefined) existing.title = args.title.trim();
          if (args.description !== undefined) existing.description = args.description.trim();
          if (args.assignee !== undefined) existing.assignee = args.assignee.trim();
          if (args.role !== undefined) existing.role = args.role;
          if (args.priority !== undefined) existing.priority = args.priority;
          if (args.status !== undefined) existing.status = args.status;
          if (args.repoPath !== undefined) existing.repoPath = args.repoPath.trim();
          existing.updatedAt = ts;
          return existing;
        }
      }
      const created = {
        id: uid("task"),
        title: (args.title || "未命名任务").trim(),
        description: (args.description || "").trim(),
        assignee: (args.assignee || "开发 Agent").trim(),
        role: args.role || "dev",
        priority: args.priority || "P1",
        status: args.status || "todo",
        repoPath: (args.repoPath || "").trim(),
        createdAt: ts,
        updatedAt: ts,
      };
      state.tasks.unshift(created);
      return created;
    });
    const snapshot = await buildSnapshot();
    return {
      content: [{ type: "text", text: `任务「${result.title}」已保存 (${result.status})` }],
      structuredContent: snapshot,
    };
  }
);

// ---------------------------------------------------------------------------
// App-only Tools (hidden from model, invoked by the Console UI)
// ---------------------------------------------------------------------------
const APP_ONLY = { ui: { visibility: ["app"] } };

registerAppTool(
  server,
  "app_refresh_state",
  {
    description: "Refresh full console snapshot",
    inputSchema: {},
    _meta: APP_ONLY,
  },
  async () => {
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "ok" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_set_theme",
  {
    description: "Persist selected pixel studio UI theme",
    inputSchema: {
      theme: z.enum([
        "obsidian-studio",
        "cyber-bunker",
        "sunlit-atelier",
        "retro-guild",
        "gameboy-lab",
      ]),
    },
    _meta: APP_ONLY,
  },
  async ({ theme }) => {
    await mutateState((state) => {
      state.theme = theme;
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: `theme_${theme}` }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_save_draft",
  {
    description: "Save a reusable command/prompt draft for an agent",
    inputSchema: {
      agentId: z.string().min(1),
      agentName: z.string().min(1),
      model: z.string().optional(),
      prompt: z.string().min(1),
    },
    _meta: APP_ONLY,
  },
  async ({ agentId, agentName, model, prompt }) => {
    await mutateState((state) => {
      if (!Array.isArray(state.drafts)) state.drafts = [];
      state.drafts.unshift({
        id: uid("draft"),
        agentId,
        agentName,
        model: model || "flash",
        prompt: prompt.trim(),
        createdAt: nowIso(),
      });
      state.drafts = state.drafts.slice(0, 40);
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "draft_saved" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_delete_draft",
  {
    description: "Delete a saved prompt draft",
    inputSchema: { draftId: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ draftId }) => {
    await mutateState((state) => {
      state.drafts = (state.drafts || []).filter((d) => d.id !== draftId);
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "draft_deleted" }], structuredContent: snapshot };
  }
);

// ---------------------------------------------------------------------------
// External Engine Dispatch (OpenClaw/MyClaw, Hermes Gateway, Custom Webhook)
// ---------------------------------------------------------------------------
function getEffectiveGatewayAndBilling(state) {
  const baseGw = state.gateway || defaultGateway();
  const baseBill = state.billing || defaultBilling();
  const guestByok = getCurrentUser()?.guestByok;
  if (!guestByok?.apiKey) {
    return { gateway: baseGw, billing: baseBill };
  }
  return {
    gateway: {
      ...baseGw,
      provider: guestByok.provider || baseGw.provider,
      baseUrl: guestByok.baseUrl || baseGw.baseUrl,
      fastModel: guestByok.fastModel || baseGw.fastModel,
      proModel: guestByok.proModel || baseGw.proModel,
      apiKey: guestByok.apiKey,
    },
    billing: {
      ...baseBill,
      byokEnabled: guestByok.byokEnabled !== false,
    },
  };
}

async function executeAgainstEngine(engine, { title, prompt, model, role, tags }) {
  const started = Date.now();
  if (engine?.kind === "hosted_cloud") {
    const state = await loadState();
    const { gateway, billing } = getEffectiveGatewayAndBilling(state);
    const tier = model || (role === "collector" ? "flash" : "pro");
    const res = await runHostedCompletion({
      gateway,
      billing,
      tier,
      title,
      systemPrompt:
        "You are an autonomous specialist inside Fox AI Office. Respond clearly with structured Markdown, concise actionable takeaways, and clean formatting.",
      userPrompt: prompt,
    });

    await mutateState((st) => {
      if (!st.billing) st.billing = defaultBilling();
      ensureDailyCounter(st.billing);
      if (res.ok && res.creditsCharged > 0) {
        st.billing.credits = Math.max(0, (st.billing.credits || 0) - res.creditsCharged);
        st.billing.totalSpentCredits = (st.billing.totalSpentCredits || 0) + res.creditsCharged;
        st.billing.todaySpentCredits = (st.billing.todaySpentCredits || 0) + res.creditsCharged;
        st.billing.totalEstimatedCostUsd = (st.billing.totalEstimatedCostUsd || 0) + (res.costUsd || 0);
        if (!Array.isArray(st.billing.transactions)) st.billing.transactions = [];
        st.billing.transactions.unshift({
          id: uid("tx"),
          type: "spend",
          creditsDelta: -res.creditsCharged,
          costUsd: res.costUsd || 0,
          label: title,
          modelUsed: res.modelUsed,
          createdAt: nowIso(),
        });
        st.billing.transactions = st.billing.transactions.slice(0, 60);
      }
      if (!Array.isArray(st.runs)) st.runs = [];
      st.runs.unshift({
        id: uid("run"),
        title,
        role: role || "custom",
        engine: "hosted_cloud",
        model: res.modelUsed,
        creditsCharged: res.creditsCharged || 0,
        costUsd: res.costUsd || 0,
        prompt: prompt.slice(0, 400),
        output: res.output,
        status: !res.ok ? "error" : res.simulated ? "simulated" : "ok",
        latencyMs: res.latencyMs,
        createdAt: nowIso(),
      });
      st.runs = st.runs.slice(0, 40);
    });

    return {
      ok: res.ok,
      engineKind: "hosted_cloud",
      simulated: Boolean(res.simulated),
      creditsCharged: res.creditsCharged || 0,
      modelUsed: res.modelUsed,
      output: res.output,
      latencyMs: res.latencyMs,
    };
  }

  if (engine?.kind === "easyclaw") {
    const ec = await inspectLocalEasyClaw();
    if (!ec.installed) {
      return {
        ok: false,
        engineKind: "easyclaw",
        output: `未在本机检测到 EasyClaw (${EASYCLAW_DIR})`,
        latencyMs: Date.now() - started,
      };
    }
    const targetAgent = engine.agentId || "main";
    try {
      const cliArgs = [
        "/c",
        ec.cliPath,
        "agent",
        "--agent",
        targetAgent,
        "--message",
        prompt,
        "--json",
        "--timeout",
        "120",
      ];
      const { stdout, stderr } = await execFileAsync("cmd.exe", cliArgs, {
        cwd: EASYCLAW_DIR,
        timeout: 125000,
        windowsHide: true,
        maxBuffer: 4 * 1024 * 1024,
      });
      const combined = (stdout || "").trim() || (stderr || "").trim();
      // Extract last JSON object if EasyClaw prints [EnterpriseResources] prelude before JSON
      let outputText = combined;
      const jsonStart = combined.indexOf("{");
      if (jsonStart >= 0) {
        const tail = combined.slice(jsonStart);
        // Find outermost balanced JSON or try last JSON block
        try {
          const parsed = JSON.parse(tail);
          outputText =
            parsed?.reply ||
            parsed?.text ||
            parsed?.output ||
            parsed?.message?.content ||
            parsed?.result?.payloads?.map((p) => p.text).filter(Boolean).join("\n\n") ||
            parsed?.payloads?.map((p) => p.text).filter(Boolean).join("\n\n") ||
            JSON.stringify(parsed, null, 2);
        } catch {
          // Try parsing from last line starting with {
          const idx = combined.lastIndexOf("\n{");
          if (idx >= 0) {
            try {
              const parsed = JSON.parse(combined.slice(idx + 1));
              outputText =
                parsed?.reply ||
                parsed?.text ||
                parsed?.result?.payloads?.map((p) => p.text).filter(Boolean).join("\n\n") ||
                parsed?.payloads?.map((p) => p.text).filter(Boolean).join("\n\n") ||
                JSON.stringify(parsed, null, 2);
            } catch {
              // keep raw output
            }
          }
        }
      }
      return {
        ok: true,
        engineKind: "easyclaw",
        output: String(outputText).slice(0, 4000) || `EasyClaw (${targetAgent}) 执行完成`,
        latencyMs: Date.now() - started,
      };
    } catch (err) {
      return {
        ok: false,
        engineKind: "easyclaw",
        output: `调用 EasyClaw (${targetAgent}) 失败: ${(err?.stderr || err?.stdout || err?.message || "exec_error").slice(0, 500)}`,
        latencyMs: Date.now() - started,
      };
    }
  }

  if (!engine || engine.kind === "antigravity") {
    const createRes = await callConversationService("CreateConversation", {
      title,
      model: model || (role === "collector" ? "flash" : "pro"),
      tags: Array.from(new Set(["command-center", role || "workflow", ...(tags || [])])),
      prompt: [{ text: prompt }],
    });
    return {
      ok: createRes.ok,
      engineKind: "antigravity",
      conversationId: createRes.ok ? createRes.data?.conversation?.id || null : null,
      output: createRes.ok
        ? `已拉起 Antigravity 后台对话 (${createRes.data?.conversation?.id?.slice(0, 8) || "ok"})`
        : `未直连 LS (${createRes.reason || "offline"})`,
      fallbackToHostMessage: !createRes.ok,
      latencyMs: Date.now() - started,
    };
  }

  if (!engine.endpoint) {
    return {
      ok: false,
      engineKind: engine.kind,
      output: `${engine.name} 尚未配置 Endpoint 地址，请先在「引擎网关」中填写。`,
      latencyMs: Date.now() - started,
    };
  }

  const headers = { "Content-Type": "application/json" };
  if (engine.token) {
    headers["Authorization"] = `Bearer ${engine.token}`;
  }

  try {
    if (engine.kind === "openclaw") {
      headers["Idempotency-Key"] = uid("claw");
      const res = await fetch(engine.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          message: prompt,
          agentId: engine.agentId || "main",
          metadata: { source: "agent-command-center", title },
        }),
        signal: AbortSignal.timeout(15000),
      });
      const text = await res.text();
      return {
        ok: res.ok,
        engineKind: "openclaw",
        output: res.ok
          ? (text.slice(0, 500) || `MyClaw/OpenClaw 已接收任务 (HTTP ${res.status})`)
          : `HTTP ${res.status}: ${text.slice(0, 300)}`,
        latencyMs: Date.now() - started,
      };
    }

    if (engine.kind === "hermes") {
      headers["X-Hermes-Session-Key"] = `acc-${engine.agentId || "main"}`;
      const res = await fetch(engine.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: engine.model || "hermes",
          messages: [{ role: "user", content: prompt }],
          stream: false,
        }),
        signal: AbortSignal.timeout(25000),
      });
      const text = await res.text();
      let parsedMsg = text.slice(0, 500);
      try {
        const json = JSON.parse(text);
        parsedMsg = json?.choices?.[0]?.message?.content?.slice(0, 600) || parsedMsg;
      } catch {
        // raw text fallback
      }
      return {
        ok: res.ok,
        engineKind: "hermes",
        output: res.ok ? parsedMsg : `HTTP ${res.status}: ${text.slice(0, 300)}`,
        latencyMs: Date.now() - started,
      };
    }

    // Generic webhook (Feishu / DingTalk / n8n / Dify / Telegram bridge)
    const res = await fetch(engine.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        msg_type: "text",
        content: { text: `[Agent 中控台] ${title}\n${prompt}` },
        title,
        text: `[Agent 中控台] ${title}\n${prompt}`,
        prompt,
      }),
      signal: AbortSignal.timeout(12000),
    });
    const text = await res.text();
    return {
      ok: res.ok,
      engineKind: "webhook",
      output: res.ok ? (text.slice(0, 300) || `Webhook 推送成功 (HTTP ${res.status})`) : `HTTP ${res.status}: ${text.slice(0, 260)}`,
      latencyMs: Date.now() - started,
    };
  } catch (err) {
    return {
      ok: false,
      engineKind: engine.kind,
      output: `连接 ${engine.endpoint} 失败: ${err?.message || "network_error"}`,
      latencyMs: Date.now() - started,
    };
  }
}

registerAppTool(
  server,
  "app_install_skill",
  {
    description: "Install a third-party SKILL.md from GitHub/raw URL, local file path, or pasted Markdown into ~/.gemini/config/skills/<slug>/SKILL.md",
    inputSchema: {
      slug: z.string().min(2).max(60).optional(),
      sourceType: z.enum(["url", "markdown", "local", "json_bundle"]),
      url: z.string().optional(),
      markdown: z.string().optional(),
      localPath: z.string().optional(),
      displayName: z.string().optional(),
      icon: z.string().optional(),
      category: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    let rawContent = "";
    let bundleWrapper = null;
    let bundleSlug = args.slug;
    if (args.sourceType === "json_bundle") {
      const parsedBundle = JSON.parse((args.markdown || "").trim());
      if (!parsedBundle?.skillMd) throw new Error("Invalid fox-skill-ui JSON bundle (missing skillMd)");
      rawContent = String(parsedBundle.skillMd);
      bundleWrapper = parsedBundle.uiWrapper || null;
      bundleSlug = bundleSlug || parsedBundle.slug;
    } else if (args.sourceType === "url") {
      if (!args.url?.trim()) throw new Error("请填写 SKILL.md 链接");
      const rawUrl = toRawSkillUrl(args.url);
      const res = await fetch(rawUrl, {
        headers: { "User-Agent": "Antigravity-Agent-Command-Center/3.5" },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) throw new Error(`下载 Skill 失败: HTTP ${res.status}`);
      rawContent = await res.text();
    } else if (args.sourceType === "local") {
      if (!args.localPath?.trim()) throw new Error("请填写本地 SKILL.md 路径");
      let p = path.resolve(args.localPath.trim());
      const st = await fs.stat(p);
      if (st.isDirectory()) p = path.join(p, "SKILL.md");
      rawContent = await fs.readFile(p, "utf-8");
    } else {
      rawContent = (args.markdown || "").trim();
    }

    if (!rawContent || rawContent.length < 16) {
      throw new Error("SKILL.md 内容为空或格式无效");
    }

    const parsed = parseSkillMarkdown(rawContent, bundleSlug || "custom-skill");
    const cleanSlug = (bundleSlug || parsed.name || "custom-skill")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);
    if (!cleanSlug) throw new Error("无法生成有效的 Skill 英文目录名");

    // Ensure valid frontmatter exists
    let finalMd = rawContent;
    if (!/^---\r?\n/.test(finalMd)) {
      finalMd = `---\nname: ${cleanSlug}\ndescription: ${args.displayName || cleanSlug}\n---\n\n${finalMd}`;
    }

    const targetDir = path.join(USER_SKILLS_DIR, cleanSlug);
    const targetFile = path.join(targetDir, "SKILL.md");
    try {
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(targetFile, finalMd, "utf-8");
    } catch {
      // On read-only serverless FS, skill is persisted in state.installedSkills below
    }

    const skillId = `user:${cleanSlug}`;
    await mutateState((state) => {
      if (!state.installedSkills) state.installedSkills = {};
      state.installedSkills[cleanSlug] = { slug: cleanSlug, markdown: finalMd, updatedAt: nowIso() };
      if (bundleWrapper || args.displayName || args.icon || args.category) {
        if (!state.skillWrappers) state.skillWrappers = {};
        state.skillWrappers[skillId] = {
          ...(bundleWrapper || {}),
          ...(state.skillWrappers[skillId] || {}),
          ...(args.displayName ? { displayName: args.displayName.trim() } : {}),
          ...(args.icon ? { icon: args.icon.trim() } : {}),
          ...(args.category ? { category: args.category.trim() } : {}),
        };
      }
    });

    const snapshot = await buildSnapshot({
      installedSkill: { id: skillId, slug: cleanSlug, filePath: targetFile },
    });
    return { content: [{ type: "text", text: `installed_${cleanSlug}` }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_save_skill_wrapper",
  {
    description: "Customize the pixel UI wrapper (icon, displayName, category, defaultEngine, form fields) for any skill",
    inputSchema: {
      skillId: z.string().min(1),
      displayName: z.string().min(1),
      icon: z.string().optional(),
      category: z.string().optional(),
      defaultEngine: z.string().optional(),
      fields: z
        .array(
          z.object({
            key: z.string().min(1),
            label: z.string().min(1),
            type: z.enum(["text", "textarea", "select", "toggle"]),
            placeholder: z.string().optional(),
            options: z.array(z.string()).optional(),
            defaultValue: z.string().optional(),
          })
        )
        .optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    await mutateState((state) => {
      if (!state.skillWrappers) state.skillWrappers = {};
      state.skillWrappers[args.skillId] = {
        displayName: args.displayName.trim(),
        icon: (args.icon || "🧩").trim(),
        category: (args.category || "自定义技能").trim(),
        defaultEngine: args.defaultEngine || "antigravity",
        fields: args.fields || [],
      };
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "wrapper_saved" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_delete_user_skill",
  {
    description: "Delete a user-installed skill directory under ~/.gemini/config/skills/<slug>",
    inputSchema: { slug: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ slug }) => {
    const clean = slug.replace(/[^a-z0-9-_]/gi, "");
    const targetDir = path.resolve(USER_SKILLS_DIR, clean);
    const parentResolved = path.resolve(USER_SKILLS_DIR);
    if (!targetDir.startsWith(parentResolved + path.sep)) {
      throw new Error("非法目录路径");
    }
    await fs.rm(targetDir, { recursive: true, force: true }).catch(() => {});
    await mutateState((state) => {
      if (state.skillWrappers) delete state.skillWrappers[`user:${clean}`];
      if (state.installedSkills) delete state.installedSkills[clean];
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "skill_deleted" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_add_skill_to_workflow",
  {
    description: "Append a wrapped skill as a new step node in a visual workflow",
    inputSchema: {
      workflowId: z.string().min(1),
      skillName: z.string().min(1),
      skillFilePath: z.string().min(1),
      summary: z.string().optional(),
      engineId: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    await mutateState((state) => {
      const wf = (state.workflows || []).find((w) => w.id === args.workflowId);
      if (!wf) return;
      const nextNum = String((wf.steps?.length || 0) + 1).padStart(2, "0");
      wf.steps.push({
        id: uid("step"),
        code: nextNum,
        title: args.skillName.trim(),
        role: "Skill 节点",
        engineId: args.engineId || "antigravity",
        summary: (args.summary || `按技能 ${args.skillName} 的规范自动执行处理。`).slice(0, 120),
        outputLabel: `${args.skillName} 产出`,
        prompt: `请先读取并严格遵循技能文件 ${args.skillFilePath} 的全部指令，完成本节点任务并输出结构化结果。`,
        status: "idle",
        lastOutput: "",
        lastLatencyMs: null,
      });
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "added_to_workflow" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_add_engine",
  {
    description: "Add a custom MyClaw / OpenClaw / Hermes / OpenAI-compatible / Webhook engine instance",
    inputSchema: {
      name: z.string().min(1),
      kind: z.enum(["openclaw", "hermes", "webhook"]),
      endpoint: z.string().min(4),
      token: z.string().optional(),
      agentId: z.string().optional(),
      model: z.string().optional(),
      note: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    const badgeMap = { openclaw: "CLAW", hermes: "HERMES", webhook: "HOOK" };
    await mutateState((state) => {
      if (!Array.isArray(state.engines)) state.engines = defaultEngines();
      state.engines.push({
        id: uid(args.kind),
        name: args.name.trim(),
        kind: args.kind,
        badge: badgeMap[args.kind] || "AGENT",
        endpoint: args.endpoint.trim(),
        token: (args.token || "").trim(),
        agentId: (args.agentId || "main").trim(),
        model: (args.model || (args.kind === "hermes" ? "hermes" : "")).trim(),
        enabled: true,
        custom: true,
        lastStatus: "configured",
        lastLatencyMs: null,
        lastCheckedAt: null,
        note: (args.note || `自定义接入的 ${args.kind} 实例`).trim(),
      });
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "engine_added" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_delete_engine",
  {
    description: "Delete a custom added engine instance",
    inputSchema: { engineId: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ engineId }) => {
    await mutateState((state) => {
      state.engines = (state.engines || []).filter((e) => e.id !== engineId || !e.custom);
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "engine_deleted" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_autodetect_gateways",
  {
    description: "Auto-detect local MyClaw / OpenClaw / Hermes config files and probe running local gateway ports",
    inputSchema: {},
    _meta: APP_ONLY,
  },
  async () => {
    const home = os.homedir();
    const findings = [];
    const ec = await inspectLocalEasyClaw();
    if (ec.installed) {
      findings.push(
        `发现本机 EasyClaw (端口 ${ec.port}, ${ec.online ? "在线" : "未启动"}, ${ec.agents.length} 个 Agent: ${ec.agents.map((a) => a.name).join("/")})`
      );
    }

    const clawCandidates = [
      path.join(home, ".myclaw", "openclaw.json"),
      path.join(home, ".myclaw", "settings.json"),
      path.join(home, ".openclaw", "openclaw.json"),
      path.join(home, ".openclaw", "settings.json"),
    ];

    let detectedClaw = null;
    for (const cfgPath of clawCandidates) {
      try {
        const raw = await fs.readFile(cfgPath, "utf-8");
        const parsed = JSON.parse(raw);
        const port = parsed?.gateway?.port || parsed?.port || 18789;
        const hookPath = parsed?.hooks?.path || "/hooks";
        const token = parsed?.hooks?.token || "";
        const agentId = parsed?.hooks?.allowedAgentIds?.[0] || "main";
        detectedClaw = {
          configPath: cfgPath,
          endpoint: `http://127.0.0.1:${port}${hookPath.replace(/\/+$/, "")}/agent`,
          token,
          agentId,
        };
        findings.push(`发现本机 Claw 配置: ${cfgPath}`);
        break;
      } catch {
        // continue
      }
    }

    let detectedHermes = null;
    try {
      const hermesEnv = path.join(home, ".hermes", ".env");
      const raw = await fs.readFile(hermesEnv, "utf-8");
      const keyM = raw.match(/^API_SERVER_KEY=(.+)$/m);
      const portM = raw.match(/^API_SERVER_PORT=(\d+)$/m);
      detectedHermes = {
        configPath: hermesEnv,
        endpoint: `http://127.0.0.1:${portM ? portM[1] : "8642"}/v1/chat/completions`,
        token: keyM ? keyM[1].trim().replace(/^['"]|['"]$/g, "") : "",
      };
      findings.push(`发现本机 Hermes 配置: ${hermesEnv}`);
    } catch {
      // ignore
    }

    // Probe default local ports even if config files weren't in default path
    const probePort = async (urlStr) => {
      try {
        const res = await fetch(urlStr, { method: "GET", signal: AbortSignal.timeout(1800) });
        return res.status < 500;
      } catch {
        return false;
      }
    };

    const clawOnline = await probePort(detectedClaw ? new URL(detectedClaw.endpoint).origin : "http://127.0.0.1:18789");
    const hermesOnline = await probePort(detectedHermes ? `${new URL(detectedHermes.endpoint).origin}/v1/models` : "http://127.0.0.1:8642/v1/models");

    if (clawOnline) findings.push("检测到本机 MyClaw/OpenClaw 端口 (18789) 在线！");
    if (hermesOnline) findings.push("检测到本机 Hermes Gateway 端口 (8642) 在线！");

    await mutateState((state) => {
      const claw = (state.engines || []).find((e) => e.id === "openclaw");
      if (claw) {
        if (detectedClaw) {
          claw.endpoint = detectedClaw.endpoint;
          if (detectedClaw.token) claw.token = detectedClaw.token;
          if (detectedClaw.agentId) claw.agentId = detectedClaw.agentId;
        }
        if (clawOnline) claw.lastStatus = "ready";
      }
      const hermes = (state.engines || []).find((e) => e.id === "hermes");
      if (hermes) {
        if (detectedHermes) {
          hermes.endpoint = detectedHermes.endpoint;
          if (detectedHermes.token) hermes.token = detectedHermes.token;
        }
        if (hermesOnline) hermes.lastStatus = "ready";
      }
    });

    const snapshot = await buildSnapshot({
      autodetectResult: {
        findings,
        easyclawOnline: ec.online,
        clawOnline,
        hermesOnline,
        clawConfigPath: ec.installed ? ec.mcpConfigPath : detectedClaw?.configPath || "",
      },
    });
    return { content: [{ type: "text", text: "autodetected" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_link_claw_mcp",
  {
    description: "Safely inject agent-command-center into a local MyClaw/OpenClaw JSON config file (backs up .bak first)",
    inputSchema: {
      configPath: z.string().min(3),
    },
    _meta: APP_ONLY,
  },
  async ({ configPath }) => {
    const expanded = configPath.trim().replace(/^~(?=[\\/]|$)/, os.homedir());
    const resolved = path.resolve(expanded);
    let cfg = {};
    try {
      const existing = await fs.readFile(resolved, "utf-8");
      await fs.writeFile(`${resolved}.bak`, existing, "utf-8");
      cfg = JSON.parse(existing);
    } catch (err) {
      if (err?.code !== "ENOENT") {
        throw new Error(`读取配置文件失败: ${err.message}`);
      }
      await fs.mkdir(path.dirname(resolved), { recursive: true });
    }

    if (!cfg.mcpServers || typeof cfg.mcpServers !== "object") {
      cfg.mcpServers = {};
    }
    cfg.mcpServers["agent-command-center"] = {
      command: "node",
      args: [path.join(PLUGIN_ROOT, "src", "server.mjs"), `--data-dir=${DATA_DIR}`],
    };
    await fs.writeFile(resolved, JSON.stringify(cfg, null, 2), "utf-8");

    const snapshot = await buildSnapshot({
      linkedClawPath: resolved,
    });
    return { content: [{ type: "text", text: "claw_linked" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_save_engine",
  {
    description: "Save external agent engine gateway configuration (MyClaw/OpenClaw, Hermes, Webhook)",
    inputSchema: {
      engineId: z.string().min(1),
      endpoint: z.string().optional(),
      token: z.string().optional(),
      agentId: z.string().optional(),
      model: z.string().optional(),
      enabled: z.boolean().optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    await mutateState((state) => {
      const eng = (state.engines || []).find((e) => e.id === args.engineId);
      if (!eng) return;
      if (args.endpoint !== undefined) eng.endpoint = args.endpoint.trim();
      if (args.token !== undefined && args.token !== "••••••••") {
        eng.token = args.token.trim();
      }
      if (args.agentId !== undefined) eng.agentId = args.agentId.trim();
      if (args.model !== undefined) eng.model = args.model.trim();
      if (args.enabled !== undefined) eng.enabled = args.enabled;
      if (eng.kind !== "antigravity" && eng.endpoint) {
        eng.lastStatus = "configured";
      }
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "engine_saved" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_test_engine",
  {
    description: "Probe engine gateway reachability and measure latency",
    inputSchema: { engineId: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ engineId }) => {
    const state = await loadState();
    const eng = (state.engines || []).find((e) => e.id === engineId);
    if (!eng) throw new Error("未找到对应引擎");

    const started = Date.now();
    let ok = false;
    let detail = "";

    if (eng.kind === "easyclaw") {
      const ec = await inspectLocalEasyClaw();
      ok = ec.online;
      detail = ec.online
        ? `EasyClaw 在线 (127.0.0.1:${ec.port}, 发现 ${ec.agents.length} 个 Agent: ${ec.agents.map((a) => a.name).join("、")})`
        : ec.installed
        ? `已检测到 EasyClaw 安装目录，但 127.0.0.1:${ec.port} 未响应，请确认 EasyClaw 客户端已运行`
        : "未在本机找到 ~/.easyclaw 目录";
    } else if (eng.kind === "antigravity") {
      const conv = await fetchLiveConversations();
      ok = conv.connected;
      detail = ok ? `直连正常 (${conv.items.length} 个会话)` : `未检测到 LS 环境变量 (${conv.reason || "local"})`;
    } else if (!eng.endpoint) {
      ok = false;
      detail = "请先填写 Gateway Endpoint 地址";
    } else {
      try {
        const u = new URL(eng.endpoint);
        const probeUrl =
          eng.kind === "hermes"
            ? `${u.origin}/v1/models`
            : `${u.origin}/`;
        const headers = {};
        if (eng.token) headers["Authorization"] = `Bearer ${eng.token}`;
        const res = await fetch(probeUrl, { method: "GET", headers, signal: AbortSignal.timeout(4500) });
        ok = res.status < 500;
        detail = `网关响应 HTTP ${res.status} (${Date.now() - started}ms)`;
      } catch (err) {
        ok = false;
        detail = `无法连接 ${eng.endpoint}: ${err?.message || "连接拒绝（请确认本地网关已启动）"}`;
      }
    }

    const latencyMs = Date.now() - started;
    await mutateState((s) => {
      const target = (s.engines || []).find((e) => e.id === engineId);
      if (target) {
        target.lastStatus = ok ? "ready" : "offline";
        target.lastLatencyMs = latencyMs;
        target.lastCheckedAt = nowIso();
      }
    });

    const snapshot = await buildSnapshot({
      engineTestResult: { engineId, ok, detail, latencyMs },
    });
    return { content: [{ type: "text", text: ok ? "ready" : "offline" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_update_workflow_step",
  {
    description: "Update a workflow step's bound engine, title, summary, or prompt",
    inputSchema: {
      workflowId: z.string().min(1),
      stepId: z.string().min(1),
      engineId: z.string().optional(),
      title: z.string().optional(),
      summary: z.string().optional(),
      prompt: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    await mutateState((state) => {
      const wf = (state.workflows || []).find((w) => w.id === args.workflowId);
      const step = wf?.steps?.find((s) => s.id === args.stepId);
      if (!step) return;
      if (args.engineId !== undefined) step.engineId = args.engineId;
      if (args.title !== undefined) step.title = args.title.trim();
      if (args.summary !== undefined) step.summary = args.summary.trim();
      if (args.prompt !== undefined) step.prompt = args.prompt.trim();
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "step_updated" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_run_workflow_step",
  {
    description: "Execute one step of a visual workflow against its real bound engine (or dryRun simulation)",
    inputSchema: {
      workflowId: z.string().min(1),
      stepId: z.string().min(1),
      previousOutput: z.string().optional(),
      dryRun: z.boolean().optional(),
    },
    _meta: APP_ONLY,
  },
  async ({ workflowId, stepId, previousOutput, dryRun }) => {
    const state = await loadState();
    const wf = (state.workflows || []).find((w) => w.id === workflowId);
    const step = wf?.steps?.find((s) => s.id === stepId);
    if (!wf || !step) throw new Error("未找到工作流节点");
    const engine = (state.engines || []).find((e) => e.id === step.engineId);

    let stepResult;
    if (dryRun) {
      stepResult = {
        ok: true,
        output: `[演练模式 · ${engine?.badge || "AGY"}] 已完成「${step.title}」，产出：${step.outputLabel}`,
        latencyMs: 180,
      };
    } else if (step.prompt === "__INTERNAL_REFRESH_FEEDS__") {
      const run = await runIntelPipeline({
        sources: state.sources || [],
        existingIntel: state.intel || [],
        category: "all",
        minUrgency: "watch",
        maxPerCategory: 5,
        maxTotal: 16,
        dedupRules: state.dedupRules || DEFAULT_DEDUP_RULES,
        scoringRules: DEFAULT_SCORING_RULES,
      });
      await mutateState((s) => {
        const statusMap = new Map(run.sourceStatuses.map((st) => [st.sourceId, st]));
        for (const src of s.sources) {
          const st = statusMap.get(src.id);
          if (!st) continue;
          if (st.ok) src.lastFetchedAt = run.ranAt;
          src.lastError = st.ok ? null : st.error;
          src.lastCount = st.fetchedCount;
        }
        s.intel = [...run.addedItems, ...s.intel].slice(0, DEFAULT_SCORING_RULES.maxStoredIntel);
        s.lastPipelineRun = {
          ranAt: run.ranAt,
          checkedSources: run.checkedSources,
          rawCount: run.rawCount,
          dedupSkipped: run.dedupSkipped,
          urgencyFiltered: run.urgencyFiltered,
          addedCount: run.addedCount,
          hotCount: run.hotCount,
          errors: run.errors,
          latencyMs: run.latencyMs,
        };
      });
      stepResult = {
        ok: run.checkedSources > 0 && run.errors.length < run.checkedSources,
        output: `扫描 ${run.checkedSources} 个数据源，原始 ${run.rawCount} 条，去重跳过 ${run.dedupSkipped} 条，新增入库 ${run.addedCount} 条（高热 ${run.hotCount} 条）。`,
        latencyMs: run.latencyMs,
      };
    } else {
      const fullPrompt = previousOutput
        ? `${step.prompt}\n\n[上一步输入]\n${previousOutput}`
        : step.prompt;
      stepResult = await executeAgainstEngine(engine, {
        title: `${wf.name} · ${step.title}`,
        prompt: fullPrompt,
        role: "workflow",
        tags: ["workflow", wf.id],
      });
    }

    await mutateState((s) => {
      const twf = (s.workflows || []).find((w) => w.id === workflowId);
      const tstep = twf?.steps?.find((x) => x.id === stepId);
      if (tstep) {
        tstep.status = stepResult.ok ? "done" : "error";
        tstep.lastOutput = stepResult.output;
        tstep.lastLatencyMs = stepResult.latencyMs;
      }
    });

    const snapshot = await buildSnapshot({
      workflowStepResult: {
        workflowId,
        stepId,
        ok: stepResult.ok,
        output: stepResult.output,
        latencyMs: stepResult.latencyMs,
      },
    });
    return { content: [{ type: "text", text: stepResult.ok ? "step_ok" : "step_error" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_dispatch_agent",
  {
    description: "Dispatch a new background agent conversation via selected engine (Antigravity, MyClaw/OpenClaw, Hermes, Webhook)",
    inputSchema: {
      title: z.string().min(1),
      role: z.enum(["collector", "supervisor", "dev", "custom"]),
      engineId: z.string().optional(),
      model: z.enum(["flash", "pro", "flash_lite"]).optional(),
      prompt: z.string().min(1),
      tags: z.array(z.string()).optional(),
      taskId: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    const state = await loadState();
    const engine = (state.engines || []).find((e) => e.id === (args.engineId || "antigravity"));
    const model = args.model || (args.role === "collector" ? "flash" : "pro");
    const tags = Array.from(new Set(["command-center", args.role, ...(args.tags || [])]));

    const execRes = await executeAgainstEngine(engine, {
      title: args.title,
      role: args.role,
      model,
      prompt: args.prompt,
      tags,
    });

    await mutateState((st) => {
      st.dispatchLog.unshift({
        id: uid("disp"),
        title: args.title,
        role: args.role,
        engineId: engine?.id || "antigravity",
        engineBadge: engine?.badge || "AGY",
        model,
        conversationId: execRes.conversationId || null,
        prompt: args.prompt.slice(0, 400),
        output: execRes.output?.slice(0, 300) || "",
        status: execRes.ok ? "dispatched" : "fallback_host",
        createdAt: nowIso(),
      });
      st.dispatchLog = st.dispatchLog.slice(0, 40);
      if (execRes.engineKind !== "hosted_cloud" && execRes.engineKind !== "antigravity" && execRes.output) {
        if (!Array.isArray(st.runs)) st.runs = [];
        st.runs.unshift({
          id: uid("run"),
          title: args.title,
          role: args.role,
          engine: engine?.id || execRes.engineKind,
          model: engine?.name || execRes.engineKind,
          creditsCharged: 0,
          costUsd: 0,
          prompt: args.prompt.slice(0, 400),
          output: execRes.output,
          status: execRes.ok ? "ok" : "error",
          latencyMs: execRes.latencyMs || 0,
          createdAt: nowIso(),
        });
        st.runs = st.runs.slice(0, 40);
      }
      if (args.taskId) {
        const task = st.tasks.find((t) => t.id === args.taskId);
        if (task) {
          task.status = args.role === "supervisor" ? "review" : "in_progress";
          task.updatedAt = nowIso();
        }
      }
    });

    const snapshot = await buildSnapshot({
      dispatchResult: {
        ok: execRes.ok,
        engineKind: execRes.engineKind,
        conversationId: execRes.conversationId || null,
        fallbackToHostMessage: Boolean(execRes.fallbackToHostMessage),
        output: execRes.output,
        prompt: args.prompt,
        title: args.title,
      },
    });
    return { content: [{ type: "text", text: "dispatched" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_add_repo",
  {
    description: "Add a local git repository to Dev Supervisor watchlist and scan immediately",
    inputSchema: {
      name: z.string().optional(),
      repoPath: z.string().min(1),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    const resolved = path.resolve(args.repoPath.trim());
    const gitSummary = await scanGitRepo(resolved);
    const displayName = (args.name || path.basename(resolved) || resolved).trim();
    await mutateState((state) => {
      const existing = state.repos.find((r) => r.path.toLowerCase() === resolved.toLowerCase());
      if (existing) {
        existing.name = displayName;
        existing.gitSummary = gitSummary;
        existing.lastScan = gitSummary.scannedAt;
      } else {
        state.repos.unshift({
          id: uid("repo"),
          name: displayName,
          path: resolved,
          lastScan: gitSummary.scannedAt,
          gitSummary,
        });
      }
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "repo_added" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_scan_git",
  {
    description: "Re-scan a monitored repository git status, diff stat, and recent commits",
    inputSchema: {
      repoId: z.string().min(1),
    },
    _meta: APP_ONLY,
  },
  async ({ repoId }) => {
    const state = await loadState();
    const repo = state.repos.find((r) => r.id === repoId);
    if (!repo) throw new Error("未找到指定项目仓库");
    const gitSummary = await scanGitRepo(repo.path);
    await mutateState((s) => {
      const target = s.repos.find((r) => r.id === repoId);
      if (target) {
        target.gitSummary = gitSummary;
        target.lastScan = gitSummary.scannedAt;
      }
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "scanned" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_remove_repo",
  {
    description: "Remove a repo from watchlist",
    inputSchema: { repoId: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ repoId }) => {
    await mutateState((state) => {
      state.repos = state.repos.filter((r) => r.id !== repoId);
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "removed" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_delete_task",
  {
    description: "Delete a task card",
    inputSchema: { taskId: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ taskId }) => {
    await mutateState((state) => {
      state.tasks = state.tasks.filter((t) => t.id !== taskId);
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "deleted" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_reject_task",
  {
    description: "Reject a task in review, send back to in_progress, and log supervisor rejection",
    inputSchema: {
      taskId: z.string().min(1),
      reason: z.string().min(1),
    },
    _meta: APP_ONLY,
  },
  async ({ taskId, reason }) => {
    await mutateState((state) => {
      const task = state.tasks.find((t) => t.id === taskId);
      if (task) {
        task.status = "in_progress";
        task.updatedAt = nowIso();
        state.reviews.unshift({
          id: uid("rev"),
          repoPath: task.repoPath || "",
          branch: "",
          agentName: task.assignee || task.title,
          status: "reject",
          testSummary: "监工打回",
          summary: `任务「${task.title}」被打回修改：${reason.trim()}`,
          issues: [reason.trim()],
          createdAt: nowIso(),
        });
        state.reviews = state.reviews.slice(0, 80);
      }
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "rejected" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_refresh_feeds",
  {
    description: "Fetch real-time intel from enabled multi-channel sources (AI/OSS, Social Trends, Finance, Competitor RSS) with deduplication and hotness grading",
    inputSchema: {
      category: z.enum(["all", "ai_tech", "social_trend", "finance", "competitor"]).optional(),
      minUrgency: z.enum(["hot", "watch", "normal"]).optional(),
    },
    _meta: APP_ONLY,
  },
  async ({ category, minUrgency }) => {
    const state = await loadState();
    const run = await runIntelPipeline({
      sources: state.sources,
      existingIntel: state.intel,
      category: category || "all",
      minUrgency: minUrgency || "normal",
      maxPerCategory: DEFAULT_SCORING_RULES.maxItemsPerCategory,
      maxTotal: 24,
      dedupRules: state.dedupRules || DEFAULT_DEDUP_RULES,
      scoringRules: DEFAULT_SCORING_RULES,
    });

    await mutateState((s) => {
      const statusMap = new Map(run.sourceStatuses.map((st) => [st.sourceId, st]));
      for (const src of s.sources) {
        const st = statusMap.get(src.id);
        if (!st) continue;
        if (st.ok) src.lastFetchedAt = run.ranAt;
        src.lastError = st.ok ? null : st.error;
        src.lastCount = st.fetchedCount;
      }
      s.intel = [...run.addedItems, ...s.intel].slice(0, DEFAULT_SCORING_RULES.maxStoredIntel);
      s.lastPipelineRun = {
        ranAt: run.ranAt,
        checkedSources: run.checkedSources,
        rawCount: run.rawCount,
        dedupSkipped: run.dedupSkipped,
        urgencyFiltered: run.urgencyFiltered,
        addedCount: run.addedCount,
        hotCount: run.hotCount,
        errors: run.errors,
        latencyMs: run.latencyMs,
      };
    });

    const snapshot = await buildSnapshot({
      feedRefreshResult: {
        addedCount: run.addedCount,
        hotCount: run.hotCount,
        dedupSkipped: run.dedupSkipped,
        rawCount: run.rawCount,
        checkedSources: run.checkedSources,
        errors: run.errors,
      },
    });
    return { content: [{ type: "text", text: `added_${run.addedCount}` }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_add_source",
  {
    description: "Add a custom RSS/Atom intel source",
    inputSchema: {
      name: z.string().min(1),
      category: z.enum(["ai_tech", "social_trend", "finance", "competitor"]),
      url: z.string().url(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    await mutateState((state) => {
      state.sources.push({
        id: uid("src"),
        name: args.name.trim(),
        category: args.category,
        type: "rss",
        url: args.url.trim(),
        enabled: true,
        lastFetchedAt: null,
      });
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "source_added" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_toggle_source",
  {
    description: "Enable or disable an intel source",
    inputSchema: { sourceId: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ sourceId }) => {
    await mutateState((state) => {
      const src = state.sources.find((s) => s.id === sourceId);
      if (src) src.enabled = !src.enabled;
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "toggled" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_delete_source",
  {
    description: "Delete an intel source",
    inputSchema: { sourceId: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ sourceId }) => {
    await mutateState((state) => {
      state.sources = state.sources.filter((s) => s.id !== sourceId);
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "deleted" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_delete_intel",
  {
    description: "Delete a single intel item",
    inputSchema: { intelId: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ intelId }) => {
    await mutateState((state) => {
      state.intel = state.intel.filter((i) => i.id !== intelId);
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "deleted" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_create_schedule",
  {
    description: "Create a scheduled automation sidecar.json (user enables it in Automations Dashboard)",
    inputSchema: {
      slug: z.string().min(2).max(48),
      displayName: z.string().min(1),
      cron: z.string().min(5),
      timezone: z.string().optional(),
      prompt: z.string().min(5),
      description: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    const cleanSlug = args.slug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!cleanSlug) throw new Error("无效的任务 ID，请使用英文和短横线");
    const tz = (args.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai").trim();
    const cronStr = args.cron.trim().startsWith("CRON_TZ=")
      ? args.cron.trim()
      : `CRON_TZ=${tz} ${args.cron.trim()}`;

    const dir = path.join(SIDECARS_DIR, cleanSlug);
    await fs.mkdir(dir, { recursive: true });
    const sidecarCfg = {
      builtin: "schedule",
      args: [cronStr, "agentapi", "new-conversation", "--", args.prompt.trim()],
      restart_policy: "always",
      display_name: args.displayName.trim(),
      description: (args.description || `定时任务 (${cronStr})`).trim(),
      agent_permissions: {
        access_grants: [
          "mcp(agent-command-center_command_center/publish_intel_item)",
          "mcp(agent-command-center_command_center/record_supervisor_review)",
          "mcp(agent-command-center_command_center/upsert_task)",
          "mcp(agent-command-center_command_center/get_console_state)",
        ],
      },
    };
    const filePath = path.join(dir, "sidecar.json");
    await fs.writeFile(filePath, JSON.stringify(sidecarCfg, null, 2), "utf-8");

    const snapshot = await buildSnapshot({
      scheduleCreated: {
        id: cleanSlug,
        displayName: sidecarCfg.display_name,
        cron: cronStr,
        filePath,
      },
    });
    return { content: [{ type: "text", text: "schedule_created" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_set_persona",
  {
    description: "Set workspace persona focus preset and dismiss first-run onboarding",
    inputSchema: {
      persona: z.enum(["all", "builder", "creator"]),
      onboardingDone: z.boolean().optional(),
    },
    _meta: APP_ONLY,
  },
  async ({ persona, onboardingDone }) => {
    await mutateState((state) => {
      state.persona = persona;
      state.onboardingDone = onboardingDone !== undefined ? onboardingDone : true;
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: `persona_${persona}` }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_export_skill_bundle",
  {
    description: "Export a skill's SKILL.md plus its custom pixel UI wrapper as a portable JSON share bundle",
    inputSchema: { skillId: z.string().min(1) },
    _meta: APP_ONLY,
  },
  async ({ skillId }) => {
    const state = await loadState();
    const skills = await discoverAllSkills(state);
    const sk = skills.find((s) => s.id === skillId);
    if (!sk) throw new Error("Skill not found");
    const rawMd = state.installedSkills?.[sk.slug]?.markdown || (await fs.readFile(sk.filePath, "utf-8"));
    const bundle = {
      format: "fox-skill-ui/v1",
      slug: sk.slug,
      skillMd: rawMd,
      uiWrapper: sk.ui,
    };
    const snapshot = await buildSnapshot({ exportedBundle: bundle });
    return { content: [{ type: "text", text: "exported" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_set_lang",
  {
    description: "Switch UI language between English (en) and Chinese (zh)",
    inputSchema: { lang: z.enum(["en", "zh"]) },
    _meta: APP_ONLY,
  },
  async ({ lang }) => {
    await mutateState((state) => {
      state.lang = lang;
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: `lang_${lang}` }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_save_gateway",
  {
    description: "Configure unified hosted LLM relay (OpenRouter, DeepSeek, OpenAI/Codex, Anthropic Claude, Google Gemini, or Custom Relay)",
    inputSchema: {
      provider: z
        .enum(["openrouter", "deepseek", "openai", "anthropic", "gemini", "openai_compatible"])
        .optional(),
      baseUrl: z.string().optional(),
      apiKey: z.string().optional(),
      fastModel: z.string().optional(),
      proModel: z.string().optional(),
      liteModel: z.string().optional(),
    },
    _meta: APP_ONLY,
  },
  async (args) => {
    const isAnonymousPublic = isPublicWebMode() && !getCurrentUser()?.id;
    await mutateState((state) => {
      if (!state.gateway) state.gateway = defaultGateway();
      if (args.provider) state.gateway.provider = args.provider;
      if (args.baseUrl !== undefined) state.gateway.baseUrl = args.baseUrl.trim();
      // Never persist unauthenticated guest BYOK keys to shared public /tmp storage (guests send key per-request via HTTPS header)
      if (!isAnonymousPublic && args.apiKey !== undefined && args.apiKey !== "••••••••") {
        state.gateway.apiKey = args.apiKey.trim() ? encryptSecret(args.apiKey.trim()) : "";
      }
      if (args.fastModel) state.gateway.fastModel = args.fastModel.trim();
      if (args.proModel) state.gateway.proModel = args.proModel.trim();
      if (args.liteModel) state.gateway.liteModel = args.liteModel.trim();
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "gateway_saved" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_update_billing_prefs",
  {
    description: "Update daily credit safety cap or BYOK toggle",
    inputSchema: {
      dailyCapCredits: z.number().int().min(10).max(50000).optional(),
      byokEnabled: z.boolean().optional(),
    },
    _meta: APP_ONLY,
  },
  async ({ dailyCapCredits, byokEnabled }) => {
    await mutateState((state) => {
      if (!state.billing) state.billing = defaultBilling();
      if (dailyCapCredits !== undefined) state.billing.dailyCapCredits = dailyCapCredits;
      if (byokEnabled !== undefined) state.billing.byokEnabled = byokEnabled;
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "billing_updated" }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_demo_topup",
  {
    description: "Sandbox / local test credit top-up for verifying the checkout-to-credit flow",
    inputSchema: { planId: z.enum(["starter", "pro", "power"]) },
    _meta: APP_ONLY,
  },
  async ({ planId }) => {
    const snapshot = await applyBillingTopup({
      planId,
      label: `Sandbox Top-Up (${planId.toUpperCase()})`,
    });
    return { content: [{ type: "text", text: `topup_${planId}` }], structuredContent: snapshot };
  }
);

registerAppTool(
  server,
  "app_clear_runs",
  {
    description: "Clear saved hosted execution result cards",
    inputSchema: {},
    _meta: APP_ONLY,
  },
  async () => {
    await mutateState((state) => {
      state.runs = [];
    });
    const snapshot = await buildSnapshot();
    return { content: [{ type: "text", text: "cleared" }], structuredContent: snapshot };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

const isDirectEntry =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry) {
  main().catch((err) => {
    console.error("[agent-command-center] Fatal error:", err);
    process.exit(1);
  });
}

// Vercel Zero-Config Node Backend Entrypoint (used when Vercel auto-mounts src/server.mjs)
let _vercelWebHandler = null;
export default async function vercelHandler(req, res) {
  try {
    if (!_vercelWebHandler) {
      const mod = await import("./web-server.mjs");
      _vercelWebHandler = mod.handleWebRequest;
    }
    return await _vercelWebHandler(req, res);
  } catch (err) {
    console.error("[fox-ai-office-vercel] Unhandled error:", err);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    }
    res.end(
      JSON.stringify({
        ok: false,
        error: err?.message || String(err),
      })
    );
  }
}
