import crypto from "node:crypto";

// ---------------------------------------------------------------------------
// Default Multi-Channel Sources & Deduplication / Scoring Rules
// ---------------------------------------------------------------------------

export const DEFAULT_DEDUP_RULES = {
  enabled: true,
  windowHours: 168,
  similarityThreshold: 0.72,
  stripTrackingParams: [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "ref",
    "fbclid",
    "gclid",
    "spm",
    "from",
    "source",
    "share",
    "ocid",
  ],
  minTitleLength: 4,
  excludePatterns: [
    "\\bsponsored\\b",
    "\\badvertisement\\b",
    "广告推广",
    "抽奖活动",
  ],
};

export const DEFAULT_SCORING_RULES = {
  hotThreshold: 70,
  watchThreshold: 40,
  maxItemsPerSource: 8,
  maxItemsPerCategory: 6,
  maxStoredIntel: 120,
  hotKeywords: {
    global: [
      "breakthrough",
      "launch",
      "launches",
      "released",
      "release",
      "open-source",
      "open source",
      "record",
      "surge",
      "plunge",
      "billion",
      "acquisition",
      "major",
      "urgent",
      "重磅",
      "首发",
      "突破",
      "开源",
      "暴涨",
      "暴跌",
      "官宣",
      "热搜",
      "突发",
    ],
    ai_tech: [
      "gpt",
      "claude",
      "gemini",
      "deepseek",
      "qwen",
      "llama",
      "agent",
      "agentic",
      "mcp",
      "llm",
      "reasoning",
      "multimodal",
      "cuda",
      "benchmark",
      "weights",
      "大模型",
      "智能体",
      "推理",
      "算力",
    ],
    social_trend: [
      "viral",
      "trending",
      "apple",
      "iphone",
      "wechat",
      "tiktok",
      "youtube",
      "product of the day",
      "ai",
      "鸿蒙",
      "小米",
      "微信",
      "字节",
      "热议",
      "裁员",
      "刷屏",
    ],
    finance: [
      "fed",
      "ecb",
      "rate cut",
      "interest rate",
      "inflation",
      "gdp",
      "tariff",
      "nvidia",
      "semiconductor",
      "chip",
      "oil",
      "gold",
      "bitcoin",
      "ipo",
      "earnings",
      "recession",
      "央行",
      "降息",
      "加息",
      "财报",
      "芯片",
      "美股",
      "黄金",
    ],
    competitor: [
      "openai",
      "anthropic",
      "deepmind",
      "google",
      "meta",
      "microsoft",
      "xai",
      "cursor",
      "windsurf",
      "codex",
      "copilot",
      "api",
      "pricing",
      "funding",
      "series",
      "enterprise",
    ],
  },
};

export function defaultSources() {
  return [
    // AI / 开源
    {
      id: "src_hn_top",
      name: "Hacker News 热门科技",
      category: "ai_tech",
      type: "hn_top",
      url: "https://news.ycombinator.com/",
      enabled: true,
      lastFetchedAt: null,
    },
    {
      id: "src_gh_ai",
      name: "GitHub AI / Agent 热门开源",
      category: "ai_tech",
      type: "github_ai",
      url: "https://github.com/trending",
      enabled: true,
      lastFetchedAt: null,
    },
    {
      id: "src_hf_blog",
      name: "Hugging Face 开源模型博客 (RSS)",
      category: "ai_tech",
      type: "rss",
      url: "https://huggingface.co/blog/feed.xml",
      enabled: true,
      lastFetchedAt: null,
    },
    // 社媒热搜 / 互联网热点
    {
      id: "src_v2ex_hot",
      name: "V2EX 社区热议榜",
      category: "social_trend",
      type: "v2ex_hot",
      url: "https://www.v2ex.com/api/topics/hot.json",
      enabled: true,
      lastFetchedAt: null,
    },
    {
      id: "src_ithome_rss",
      name: "IT之家 科技与社媒热榜 (RSS)",
      category: "social_trend",
      type: "rss",
      url: "https://www.ithome.com/rss/",
      enabled: true,
      lastFetchedAt: null,
    },
    {
      id: "src_producthunt_rss",
      name: "Product Hunt 今日热门产品 (Atom)",
      category: "social_trend",
      type: "rss",
      url: "https://www.producthunt.com/feed",
      enabled: true,
      lastFetchedAt: null,
    },
    // 财经快讯
    {
      id: "src_rss_finance",
      name: "CNBC 全球财经快讯 (RSS)",
      category: "finance",
      type: "rss",
      url: "https://www.cnbc.com/id/100003114/device/rss/rss.html",
      enabled: true,
      lastFetchedAt: null,
    },
    {
      id: "src_cnbc_tech",
      name: "CNBC 科技与资本市场快讯 (RSS)",
      category: "finance",
      type: "rss",
      url: "https://www.cnbc.com/id/19854910/device/rss/rss.html",
      enabled: true,
      lastFetchedAt: null,
    },
    // 竞品 RSS
    {
      id: "src_rss_competitor",
      name: "OpenAI 官方动态 (RSS)",
      category: "competitor",
      type: "rss",
      url: "https://openai.com/news/rss.xml",
      enabled: true,
      lastFetchedAt: null,
    },
    {
      id: "src_deepmind_rss",
      name: "Google DeepMind 动态 (RSS)",
      category: "competitor",
      type: "rss",
      url: "https://deepmind.google/blog/rss.xml",
      enabled: true,
      lastFetchedAt: null,
    },
    {
      id: "src_techcrunch_ai",
      name: "TechCrunch AI 竞品与融资 (RSS)",
      category: "competitor",
      type: "rss",
      url: "https://techcrunch.com/category/artificial-intelligence/feed/",
      enabled: true,
      lastFetchedAt: null,
    },
  ];
}

