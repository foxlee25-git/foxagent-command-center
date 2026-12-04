// Lightweight Supabase Auth & Public-Mode Guard (zero external deps, Node 24 native fetch)

export function isPublicWebMode() {
  if (process.env.APP_MODE === "local") return false;
  return (
    process.env.APP_MODE === "web_public" ||
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1"
  );
}

export function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const anonKey = (process.env.SUPABASE_ANON_KEY || "").trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return {
    enabled: Boolean(url && anonKey),
    url,
    anonKey,
    serviceKey,
  };
}

export async function verifySupabaseToken(token) {
  const cfg = getSupabaseConfig();
  if (!cfg.enabled || !token) return null;
  try {
    const res = await fetch(`${cfg.url}/auth/v1/user`, {
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const user = await res.json();
    if (!user?.id) return null;
    return {
      id: user.id,
      email: user.email || "",
      name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "User",
      avatar: user.user_metadata?.avatar_url || "",
    };
  } catch {
    return null;
  }
}

export function getOAuthAuthorizeUrl(provider, redirectTo) {
  const cfg = getSupabaseConfig();
  if (!cfg.enabled) return "";
  const cleanProv = provider === "github" ? "github" : "google";
  return `${cfg.url}/auth/v1/authorize?provider=${cleanProv}&redirect_to=${encodeURIComponent(redirectTo)}`;
}

// Tools blocked when running in public multi-tenant Web SaaS mode (prevents local FS/Git/CLI exposure)
export const LOCAL_ONLY_TOOLS = new Set([
  "app_add_repo",
  "app_scan_git",
  "app_remove_repo",
  "app_autodetect_gateways",
  "app_link_claw_mcp",
  "app_create_schedule",
  "app_demo_topup",
]);

export function assertToolAllowedInMode(toolName, args = {}) {
  if (!isPublicWebMode()) return;
  if (LOCAL_ONLY_TOOLS.has(toolName)) {
    throw new Error(
      `Tool '${toolName}' is disabled in public Web SaaS mode (available in Local Desktop / Antigravity Plugin mode).`
    );
  }
  if (toolName === "app_install_skill" && args?.sourceType === "local") {
    throw new Error("Local file skill import is disabled in public Web SaaS mode. Use URL, Markdown, or Share JSON.");
  }
  if (toolName === "app_dispatch_agent" && (args?.engineId === "easyclaw" || args?.engineId === "antigravity")) {
    throw new Error("Local desktop engines (EasyClaw / Antigravity) require the local companion plugin. Use Fox Cloud or remote gateways on Web.");
  }
}

// ---------------------------------------------------------------------------
// Supabase Postgres REST Persistence (zero-dep, Vercel-safe multi-tenant store)
// ---------------------------------------------------------------------------
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function hasSupabaseAdmin() {
  const cfg = getSupabaseConfig();
  return Boolean(cfg.url && cfg.serviceKey);
}

function supabaseAdminHeaders(extra = {}) {
  const cfg = getSupabaseConfig();
  return {
    apikey: cfg.serviceKey,
    Authorization: `Bearer ${cfg.serviceKey}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

export async function loadUserStateFromSupabase(user) {
  if (!hasSupabaseAdmin() || !user?.id || !UUID_RE.test(String(user.id))) return null;
  const cfg = getSupabaseConfig();
  const uid = encodeURIComponent(user.id);
  try {
    // Ensure profile row exists (first-time signup auto-gets 50 Free Credits once)
    await fetch(`${cfg.url}/rest/v1/user_profiles?on_conflict=user_id`, {
      method: "POST",
      headers: supabaseAdminHeaders({ Prefer: "resolution=ignore-duplicates,return=minimal" }),
      body: JSON.stringify({ user_id: user.id, email: user.email || "" }),
      signal: AbortSignal.timeout(4500),
    });

    const [profRes, wsRes] = await Promise.all([
      fetch(`${cfg.url}/rest/v1/user_profiles?user_id=eq.${uid}&select=plan,credits,total_spent_credits,daily_cap_credits,today_spent_credits,byok_enabled,theme,persona,lang`, {
        headers: supabaseAdminHeaders(),
        signal: AbortSignal.timeout(4500),
      }),
      fetch(`${cfg.url}/rest/v1/user_workspaces?user_id=eq.${uid}&select=state_json`, {
        headers: supabaseAdminHeaders(),
        signal: AbortSignal.timeout(4500),
      }),
    ]);

    const profRows = profRes.ok ? await profRes.json() : [];
    const wsRows = wsRes.ok ? await wsRes.json() : [];
    const profile = Array.isArray(profRows) ? profRows[0] : null;
    const saved = Array.isArray(wsRows) && wsRows[0]?.state_json && typeof wsRows[0].state_json === "object"
      ? wsRows[0].state_json
      : null;

    if (!profile && !saved) return null;
    const merged = saved ? { ...saved } : {};
    if (profile) {
      merged.lang = profile.lang || merged.lang;
      merged.theme = profile.theme || merged.theme;
      merged.persona = profile.persona || merged.persona;
      merged.billing = {
        ...(merged.billing || {}),
        plan: profile.plan || merged.billing?.plan || "free",
        credits: typeof profile.credits === "number" ? profile.credits : (merged.billing?.credits ?? 50),
        totalSpentCredits: typeof profile.total_spent_credits === "number" ? profile.total_spent_credits : (merged.billing?.totalSpentCredits ?? 0),
        dailyCapCredits: typeof profile.daily_cap_credits === "number" ? profile.daily_cap_credits : (merged.billing?.dailyCapCredits ?? 200),
        todaySpentCredits: typeof profile.today_spent_credits === "number" ? profile.today_spent_credits : (merged.billing?.todaySpentCredits ?? 0),
      };
      merged.gateway = {
        ...(merged.gateway || {}),
        byokEnabled: typeof profile.byok_enabled === "boolean" ? profile.byok_enabled : Boolean(merged.gateway?.byokEnabled),
      };
    }
    return merged;
  } catch {
    return null;
  }
}

export async function saveUserStateToSupabase(user, state) {
  if (!hasSupabaseAdmin() || !user?.id || !UUID_RE.test(String(user.id))) return false;
  const cfg = getSupabaseConfig();
  const now = new Date().toISOString();
  try {
    const profilePayload = {
      user_id: user.id,
      email: user.email || "",
      plan: ["free", "starter", "pro"].includes(state.billing?.plan) ? state.billing.plan : "free",
      credits: Math.max(0, Number(state.billing?.credits ?? 50)),
      total_spent_credits: Math.max(0, Number(state.billing?.totalSpentCredits ?? 0)),
      daily_cap_credits: Math.max(10, Number(state.billing?.dailyCapCredits ?? 200)),
      today_spent_credits: Math.max(0, Number(state.billing?.todaySpentCredits ?? 0)),
      byok_enabled: Boolean(state.gateway?.byokEnabled),
      theme: String(state.theme || "obsidian-studio"),
      persona: String(state.persona || "all"),
      lang: String(state.lang || "en"),
      updated_at: now,
    };
    const workspacePayload = {
      user_id: user.id,
      state_json: state,
      encrypted_byok_key: String(state.gateway?.byokApiKey || ""),
      updated_at: now,
    };

    const [pRes, wRes] = await Promise.all([
      fetch(`${cfg.url}/rest/v1/user_profiles?on_conflict=user_id`, {
        method: "POST",
        headers: supabaseAdminHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify(profilePayload),
        signal: AbortSignal.timeout(4500),
      }),
      fetch(`${cfg.url}/rest/v1/user_workspaces?on_conflict=user_id`, {
        method: "POST",
        headers: supabaseAdminHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify(workspacePayload),
        signal: AbortSignal.timeout(4500),
      }),
    ]);
    return pRes.ok && wRes.ok;
  } catch {
    return false;
  }
}

export async function topupCreditsInSupabase({ userId, orderId, credits, amountUsd, plan, label }) {
  if (!hasSupabaseAdmin() || !userId || !orderId || !UUID_RE.test(String(userId))) return null;
  const cfg = getSupabaseConfig();
  try {
    const res = await fetch(`${cfg.url}/rest/v1/rpc/topup_credits_idempotent`, {
      method: "POST",
      headers: supabaseAdminHeaders(),
      body: JSON.stringify({
        p_user_id: userId,
        p_order_id: orderId,
        p_credits: Number(credits || 0),
        p_amount_usd: Number(amountUsd || 0),
        p_plan: plan || "starter",
        p_label: label || "Top-up",
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : rows;
    if (!row || typeof row.applied !== "boolean") return null;
    return { applied: row.applied, newCredits: Number(row.new_credits ?? 0) };
  } catch {
    return null;
  }
}
