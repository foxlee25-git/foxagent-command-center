import crypto from "node:crypto";
import os from "node:os";

export const PROVIDER_PRESETS = {
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    badge: "300+ Models",
    protocol: "openai",
    baseUrl: "https://openrouter.ai/api/v1",
    fastModel: "google/gemini-2.5-flash",
    proModel: "anthropic/claude-sonnet-4",
    liteModel: "google/gemini-2.5-flash-lite",
    keyHint: "sk-or-v1-...",
  },
  deepseek: {
    id: "deepseek",
    label: "DeepSeek",
    badge: "Best Value",
    protocol: "openai",
    baseUrl: "https://api.deepseek.com/v1",
    fastModel: "deepseek-chat",
    proModel: "deepseek-reasoner",
    liteModel: "deepseek-chat",
    keyHint: "sk-...",
  },
  openai: {
    id: "openai",
    label: "OpenAI / Codex",
    badge: "GPT & Codex",
    protocol: "openai",
    baseUrl: "https://api.openai.com/v1",
    fastModel: "gpt-4.1-mini",
    proModel: "gpt-5.1-codex",
    liteModel: "gpt-4.1-nano",
    keyHint: "sk-proj-...",
  },
  anthropic: {
    id: "anthropic",
    label: "Anthropic Claude",
    badge: "Claude Direct",
    protocol: "anthropic",
    baseUrl: "https://api.anthropic.com/v1",
    fastModel: "claude-haiku-4-5",
    proModel: "claude-sonnet-4-5",
    liteModel: "claude-haiku-4-5",
    keyHint: "sk-ant-...",
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    badge: "Gemini Direct",
    protocol: "openai",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    fastModel: "gemini-2.5-flash",
    proModel: "gemini-2.5-pro",
    liteModel: "gemini-2.5-flash-lite",
    keyHint: "AIza...",
  },
  openai_compatible: {
    id: "openai_compatible",
    label: "Custom Relay",
    badge: "OpenAI API",
    protocol: "openai",
    baseUrl: "https://api.openai.com/v1",
    fastModel: "gpt-4.1-mini",
    proModel: "gpt-4.1",
    liteModel: "gpt-4.1-nano",
    keyHint: "sk-...",
  },
};

export const CREDIT_PLANS = [
  {
    id: "starter",
    nameEn: "Starter Pack",
    nameZh: "入门能量包",
    priceUsd: 9,
    credits: 500,
    recurring: false,
    badgeEn: "MOST POPULAR",
    badgeZh: "首单破冰",
    perksEn: [
      "500 Credits (never expire)",
      "Unlock all 5 Pixel Studio themes",
      "Custom Skill UI wrappers & JSON export",
    ],
    perksZh: [
      "500 能量点（永不过期）",
      "解锁全部 5 套像素工作室皮肤",
      "无限 Skill 图形表单套壳与导出",
    ],
    checkoutEnv: "POLAR_CHECKOUT_STARTER",
  },
  {
    id: "pro",
    nameEn: "Pro Studio",
    nameZh: "Pro 工作室月卡",
    priceUsd: 19,
    credits: 1500,
    recurring: true,
    badgeEn: "BEST VALUE",
    badgeZh: "重度推荐",
    perksEn: [
      "1,500 Credits / month",
      "All 5+ Pixel themes & 8-bit SFX",
      "Scheduled Cron + Webhook alerts",
    ],
    perksZh: [
      "每月 1,500 能量点",
      "全套像素皮肤 + 8-bit 音效",
      "定时 Cron 巡检 + Webhook 推送",
    ],
    checkoutEnv: "POLAR_CHECKOUT_PRO",
  },
  {
    id: "power",
    nameEn: "Power Top-Up",
    nameZh: "大额加油包",
    priceUsd: 49,
    credits: 5000,
    recurring: false,
    badgeEn: "HEAVY OPS",
    badgeZh: "高频工作流",
    perksEn: [
      "5,000 Credits (bulk savings)",
      "Priority flagship model routing",
      "Multi-engine workflow automation",
    ],
    perksZh: [
      "5,000 能量点（大额特惠）",
      "旗舰模型高优路由",
      "多引擎跨平台工作流加速",
    ],
    checkoutEnv: "POLAR_CHECKOUT_POWER",
  },
];