// Upgrade legacy broken default sources (e.g. 36kr HTML anti-bot, yahoo 404) while preserving user custom sources
const LEGACY_BROKEN_URLS = new Set([
  "https://36kr.com/feed",
  "https://finance.yahoo.com/news/rssindex",
]);

export function reconcileSources(existingSources) {
  const defaults = defaultSources();
  if (!Array.isArray(existingSources) || existingSources.length === 0) {
    return defaults;
  }

  const cleaned = existingSources.filter((src) => !LEGACY_BROKEN_URLS.has((src?.url || "").trim()));
  const existingIds = new Set(cleaned.map((s) => s.id));
  const existingUrls = new Set(cleaned.map((s) => canonicalizeUrl(s.url || "")));

  for (const def of defaults) {
    const defCanon = canonicalizeUrl(def.url);
    if (!existingIds.has(def.id) && (!defCanon || !existingUrls.has(defCanon))) {
      cleaned.push({ ...def });
      existingIds.add(def.id);
      if (defCanon) existingUrls.add(defCanon);
    }
  }
  return cleaned;
}

// ---------------------------------------------------------------------------
// Text Cleaning & Entity Decoding
// ---------------------------------------------------------------------------

export function decodeEntities(input = "") {
  let text = String(input || "");
  // Decode twice to handle double-encoded XML entities like &amp;apos;
  for (let pass = 0; pass < 2; pass++) {
    const next = text
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
        const code = parseInt(hex, 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : "";
      })
      .replace(/&#(\d+);/g, (_, dec) => {
        const code = parseInt(dec, 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : "";
      })
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&apos;/gi, "'")
      .replace(/&lsquo;|&rsquo;/gi, "'")
      .replace(/&ldquo;|&rdquo;/gi, '"')
      .replace(/&mdash;/gi, "—")
      .replace(/&ndash;/gi, "–");
    if (next === text) break;
    text = next;
  }
  return text;
}

