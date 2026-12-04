import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  toolRegistry,
  applyBillingTopup,
  runWithUserContext,
  HTML_PATH,
} from "./server.mjs";
import { verifyWebhookSignature } from "./billing-gateway.mjs";
import {
  isPublicWebMode,
  getSupabaseConfig,
  verifySupabaseToken,
  getOAuthAuthorizeUrl,
  assertToolAllowedInMode,
} from "./auth-store.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

async function loadEnvFile() {
  try {
    const raw = await fs.readFile(path.join(ROOT, ".env"), "utf-8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
      if (!(k in process.env)) process.env[k] = v;
    }
  } catch {
    // .env optional
  }
}

function readBody(req) {
  if (req.readableEnded && req.body !== undefined) {
    if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body.toString("utf-8"));
    if (typeof req.body === "string") return Promise.resolve(req.body);
    return Promise.resolve(JSON.stringify(req.body));
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > 2 * 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf-8")));
    req.on("error", reject);
  });
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  }
  return out;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}

function renderLegalPage(title, updated, sections) {
  const contact = process.env.SUPPORT_EMAIL || "support@foxlee.me";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — Fox AI Office</title>
  <style>
    body { margin:0; background:#121316; color:#f4f1ec; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif; line-height:1.7; }
    .wrap { max-width:780px; margin:0 auto; padding:36px 20px 64px; }
    a { color:#dfa96a; text-decoration:none; }
    h1 { font-size:28px; margin:14px 0 4px; }
    h2 { font-size:17px; margin:24px 0 8px; color:#dfa96a; }
    p, li { color:#b2b5c0; font-size:14.5px; }
    .meta { font-size:12.5px; color:#777b88; margin-bottom:24px; }
    .box { background:#1a1c22; border:1px solid #2a2c35; border-radius:10px; padding:22px 24px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div><a href="/landing">← Back to Fox AI Office</a></div>
    <h1>${title}</h1>
    <div class="meta">Last updated: ${updated} · Contact: <a href="mailto:${contact}">${contact}</a></div>
    <div class="box">
      ${sections.map((s) => `<h2>${s.h}</h2><p>${s.p}</p>`).join("")}
    </div>
  </div>
</body>
</html>`;
}

const ALLOWED_FUNNEL_EVENTS = new Set([
  "landing_view",
  "signup_complete",
  "first_skill_run",
  "pro_theme_preview",
  "checkout_click",
  "payment_succeeded",
]);
const funnelCounts = Object.fromEntries([...ALLOWED_FUNNEL_EVENTS].map((e) => [e, 0]));

function recordFunnelEvent(event, props = {}) {
  if (!ALLOWED_FUNNEL_EVENTS.has(event)) return false;
  funnelCounts[event] = (funnelCounts[event] || 0) + 1;
  const phKey = (process.env.POSTHOG_KEY || "").trim();
  if (phKey) {
    const phHost = (process.env.POSTHOG_HOST || "https://us.i.posthog.com").replace(/\/+$/, "");
    fetch(`${phHost}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: phKey,
        event,
        distinct_id: String(props.distinctId || "anonymous"),
        properties: { ...props, source: "foxlee.me" },
      }),
      signal: AbortSignal.timeout(2500),
    }).catch(() => {});
  }
  return true;
}

function injectAnalyticsSnippet(html) {
  const tags = [];
  const plausible = (process.env.PLAUSIBLE_DOMAIN || "").trim();
  if (plausible) {
    const safeDomain = plausible.replace(/[^a-zA-Z0-9.-]/g, "");
    tags.push(`<script defer data-domain="${safeDomain}" src="https://plausible.io/js/script.js"></script>`);
  }
  if (!tags.length) return html;
  return html.replace("</head>", `  ${tags.join("\n  ")}\n</head>`);
}

let envLoaded = false;
async function ensureEnvLoaded() {
  if (envLoaded) return;
  envLoaded = true;
  if (process.env.VERCEL === "1") return;
  await loadEnvFile();
}

const PORT = Number(process.env.PORT || 3789);
const HOST = process.env.HOST || (isPublicWebMode() ? "0.0.0.0" : "127.0.0.1");

export async function handleWebRequest(req, res) {
  try {
    await ensureEnvLoaded();
    const proto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
    const url = new URL(req.url || "/", `${proto}://${req.headers.host || "localhost"}`);

    // Health check (for Vercel / Railway / Render)
    if (req.method === "GET" && url.pathname === "/healthz") {
      return sendJson(res, 200, {
        ok: true,
        service: "fox-ai-office-web",
        publicMode: isPublicWebMode(),
        authEnabled: getSupabaseConfig().enabled,
        tools: toolRegistry.size,
        funnel: funnelCounts,
      });
    }

    // Privacy-first 6-event launch funnel telemetry
    if (req.method === "POST" && url.pathname === "/api/analytics") {
      const raw = await readBody(req);
      let body = {};
      try { body = JSON.parse(raw || "{}"); } catch {}
      const accepted = recordFunnelEvent(String(body.event || ""), body.props || {});
      return sendJson(res, accepted ? 200 : 400, { ok: accepted });
    }

    // Legal Compliance Pages (Required by Polar.sh / Lemon Squeezy / Stripe)
    if (req.method === "GET" && url.pathname === "/terms") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        renderLegalPage("Terms of Service", "2026-12-01", [
          { h: "1. Service Scope", p: "Fox AI Office provides a pixel-art multi-agent workspace, Skill UI wrapper, and optional hosted AI inference credits routed through third-party LLM providers." },
          { h: "2. Credits & Fair Use", p: "Credits are consumed per AI execution (Lite: 1 Cr, Flash: 2 Cr, Pro: 5 Cr). Failed upstream LLM requests do not deduct credits. One-time credit packs never expire while your account remains active." },
          { h: "3. BYOK & External Gateways", p: "When using Bring-Your-Own-Key (BYOK) or connecting external gateways (OpenClaw, EasyClaw, Hermes), you are responsible for complying with the respective provider's terms." },
          { h: "4. Acceptable Use", p: "Automated abuse, scraping protected platforms in violation of law, or attempting to circumvent credit limits may result in account suspension." },
        ])
      );
      return;
    }

    if (req.method === "GET" && url.pathname === "/privacy") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        renderLegalPage("Privacy Policy", "2026-12-01", [
          { h: "1. Data We Collect", p: "We collect only your authentication profile (email & OAuth ID when signed in), workspace preferences, saved skill wrappers, and credit ledger entries needed to operate your workspace." },
          { h: "2. API Key Security", p: "Any BYOK API key you provide is encrypted at rest using AES-256-GCM and is never returned in plaintext to the browser or shared with other users." },
          { h: "3. Upstream Model Processing", p: "Prompts sent through Fox Cloud Relay are forwarded to the configured LLM provider (such as OpenRouter, Anthropic, OpenAI, DeepSeek, or Google) solely to fulfill your request." },
          { h: "4. Deletion", p: "You may request full deletion of your account and stored workspace state at any time by emailing our support address above." },
        ])
      );
      return;
    }

    if (req.method === "GET" && url.pathname === "/refund") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(
        renderLegalPage("Refund Policy", "2026-12-01", [
          { h: "1. 7-Day Satisfaction Guarantee", p: "If you purchased a Starter Pack, Pro Studio subscription, or Power Top-Up and have used fewer than 10% of the granted Credits within 7 days of purchase, email us with your order ID for a full refund." },
          { h: "2. Subscriptions", p: "Pro Studio monthly subscriptions can be cancelled anytime via your Polar.sh / Lemon Squeezy customer portal. Unused credits remain available until the end of your billing period." },
          { h: "3. Processing Time", p: "Approved refunds are issued back to your original payment method within 5–10 business days via our Merchant of Record." },
        ])
      );
      return;
    }

    // Supabase OAuth Routes (Google / GitHub)
    if (req.method === "GET" && url.pathname === "/auth/login") {
      const provider = url.searchParams.get("provider") || "google";
      const publicOrigin = process.env.APP_PUBLIC_URL || `${url.protocol}//${req.headers.host}`;
      const authUrl = getOAuthAuthorizeUrl(provider, `${publicOrigin.replace(/\/+$/, "")}/auth/callback`);
      if (!authUrl) {
        res.writeHead(302, { Location: "/app" });
        res.end();
        return;
      }
      res.writeHead(302, { Location: authUrl });
      res.end();
      return;
    }

    if (req.method === "GET" && url.pathname === "/auth/callback") {
      recordFunnelEvent("signup_complete");
      // Supabase returns #access_token=... in fragment; store cookie and redirect cleanly to /app
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`<!doctype html><html><body style="background:#121316;color:#f4f1ec;font-family:sans-serif;padding:40px;text-align:center">
        <p>Signing you into Fox AI Office…</p>
        <script>
          const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
          const token = hash.get('access_token');
          if (token) {
            document.cookie = 'fox_sb_token=' + encodeURIComponent(token) + '; Path=/; Max-Age=604800; SameSite=Lax';
          }
          location.replace('/app');
        </script>
      </body></html>`);
      return;
    }

    if (req.method === "GET" && url.pathname === "/auth/logout") {
      res.writeHead(302, {
        "Set-Cookie": "fox_sb_token=; Path=/; Max-Age=0; SameSite=Lax",
        Location: "/landing",
      });
      res.end();
      return;
    }

    // robots.txt & favicon
    if (req.method === "GET" && url.pathname === "/robots.txt") {
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /auth/\n");
      return;
    }
    if (req.method === "GET" && url.pathname === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }
    if (req.method === "GET" && url.pathname === "/favicon.svg") {
      const svg = await fs.readFile(path.join(ROOT, "public", "favicon.svg"), "utf-8");
      res.writeHead(200, { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=86400" });
      res.end(svg);
      return;
    }

    // Main Pixel AI Office UI (supports ROOT_PAGE=landing so "/" can show marketing landing & "/app" shows studio)
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html" || url.pathname === "/app")) {
      const rootPage = process.env.ROOT_PAGE || (process.env.VERCEL === "1" ? "landing" : "app");
      const serveLanding = (url.pathname === "/" || url.pathname === "/index.html") && rootPage === "landing";
      if (serveLanding) {
        const landingHtml = injectAnalyticsSnippet(
          await fs.readFile(path.join(ROOT, "src", "ui", "landing.html"), "utf-8")
        );
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
        });
        res.end(landingHtml);
        return;
      }
      const html = injectAnalyticsSnippet(await fs.readFile(HTML_PATH, "utf-8"));
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(html);
      return;
    }

    // Overseas Pixel Landing Page
    if (req.method === "GET" && url.pathname === "/landing") {
      const landingHtml = injectAnalyticsSnippet(
        await fs.readFile(path.join(ROOT, "src", "ui", "landing.html"), "utf-8")
      );
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(landingHtml);
      return;
    }

    // Static pixel studio diorama images for /landing
    if (req.method === "GET" && url.pathname.startsWith("/assets/themes/")) {
      const fileName = path.basename(url.pathname).replace(/[^a-z0-9.-]/gi, "");
      const imgPath = path.join(ROOT, "assets", "themes", fileName);
      const buf = await fs.readFile(imgPath);
      res.writeHead(200, {
        "Content-Type": fileName.endsWith(".png") ? "image/png" : "image/jpeg",
        "Cache-Control": "public, max-age=86400",
      });
      res.end(buf);
      return;
    }

    // Unified RPC endpoint (with public-mode guard + per-user tenant isolation)
    if (req.method === "POST" && url.pathname === "/api/tool") {
      const raw = await readBody(req);
      const { name, arguments: args = {} } = JSON.parse(raw || "{}");
      const entry = toolRegistry.get(name);
      if (!entry) {
        return sendJson(res, 404, { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] });
      }

      // Enforce public Web SaaS security boundary
      try {
        assertToolAllowedInMode(name, args);
      } catch (guardErr) {
        return sendJson(res, 403, { isError: true, content: [{ type: "text", text: guardErr.message }] });
      }

      // Verify Supabase JWT if auth is enabled
      let user = null;
      const supa = getSupabaseConfig();
      if (supa.enabled) {
        const cookies = parseCookies(req);
        const bearer = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
        const token = bearer || cookies.fox_sb_token || "";
        user = await verifySupabaseToken(token);
        if (!user && name !== "app_refresh_state" && name !== "open_command_center" && name !== "app_set_lang") {
          return sendJson(res, 401, {
            isError: true,
            content: [{ type: "text", text: "Please sign in with Google or GitHub to run agents and save your workspace." }],
          });
        }
      }

      const guestKey = String(req.headers["x-fox-byok-key"] || "").trim();
      const guestByok = guestKey
        ? {
            apiKey: guestKey,
            provider: String(req.headers["x-fox-byok-provider"] || "openrouter").trim(),
            baseUrl: String(req.headers["x-fox-byok-base"] || "").trim(),
            fastModel: String(req.headers["x-fox-byok-fast"] || "").trim(),
            proModel: String(req.headers["x-fox-byok-pro"] || "").trim(),
            byokEnabled: req.headers["x-fox-byok-enabled"] !== "0",
          }
        : null;
      const reqCtx = user || guestByok ? { ...(user || {}), guestByok } : null;

      const result = await runWithUserContext(reqCtx, () => entry.cb(args));
      return sendJson(res, 200, result);
    }

    // Overseas Billing Webhook (Polar.sh / Lemon Squeezy) with strict order_id idempotency
    if (req.method === "POST" && url.pathname === "/api/webhooks/billing") {
      const raw = await readBody(req);
      const sig = req.headers["x-signature"] || req.headers["webhook-signature"] || "";
      const secret = process.env.BILLING_WEBHOOK_SECRET || "";
      if (!verifyWebhookSignature(raw, sig, secret)) {
        return sendJson(res, 401, { ok: false, error: "Invalid webhook signature" });
      }
      const payload = JSON.parse(raw || "{}");
      const meta = payload?.data?.metadata || payload?.meta?.custom_data || payload?.metadata || {};
      const orderId = String(
        payload?.data?.id ||
          payload?.data?.order_id ||
          payload?.id ||
          meta.orderId ||
          ""
      ).trim();
      const targetUserId = meta.userId || meta.user_id || null;
      const productName = String(
        payload?.data?.product?.name ||
          payload?.data?.attributes?.first_order_item?.product_name ||
          meta.planId ||
          ""
      ).toLowerCase();

      let planId = meta.planId || "starter";
      if (!meta.planId) {
        if (productName.includes("power") || productName.includes("5000")) planId = "power";
        else if (productName.includes("pro") || productName.includes("1500")) planId = "pro";
        else planId = "starter";
      }

      const targetUser = targetUserId ? { id: String(targetUserId) } : null;
      const snapshot = await runWithUserContext(targetUser, () =>
        applyBillingTopup({
          planId,
          orderId: orderId || undefined,
          credits: meta.credits ? Number(meta.credits) : undefined,
          label: `Billing Webhook (${planId.toUpperCase()})`,
        })
      );
      if (!snapshot.topupDuplicate) {
        recordFunnelEvent("payment_succeeded", { planId, distinctId: targetUserId || "anonymous" });
      }
      return sendJson(res, 200, {
        ok: true,
        duplicate: Boolean(snapshot.topupDuplicate),
        orderId: orderId || null,
        planId,
        credits: snapshot.billing.credits,
      });
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    sendJson(res, 500, {
      isError: true,
      content: [{ type: "text", text: err?.message || "Internal server error" }],
    });
  }
}

const isDirectEntry =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry) {
  ensureEnvLoaded().then(() => {
    const webServer = http.createServer(handleWebRequest);
    webServer.listen(PORT, HOST, () => {
      console.log(`[Fox AI Office Web SaaS] Listening on http://${HOST}:${PORT} (publicMode=${isPublicWebMode()})`);
      console.log(`  UI:       http://${HOST}:${PORT}/`);
      console.log(`  Landing:  http://${HOST}:${PORT}/landing`);
      console.log(`  Legal:    /terms · /privacy · /refund`);
      console.log(`  Health:   http://${HOST}:${PORT}/healthz`);
      console.log(`  Webhook:  POST http://${HOST}:${PORT}/api/webhooks/billing`);
    });
  });
}
