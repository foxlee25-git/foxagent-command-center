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