export function stripTags(html = "") {
  const unwrapped = String(html || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  return decodeEntities(unwrapped.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

// ---------------------------------------------------------------------------
// RSS 2.0 & Atom Parser
// ---------------------------------------------------------------------------

export function parseRssItems(xml, limit = 8) {
  const raw = String(xml || "").trim();
  if (!raw) return [];
  if (/^<!doctype\s+html/i.test(raw) || (/^<html[\s>]/i.test(raw) && !/<(rss|feed)\b/i.test(raw))) {
    throw new Error("返回非 RSS/Atom 内容 (HTML 页面)");
  }

  const items = [];
  const itemMatches = raw.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
  for (const block of itemMatches.slice(0, limit)) {
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const altLinkMatch =
      block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*\/?>/i) ||
      block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i) ||
      block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    const descMatch =
      block.match(/<description[^>]*>([\s\S]*?)<\/description>/i) ||
      block.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i) ||
      block.match(/<content(?::encoded)?[^>]*>([\s\S]*?)<\/content(?::encoded)?>/i);
    const dateMatch =
      block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) ||
      block.match(/<published[^>]*>([\s\S]*?)<\/published>/i) ||
      block.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i) ||
      block.match(/<dc:date[^>]*>([\s\S]*?)<\/dc:date>/i);

    const title = stripTags(titleMatch?.[1] || "");
    const url = stripTags(altLinkMatch?.[1] || "");
    const summary = stripTags(descMatch?.[1] || "").slice(0, 220);
    const pubRaw = stripTags(dateMatch?.[1] || "");
    let publishedAt = null;
    if (pubRaw) {
      const parsedTs = Date.parse(pubRaw);
      if (Number.isFinite(parsedTs)) {
        publishedAt = new Date(parsedTs).toISOString();
      }
    }

    if (title) {
      items.push({ title, url, summary, publishedAt });
    }
  }
  return items;
}

// ---------------------------------------------------------------------------
// Deduplication Helpers (Canonical URL, Normalized Title, Fuzzy Bigram Match)
// ---------------------------------------------------------------------------

export function canonicalizeUrl(rawUrl, rules = DEFAULT_DEDUP_RULES) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const stripSet = new Set((rules.stripTrackingParams || []).map((k) => k.toLowerCase()));
    const kept = [];
    for (const [k, v] of u.searchParams.entries()) {
      const kl = k.toLowerCase();
      if (stripSet.has(kl) || kl.startsWith("utm_")) continue;
      kept.push([kl, v]);
    }
    kept.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
    const qs = kept.length ? `?${kept.map(([k, v]) => `${k}=${v}`).join("&")}` : "";
    const pathname = u.pathname.replace(/\/+$/, "") || "/";
    return `${host}${pathname}${qs}`.toLowerCase();
  } catch {
    return trimmed.toLowerCase().replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "");
  }
}

