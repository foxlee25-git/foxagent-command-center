import crypto from "node:crypto";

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
      "Custom Skill UI wrappers",
    ],
    perksZh: [
      "500 能量点（永不过期）",
      "解锁全部 5 套像素工作室皮肤",
      "无限 Skill 图形表单套壳",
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
    provider: "openrouter",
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
  return (gateway?.apiKey || process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY || "").trim();
}

export function resolveModelForTier(gateway, tier = "flash") {
  if (tier === "pro") return gateway?.proModel || "anthropic/claude-sonnet-4";
  if (tier === "flash_lite") return gateway?.liteModel || "google/gemini-2.5-flash-lite";
  return gateway?.fastModel || "google/gemini-2.5-flash";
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
    keySource: gateway?.apiKey ? "saved" : process.env.OPENROUTER_API_KEY ? "env" : "none",
    apiKey: gateway?.apiKey ? "••••••••" : "",
  };
}

export function ensureDailyCounter(billing) {
  const today = new Date().toISOString().slice(0, 10);
  if (billing.todayDate !== today) {
    billing.todayDate = today;
    billing.todaySpentCredits = 0;
  }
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
  const modelUsed = resolveModelForTier(gateway, tier);
  const baseUrl = (gateway?.baseUrl || "https://openrouter.ai/api/v1").replace(/\/+$/, "");

  // If no upstream API key yet, run an interactive Sandbox Preview so users can experience full Result Cards
  if (!apiKey) {
    const previewOutput = [
      `### [SANDBOX PREVIEW] ${title}`,
      ``,
      `> No OpenRouter / OpenAI-compatible API key is configured yet. Showing simulated output so you can test the full Credits & Result Card loop.`,
      ``,
      `**Routed Model:** \`${modelUsed}\` (${tier.toUpperCase()} tier · ${creditCost} Credits)`,
      `**Prompt Received:** ${userPrompt.slice(0, 220)}${userPrompt.length > 220 ? "..." : ""}`,
      ``,
      `#### Suggested Actionable Output`,
      `1. **Key Insight**: Your multi-agent workflow & Skill wrapper executed cleanly through the Hosted Cloud Gateway.`,
      `2. **Connect Live Tokens**: Open **⚡ Credits & Gateway** in the top bar and paste your **OpenRouter API Key** (or set \`OPENROUTER_API_KEY\` in \`.env\`) to switch instantly from Sandbox Preview to live LLM responses.`,
      `3. **Margin Ready**: This request billed **${creditCost} Credits** (~$0.036 retail value vs ~$0.004 flash upstream cost).`,
    ].join("\n");

    return {
      ok: true,
      simulated: true,
      creditsCharged: creditCost,
      costUsd: 0,
      modelUsed,
      output: previewOutput,
      latencyMs: Date.now() - started,
    };
  }

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if ((gateway?.provider || "openrouter") === "openrouter") {
    headers["HTTP-Referer"] = gateway?.siteUrl || "https://foxstudio.ai";
    headers["X-Title"] = gateway?.appName || "Fox AI Office";
  }

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: modelUsed,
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
      return {
        ok: false,
        code: `UPSTREAM_${res.status}`,
        creditsCharged: 0,
        costUsd: 0,
        modelUsed,
        output: `Upstream Gateway HTTP ${res.status}: ${rawText.slice(0, 360)}`,
        latencyMs: Date.now() - started,
      };
    }

    let json = {};
    try {
      json = JSON.parse(rawText);
    } catch {
      // ignore
    }
    const content = json?.choices?.[0]?.message?.content || rawText.slice(0, 2000);
    const usage = json?.usage || {};
    // OpenRouter returns total_cost or cost in usage/root; fallback estimate if absent
    const costUsd = Number(
      usage.cost ??
        json.cost ??
        ((usage.prompt_tokens || 500) * 0.000001 + (usage.completion_tokens || 400) * 0.000003)
    );

    return {
      ok: true,
      simulated: false,
      creditsCharged: creditCost,
      costUsd: Number(costUsd.toFixed(6)),
      modelUsed: json?.model || modelUsed,
      usage,
      output: content,
      latencyMs: Date.now() - started,
    };
  } catch (err) {
    return {
      ok: false,
      code: "NETWORK_ERROR",
      creditsCharged: 0,
      costUsd: 0,
      modelUsed,
      output: `Failed to reach ${baseUrl}: ${err?.message || "network_error"}`,
      latencyMs: Date.now() - started,
    };
  }
}

export function verifyWebhookSignature(rawBody, signatureHeader, secret) {
  if (!secret) return true; // local dev without secret configured
  if (!signatureHeader) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const cleanSig = String(signatureHeader).replace(/^sha256=/i, "").trim();
  if (cleanSig.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(cleanSig), Buffer.from(expected));
}