export const TIER_CREDIT_COST = {
  flash_lite: 1,
  flash: 2,
  pro: 5,
};

// ---------------------------------------------------------------------------
// AES-256-GCM Secret Encryption for stored BYOK API Keys
// ---------------------------------------------------------------------------
function getEncryptionKey() {
  const seed =
    process.env.KEY_ENCRYPTION_SECRET ||
    `fox-local-${os.hostname()}-${os.userInfo().username}-v5`;
  return crypto.createHash("sha256").update(seed).digest();
}

export function encryptSecret(plain = "") {
  const text = String(plain || "").trim();
  if (!text) return "";
  if (text.startsWith("enc:v1:")) return text;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(stored = "") {
  const text = String(stored || "").trim();
  if (!text) return "";
  if (!text.startsWith("enc:v1:")) return text; // legacy plaintext compatibility
  try {
    const [, , ivHex, tagHex, dataHex] = text.split(":");
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      getEncryptionKey(),
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(dataHex, "hex")),
      decipher.final(),
    ]);
    return plain.toString("utf8");
  } catch {
    return "";
  }
}

export function defaultBilling() {
  return {
    plan: "free",
    credits: 50,
    totalSpentCredits: 0,
    totalEstimatedCostUsd: 0,
    dailyCapCredits: 200,
    todayDate: new Date().toISOString().slice(0, 10),
    todaySpentCredits: 0,
    byokEnabled: false,
    processedOrderIds: [],
    transactions: [
      {
        id: `tx_${crypto.randomBytes(4).toString("hex")}`,
        type: "grant",
        creditsDelta: 50,
        costUsd: 0,
        label: "Welcome Free Starter Credits",
        modelUsed: "-",
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

export function defaultGateway() {
  return {
    provider: process.env.HOSTED_PROVIDER || "openrouter",
    baseUrl: process.env.HOSTED_GATEWAY_URL || "https://openrouter.ai/api/v1",
    apiKey: "",
    fastModel: process.env.HOSTED_FAST_MODEL || "google/gemini-2.5-flash",
    proModel: process.env.HOSTED_PRO_MODEL || "anthropic/claude-sonnet-4",
    liteModel: process.env.HOSTED_LITE_MODEL || "google/gemini-2.5-flash-lite",
    siteUrl: process.env.APP_PUBLIC_URL || "https://foxstudio.ai",
    appName: "Fox AI Office",
  };
}

export function resolveApiKey(gateway) {
  const saved = decryptSecret(gateway?.apiKey || "");
  if (saved) return saved;
  const prov = gateway?.provider || "openrouter";
  if (prov === "deepseek" && process.env.DEEPSEEK_API_KEY) return process.env.DEEPSEEK_API_KEY.trim();
  if (prov === "anthropic" && process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY.trim();
  if (prov === "openai" && process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY.trim();
  if (prov === "gemini" && process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  return (process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY || "").trim();
}

export function resolveModelForTier(gateway, tier = "flash") {
  const preset = PROVIDER_PRESETS[gateway?.provider || "openrouter"] || PROVIDER_PRESETS.openrouter;
  if (tier === "pro") return gateway?.proModel || preset.proModel;
  if (tier === "flash_lite") return gateway?.liteModel || preset.liteModel;
  return gateway?.fastModel || preset.fastModel;
}

export function getPublicPlans() {
  return CREDIT_PLANS.map((p) => ({
    ...p,
    checkoutUrl: process.env[p.checkoutEnv] || "",
  }));
}

export function sanitizeGateway(gateway) {
  const effectiveKey = resolveApiKey(gateway);
  return {
    provider: gateway?.provider || "openrouter",
    baseUrl: gateway?.baseUrl || "https://openrouter.ai/api/v1",
    fastModel: gateway?.fastModel || "google/gemini-2.5-flash",
    proModel: gateway?.proModel || "anthropic/claude-sonnet-4",
    liteModel: gateway?.liteModel || "google/gemini-2.5-flash-lite",
    hasKey: Boolean(effectiveKey),
    keySource: gateway?.apiKey ? "encrypted_saved" : effectiveKey ? "env" : "none",
    apiKey: gateway?.apiKey ? "••••••••" : "",
    presets: Object.values(PROVIDER_PRESETS),
  };
}

export function ensureDailyCounter(billing) {
  const today = new Date().toISOString().slice(0, 10);
  if (billing.todayDate !== today) {
    billing.todayDate = today;
    billing.todaySpentCredits = 0;
  }
}

async function callSingleUpstream({ provider, baseUrl, apiKey, model, systemPrompt, userPrompt, siteUrl, appName }) {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const isAnthropic =
    provider === "anthropic" || cleanBase.includes("api.anthropic.com");

  if (isAnthropic) {
    const res = await fetch(`${cleanBase}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 2048,
        ...(systemPrompt ? { system: systemPrompt } : {}),
        messages: [{ role: "user", content: userPrompt }],
      }),
      signal: AbortSignal.timeout(45000),
    });
    const rawText = await res.text();
    if (!res.ok) {
      return { ok: false, status: res.status, error: `Anthropic HTTP ${res.status}: ${rawText.slice(0, 320)}` };
    }
    const json = JSON.parse(rawText);
    const content = (json.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n") || rawText.slice(0, 2000);
    const usage = json.usage || {};
    const costUsd = Number(
      ((usage.input_tokens || 500) * 0.000003 + (usage.output_tokens || 400) * 0.000015).toFixed(6)
    );
    return { ok: true, model: json.model || model, content, usage, costUsd };
  }

  // Standard OpenAI-compatible (/chat/completions) — works for OpenRouter, DeepSeek, OpenAI/Codex, Gemini OpenAI endpoint
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (provider === "openrouter" || cleanBase.includes("openrouter.ai")) {
    headers["HTTP-Referer"] = siteUrl || "https://foxstudio.ai";
    headers["X-Title"] = appName || "Fox AI Office";
  }

  const res = await fetch(`${cleanBase}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages: [
        ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
        { role: "user", content: userPrompt },
      ],
      temperature: 0.6,
    }),
    signal: AbortSignal.timeout(45000),
  });

  const rawText = await res.text();
  if (!res.ok) {
    return { ok: false, status: res.status, error: `Upstream HTTP ${res.status}: ${rawText.slice(0, 320)}` };
  }

  let json = {};
  try {
    json = JSON.parse(rawText);
  } catch {
    // ignore
  }
  const content = json?.choices?.[0]?.message?.content || rawText.slice(0, 2000);
  const usage = json?.usage || {};
  const costUsd = Number(
    (
      usage.cost ??
      json.cost ??
      ((usage.prompt_tokens || 500) * 0.000001 + (usage.completion_tokens || 400) * 0.000003)
    ).toFixed(6)
  );
  return { ok: true, model: json?.model || model, content, usage, costUsd };
}

export async function runHostedCompletion({ gateway, billing, tier = "flash", title, systemPrompt, userPrompt }) {
  const started = Date.now();
  ensureDailyCounter(billing);

  const creditCost = billing.byokEnabled ? 0 : (TIER_CREDIT_COST[tier] ?? 2);
  if (creditCost > 0) {
    if ((billing.credits || 0) < creditCost) {
      return {
        ok: false,
        code: "INSUFFICIENT_CREDITS",
        creditsCharged: 0,
        costUsd: 0,
        modelUsed: resolveModelForTier(gateway, tier),
        output: `Insufficient Credits (need ${creditCost}, have ${billing.credits || 0}). Top up in Credits & Plans or enable BYOK.`,
        latencyMs: Date.now() - started,
      };
    }
    if ((billing.todaySpentCredits || 0) + creditCost > (billing.dailyCapCredits || 200)) {
      return {
        ok: false,
        code: "DAILY_CAP_REACHED",
        creditsCharged: 0,
        costUsd: 0,
        modelUsed: resolveModelForTier(gateway, tier),
        output: `Daily safety cap reached (${billing.todaySpentCredits}/${billing.dailyCapCredits} Credits). Raise the daily cap in Credits & Plans to continue.`,
        latencyMs: Date.now() - started,
      };
    }
  }

  const apiKey = resolveApiKey(gateway);
  const primaryModel = resolveModelForTier(gateway, tier);
  const fallbackModel = resolveModelForTier(gateway, "flash");
  const provider = gateway?.provider || "openrouter";
  const baseUrl = (gateway?.baseUrl || "https://openrouter.ai/api/v1").replace(/\/+$/, "");

  if (!apiKey) {
    const previewOutput = [
      `### [SANDBOX PREVIEW] ${title}`,
      ``,
      `> No live API key configured yet. Showing interactive Sandbox Preview so you can verify the Credits & Output Card flow.`,
      ``,
      `**Provider / Model:** \`${provider}\` → \`${primaryModel}\` (${tier.toUpperCase()} · ${creditCost} Credits)`,
      `**Prompt Received:** ${userPrompt.slice(0, 220)}${userPrompt.length > 220 ? "..." : ""}`,
      ``,
      `#### Connect Live Models in 10 Seconds`,
      `1. Click **⚡ Credits** in the top bar and pick a 1-click preset (**OpenRouter**, **DeepSeek**, **OpenAI / Codex**, **Claude**, or **Gemini**).`,
      `2. Paste your API key (stored encrypted with \`AES-256-GCM\`) to switch instantly to live inference.`,
      `3. Failed upstream requests automatically retry and **never charge Credits** on error.`,
    ].join("\n");

    return {
      ok: true,
      simulated: true,
      creditsCharged: creditCost,
      costUsd: 0,
      modelUsed: primaryModel,
      output: previewOutput,
      latencyMs: Date.now() - started,
    };
  }

  // Primary attempt + 1 automatic fallback/retry on 429/5xx/timeout (0 credits charged if both fail)
  const modelsToTry =
    primaryModel !== fallbackModel ? [primaryModel, fallbackModel] : [primaryModel, primaryModel];

  let lastErr = "unknown_error";
  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    try {
      const attempt = await callSingleUpstream({
        provider,
        baseUrl,
        apiKey,
        model,
        systemPrompt,
        userPrompt,
        siteUrl: gateway?.siteUrl,
        appName: gateway?.appName,
      });
      if (attempt.ok) {
        return {
          ok: true,
          simulated: false,
          creditsCharged: creditCost,
          costUsd: attempt.costUsd,
          modelUsed: attempt.model,
          usage: attempt.usage,
          output: attempt.content,
          latencyMs: Date.now() - started,
        };
      }
      lastErr = attempt.error;
      // Only retry on rate-limit (429) or server errors (5xx)
      if (attempt.status && attempt.status < 500 && attempt.status !== 429) {
        break;
      }
    } catch (err) {
      lastErr = `Network/Timeout calling ${baseUrl}: ${err?.message || "timeout"}`;
    }
    if (i === 0) await new Promise((r) => setTimeout(r, 600));
  }

  // Strict guarantee: NEVER deduct Credits when upstream fails
  return {
    ok: false,
    code: "UPSTREAM_FAILED",
    creditsCharged: 0,
    costUsd: 0,
    modelUsed: primaryModel,
    output: `${lastErr} (0 Credits charged)`,
    latencyMs: Date.now() - started,
  };
}

export function verifyWebhookSignature(rawBody, signatureHeader, secret) {
  if (!secret) return true;
  if (!signatureHeader) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const cleanSig = String(signatureHeader).replace(/^sha256=/i, "").trim();
  if (cleanSig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(cleanSig), Buffer.from(expected));
}