export function normalizeTitle(rawTitle = "") {
  return decodeEntities(String(rawTitle || ""))
    // Strip fluctuating GitHub star suffix e.g. "(★12345)"
    .replace(/\s*\([★☆⭐]\s*[\d,.kKmM]+\)\s*$/u, "")
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildBigrams(text) {
  const compact = text.replace(/\s+/g, "");
  if (compact.length < 2) return new Set(compact ? [compact] : []);
  const grams = new Set();
  for (let i = 0; i < compact.length - 1; i++) {
    grams.add(compact.slice(i, i + 2));
  }
  return grams;
}

export function computeTitleSimilarity(titleA, titleB) {
  const a = normalizeTitle(titleA);
  const b = normalizeTitle(titleB);
  if (!a || !b) return 0;
  if (a === b) return 1;

  // Word Jaccard for Latin/mixed titles + Character Bigram Dice for CJK & mixed titles
  const gramsA = buildBigrams(a);
  const gramsB = buildBigrams(b);
  if (gramsA.size === 0 || gramsB.size === 0) return 0;

  let overlap = 0;
  for (const g of gramsA) {
    if (gramsB.has(g)) overlap++;
  }
  const dice = (2 * overlap) / (gramsA.size + gramsB.size);

  const wordsA = new Set(a.split(" ").filter((w) => w.length > 1));
  const wordsB = new Set(b.split(" ").filter((w) => w.length > 1));
  let wordScore = 0;
  if (wordsA.size >= 2 && wordsB.size >= 2) {
    let wOverlap = 0;
    for (const w of wordsA) {
      if (wordsB.has(w)) wOverlap++;
    }
    wordScore = wOverlap / (wordsA.size + wordsB.size - wOverlap);
  }

  return Math.max(dice, wordScore);
}

export function isNoiseTitle(title, rules = DEFAULT_DEDUP_RULES) {
  const clean = decodeEntities(String(title || "")).trim();
  if (clean.length < (rules.minTitleLength || 4)) return true;
  for (const pattern of rules.excludePatterns || []) {
    try {
      if (new RegExp(pattern, "i").test(clean)) return true;
    } catch {
      // ignore invalid regex
    }
  }
  return false;
}

export function isDuplicateIntel(candidate, existingItems, rules = DEFAULT_DEDUP_RULES, nowMs = Date.now()) {
  if (!rules?.enabled) return { duplicate: false, reason: null, matchedId: null };

  const candUrl = canonicalizeUrl(candidate.url, rules);
  const candTitle = normalizeTitle(candidate.title);
  const windowMs = (rules.windowHours || 48) * 3600 * 1000;
  const threshold = rules.similarityThreshold ?? 0.72;

  for (const item of existingItems || []) {
    if (item.createdAt && windowMs > 0) {
      const age = nowMs - Date.parse(item.createdAt);
      if (Number.isFinite(age) && age > windowMs) continue;
    }

    const existUrl = canonicalizeUrl(item.url, rules);
    if (candUrl && existUrl && candUrl === existUrl) {
      return { duplicate: true, reason: "canonical_url", matchedId: item.id || null };
    }

    const existTitle = normalizeTitle(item.title);
    if (candTitle && existTitle && candTitle === existTitle) {
      return { duplicate: true, reason: "normalized_title", matchedId: item.id || null };
    }

    if (candTitle && existTitle) {
      const sim = computeTitleSimilarity(candTitle, existTitle);
      if (sim >= threshold) {
        return {
          duplicate: true,
          reason: `fuzzy_title(${sim.toFixed(2)})`,
          matchedId: item.id || null,
        };
      }
    }
  }

  return { duplicate: false, reason: null, matchedId: null };
}

// ---------------------------------------------------------------------------
// Hotness Scoring & Urgency Grading
// ---------------------------------------------------------------------------

const URGENCY_RANK = { normal: 1, watch: 2, hot: 3 };

export function meetsMinUrgency(urgency, minUrgency = "normal") {
  return (URGENCY_RANK[urgency] || 1) >= (URGENCY_RANK[minUrgency] || 1);
}

export function scoreAndGradeItem(item, scoring = DEFAULT_SCORING_RULES, nowMs = Date.now()) {
  let score = Number.isFinite(item.baseScore) ? item.baseScore : 38;

  // Recency boost
  if (item.publishedAt) {
    const ageHours = (nowMs - Date.parse(item.publishedAt)) / 3600000;
    if (Number.isFinite(ageHours) && ageHours >= -1) {
      if (ageHours <= 2) score += 24;
      else if (ageHours <= 6) score += 18;
      else if (ageHours <= 12) score += 12;
      else if (ageHours <= 24) score += 6;
      else if (ageHours > 72) score -= 12;
    }
  }

  // Keyword boost
  const haystack = `${item.title || ""} ${item.summary || ""}`.toLowerCase();
  const domainKeywords = scoring.hotKeywords?.[item.category] || [];
  const globalKeywords = scoring.hotKeywords?.global || [];

  let kwHits = 0;
  for (const kw of globalKeywords) {
    if (haystack.includes(kw.toLowerCase())) {
      kwHits++;
      score += 8;
    }
  }
  for (const kw of domainKeywords) {
    if (haystack.includes(kw.toLowerCase())) {
      kwHits++;
      score += 7;
    }
  }
  // Cap keyword bonus so engagement + recency stay balanced
  if (kwHits > 4) {
    score -= (kwHits - 4) * 6;
  }

  const heatScore = Math.max(0, Math.min(100, Math.round(score)));
  const urgency =
    heatScore >= (scoring.hotThreshold ?? 70)
      ? "hot"
      : heatScore >= (scoring.watchThreshold ?? 40)
      ? "watch"
      : "normal";

  return {
    ...item,
    title: decodeEntities(item.title || "").trim(),
    summary: decodeEntities(item.summary || "").trim(),
    heatScore,
    urgency,
  };
}

// ---------------------------------------------------------------------------
// Live Multi-Channel Source Fetchers
// ---------------------------------------------------------------------------

export async function fetchSourceItems(source, { fetchImpl = fetch, maxPerSource = 8 } = {}) {
  const results = [];
  const limit = Math.max(1, Math.min(15, source.maxItems || maxPerSource));

  if (source.type === "hn_top") {
    const idsRes = await fetchImpl("https://hacker-news.firebaseio.com/v0/topstories.json", {
      signal: AbortSignal.timeout(8000),
    });
    if (!idsRes.ok) throw new Error(`HN HTTP ${idsRes.status}`);
    const ids = (await idsRes.json()).slice(0, limit);
    const stories = await Promise.all(
      ids.map((id) =>
        fetchImpl(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
          signal: AbortSignal.timeout(6000),
        })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      )
    );
    for (const s of stories) {
      if (!s?.title) continue;
      const pts = s.score || 0;
      const comments = s.descendants || 0;
      const baseScore = Math.min(82, 34 + Math.round(pts / 8) + Math.round(comments / 12));
      results.push({
        title: s.title,
        category: source.category,
        baseScore,
        source: source.name,
        url: s.url || `https://news.ycombinator.com/item?id=${s.id}`,
        summary: `HN 热度 ${pts} 分 · ${comments} 条讨论，追踪前沿开发者与 AI 工程动向。`,
        publishedAt: s.time ? new Date(s.time * 1000).toISOString() : null,
      });
    }
  } else if (source.type === "github_ai") {
    const sinceDate = new Date(Date.now() - 14 * 86400 * 1000).toISOString().slice(0, 10);
    const url = `https://api.github.com/search/repositories?q=(ai+OR+agent+OR+llm+OR+mcp)+pushed:>=${sinceDate}&sort=stars&order=desc&per_page=${limit}`;
    const res = await fetchImpl(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "Antigravity-Agent-Command-Center/2.0",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
    const data = await res.json();
    for (const repo of data.items || []) {
      const stars = repo.stargazers_count || 0;
      const baseScore = stars >= 50000 ? 78 : stars >= 10000 ? 68 : stars >= 3000 ? 56 : 44;
      results.push({
        title: `${repo.full_name} (★${stars})`,
        category: source.category,
        baseScore,
        source: source.name,
        url: repo.html_url,
        summary: (repo.description || "近期活跃的 AI / Agent 开源项目").slice(0, 180),
        publishedAt: repo.pushed_at || repo.updated_at || null,
      });
    }
  } else if (source.type === "v2ex_hot") {
    const endpoint = source.url || "https://www.v2ex.com/api/topics/hot.json";
    const res = await fetchImpl(endpoint, {
      headers: { "User-Agent": "Mozilla/5.0 Antigravity-Agent-Command-Center/2.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`V2EX HTTP ${res.status}`);
    const topics = await res.json();
    for (const t of (Array.isArray(topics) ? topics : []).slice(0, limit)) {
      if (!t?.title) continue;
      const replies = t.replies || 0;
      const nodeTitle = t.node?.title || "热议";
      const baseScore = Math.min(82, 36 + Math.round(replies * 0.65));
      results.push({
        title: t.title,
        category: source.category,
        baseScore,
        source: source.name,
        url: t.url || `https://www.v2ex.com/t/${t.id}`,
        summary: `V2EX [${nodeTitle}] · ${replies} 条回复${t.content ? `：${stripTags(t.content).slice(0, 110)}` : ""}`,
        publishedAt: t.last_touched ? new Date(t.last_touched * 1000).toISOString() : null,
      });
    }
  } else if (source.type === "rss" && source.url) {
    const res = await fetchImpl(source.url, {
      headers: {
        "User-Agent": "Mozilla/5.0 Antigravity-Agent-Command-Center/2.0",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) throw new Error(`RSS HTTP ${res.status}`);
    const xml = await res.text();
    const parsed = parseRssItems(xml, limit);
    for (const item of parsed) {
      results.push({
        title: item.title,
        category: source.category,
        baseScore: 44,
        source: source.name,
        url: item.url,
        summary: item.summary || `来自 ${source.name} 的最新追踪条目。`,
        publishedAt: item.publishedAt,
      });
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// End-to-End Multi-Channel Pipeline Execution
// ---------------------------------------------------------------------------

function makeIntelId() {
  return `intel_${crypto.randomBytes(4).toString("hex")}`;
}

export async function runIntelPipeline({
  sources,
  existingIntel = [],
  category = "all",
  minUrgency = "normal",
  maxPerCategory = DEFAULT_SCORING_RULES.maxItemsPerCategory,
  maxTotal = 24,
  dedupRules = DEFAULT_DEDUP_RULES,
  scoringRules = DEFAULT_SCORING_RULES,
  fetchImpl = fetch,
  nowMs = Date.now(),
} = {}) {
  const started = Date.now();
  const targets = (sources || []).filter(
    (s) => s.enabled && (!category || category === "all" || s.category === category)
  );

  const rawItems = [];
  const errors = [];
  const sourceStatuses = [];

  await Promise.all(
    targets.map(async (src) => {
      const t0 = Date.now();
      try {
        const items = await fetchSourceItems(src, {
          fetchImpl,
          maxPerSource: scoringRules.maxItemsPerSource || 8,
        });
        rawItems.push(...items.map((it) => ({ ...it, _sourceId: src.id })));
        sourceStatuses.push({
          sourceId: src.id,
          name: src.name,
          category: src.category,
          ok: true,
          fetchedCount: items.length,
          latencyMs: Date.now() - t0,
          error: null,
        });
      } catch (err) {
        const msg = err?.message || "抓取失败";
        errors.push(`${src.name}: ${msg}`);
        sourceStatuses.push({
          sourceId: src.id,
          name: src.name,
          category: src.category,
          ok: false,
          fetchedCount: 0,
          latencyMs: Date.now() - t0,
          error: msg,
        });
      }
    })
  );

  // Filter noise and score all candidates
  let noiseFiltered = 0;
  const scored = [];
  for (const item of rawItems) {
    if (isNoiseTitle(item.title, dedupRules)) {
      noiseFiltered++;
      continue;
    }
    scored.push(scoreAndGradeItem(item, scoringRules, nowMs));
  }

  // Sort highest heatScore first so when duplicates collide, the strongest/richest signal wins
  scored.sort((a, b) => (b.heatScore || 0) - (a.heatScore || 0));

  // Deduplicate against existing intel AND within current batch, respecting category & urgency thresholds
  const comparisonPool = [...existingIntel];
  const dedupedByCategory = new Map();
  let dedupSkipped = 0;
  let urgencyFiltered = 0;

  for (const item of scored) {
    if (!meetsMinUrgency(item.urgency, minUrgency)) {
      urgencyFiltered++;
      continue;
    }

    const dup = isDuplicateIntel(item, comparisonPool, dedupRules, nowMs);
    if (dup.duplicate) {
      dedupSkipped++;
      continue;
    }

    comparisonPool.unshift(item);
    if (!dedupedByCategory.has(item.category)) {
      dedupedByCategory.set(item.category, []);
    }
    dedupedByCategory.get(item.category).push(item);
  }

  // Round-robin across categories so all 4 channels get fair top-heat representation
  const categoryOrder = ["ai_tech", "social_trend", "finance", "competitor"];
  for (const cat of dedupedByCategory.keys()) {
    if (!categoryOrder.includes(cat)) categoryOrder.push(cat);
  }

  const accepted = [];
  const categoryCounts = {};
  let quotaSkipped = 0;
  const tsIso = new Date(nowMs).toISOString();

  let progressed = true;
  while (progressed) {
    progressed = false;
    for (const cat of categoryOrder) {
      const queue = dedupedByCategory.get(cat);
      if (!queue || queue.length === 0) continue;
      const catCount = categoryCounts[cat] || 0;
      if (maxPerCategory > 0 && catCount >= maxPerCategory) continue;
      if (maxTotal > 0 && accepted.length >= maxTotal) break;

      const item = queue.shift();
      accepted.push({
        id: makeIntelId(),
        title: item.title,
        category: item.category,
        urgency: item.urgency,
        heatScore: item.heatScore,
        source: item.source,
        url: item.url || "",
        summary: item.summary || "",
        publishedAt: item.publishedAt || null,
        createdAt: tsIso,
      });
      categoryCounts[cat] = catCount + 1;
      progressed = true;
    }
    if (maxTotal > 0 && accepted.length >= maxTotal) break;
  }

  for (const queue of dedupedByCategory.values()) {
    quotaSkipped += queue.length;
  }

  // Present final accepted items ordered by heatScore desc
  accepted.sort((a, b) => (b.heatScore || 0) - (a.heatScore || 0));

  const hotCount = accepted.filter((i) => i.urgency === "hot").length;

  return {
    checkedSources: targets.length,
    rawCount: rawItems.length,
    noiseFiltered,
    dedupSkipped,
    urgencyFiltered,
    quotaSkipped,
    addedCount: accepted.length,
    hotCount,
    addedItems: accepted,
    errors,
    sourceStatuses,
    latencyMs: Date.now() - started,
    ranAt: tsIso,
  };
}
