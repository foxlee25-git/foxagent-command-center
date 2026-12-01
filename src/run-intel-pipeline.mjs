#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_DEDUP_RULES,
  DEFAULT_SCORING_RULES,
  defaultSources,
  reconcileSources,
  runIntelPipeline,
} from "./intel-pipeline.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const opts = {
    dataDir: "",
    category: "all",
    minUrgency: "watch",
    maxPerCategory: 5,
    maxTotal: 16,
    dryRun: false,
    json: false,
    reconcile: true,
  };
  for (const arg of argv) {
    if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--no-reconcile") opts.reconcile = false;
    else if (arg.startsWith("--data-dir=")) opts.dataDir = arg.slice("--data-dir=".length);
    else if (arg.startsWith("--category=")) opts.category = arg.slice("--category=".length);
    else if (arg.startsWith("--min-urgency=")) opts.minUrgency = arg.slice("--min-urgency=".length);
    else if (arg.startsWith("--max-per-category=")) {
      const n = Number(arg.slice("--max-per-category=".length));
      if (Number.isFinite(n) && n >= 0) opts.maxPerCategory = n;
    } else if (arg.startsWith("--max-items=")) {
      const n = Number(arg.slice("--max-items=".length));
      if (Number.isFinite(n) && n >= 0) opts.maxTotal = n;
    }
  }
  return opts;
}

async function resolveStateFile(explicitDataDir) {
  if (explicitDataDir) {
    return path.join(path.resolve(explicitDataDir), "state.json");
  }
  const activePluginData = path.join(
    os.homedir(),
    ".gemini",
    "antigravity",
    "plugin_data",
    "agent-command-center",
    "state.json"
  );
  try {
    await fs.access(activePluginData);
    return activePluginData;
  } catch {
    return path.join(PLUGIN_ROOT, "data", "state.json");
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const stateFile = await resolveStateFile(opts.dataDir);
  let state;
  try {
    const raw = await fs.readFile(stateFile, "utf-8");
    state = JSON.parse(raw);
  } catch {
    state = {
      version: 3,
      sources: defaultSources(),
      intel: [],
      dedupRules: DEFAULT_DEDUP_RULES,
    };
  }

  const sources = opts.reconcile ? reconcileSources(state.sources) : state.sources || defaultSources();
  const dedupRules = { ...DEFAULT_DEDUP_RULES, ...(state.dedupRules || {}) };
  const existingIntel = Array.isArray(state.intel) ? state.intel : [];

  const result = await runIntelPipeline({
    sources,
    existingIntel,
    category: opts.category,
    minUrgency: opts.minUrgency,
    maxPerCategory: opts.maxPerCategory,
    maxTotal: opts.maxTotal,
    dedupRules,
    scoringRules: DEFAULT_SCORING_RULES,
  });

  if (!opts.dryRun) {
    const statusMap = new Map(result.sourceStatuses.map((s) => [s.sourceId, s]));
    const updatedSources = sources.map((src) => {
      const st = statusMap.get(src.id);
      if (!st) return src;
      return {
        ...src,
        lastFetchedAt: st.ok ? result.ranAt : src.lastFetchedAt || null,
        lastError: st.ok ? null : st.error,
        lastCount: st.fetchedCount,
      };
    });

    state.sources = updatedSources;
    state.dedupRules = dedupRules;
    state.intel = [...result.addedItems, ...existingIntel].slice(
      0,
      DEFAULT_SCORING_RULES.maxStoredIntel
    );
    state.lastPipelineRun = {
      ranAt: result.ranAt,
      checkedSources: result.checkedSources,
      rawCount: result.rawCount,
      dedupSkipped: result.dedupSkipped,
      urgencyFiltered: result.urgencyFiltered,
      addedCount: result.addedCount,
      hotCount: result.hotCount,
      errors: result.errors,
      latencyMs: result.latencyMs,
    };

    await fs.mkdir(path.dirname(stateFile), { recursive: true });
    const tmp = `${stateFile}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(state, null, 2), "utf-8");
    await fs.rename(tmp, stateFile);
  }

  if (opts.json) {
    console.log(JSON.stringify({ stateFile, dryRun: opts.dryRun, ...result }, null, 2));
    return;
  }

  console.log(
    `[intel-pipeline] ${opts.dryRun ? "(DRY-RUN) " : ""}数据源 ${result.checkedSources} 个 | 原始 ${result.rawCount} 条 | 去重跳过 ${result.dedupSkipped} 条 | 低热过滤 ${result.urgencyFiltered} 条 | 新增入库 ${result.addedCount} 条 (高热 ${result.hotCount} 条) · ${result.latencyMs}ms`
  );
  console.log(`State file: ${stateFile}`);
  if (result.errors.length) {
    console.log("Warnings / Errors:");
    for (const e of result.errors) console.log(`  - ${e}`);
  }
  if (result.addedItems.length) {
    console.log("Top items:");
    for (const it of result.addedItems.slice(0, 10)) {
      console.log(`  [${it.urgency.toUpperCase()} ${it.heatScore}] [${it.category}] ${it.title} (${it.source})`);
    }
  }
}

main().catch((err) => {
  console.error("[intel-pipeline] Fatal:", err);
  process.exit(1);
});
