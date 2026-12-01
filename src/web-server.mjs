import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { toolRegistry, applyBillingTopup, HTML_PATH } from "./server.mjs";
import { verifyWebhookSignature } from "./billing-gateway.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

// Lightweight .env loader (no external dotenv needed)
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

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(data));
}

await loadEnvFile();
const PORT = Number(process.env.PORT || 3789);
const HOST = process.env.HOST || "127.0.0.1";

const webServer = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

    // Health check (for Railway / Fly.io / Render)
    if (req.method === "GET" && url.pathname === "/healthz") {
      return sendJson(res, 200, {
        ok: true,
        service: "fox-ai-office-web",
        tools: toolRegistry.size,
      });
    }

    // Serve the self-contained single-file Pixel AI Office UI
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      const html = await fs.readFile(HTML_PATH, "utf-8");
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(html);
      return;
    }

    // Serve the Overseas Pixel Landing Page (/landing)
    if (req.method === "GET" && url.pathname === "/landing") {
      const landingHtml = await fs.readFile(path.join(ROOT, "src", "ui", "landing.html"), "utf-8");
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(landingHtml);
      return;
    }

    // Serve Pixel Studio Diorama theme images for the Landing Page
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

    // Unified RPC endpoint matching MCP App callServerTool({ name, arguments })
    if (req.method === "POST" && url.pathname === "/api/tool") {
      const raw = await readBody(req);
      const { name, arguments: args = {} } = JSON.parse(raw || "{}");
      const entry = toolRegistry.get(name);
      if (!entry) {
        return sendJson(res, 404, { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] });
      }
      const result = await entry.cb(args);
      return sendJson(res, 200, result);
    }

    // Overseas Billing Webhook (Polar.sh / Lemon Squeezy)
    if (req.method === "POST" && url.pathname === "/api/webhooks/billing") {
      const raw = await readBody(req);
      const sig = req.headers["x-signature"] || req.headers["webhook-signature"] || "";
      const secret = process.env.BILLING_WEBHOOK_SECRET || "";
      if (!verifyWebhookSignature(raw, sig, secret)) {
        return sendJson(res, 401, { ok: false, error: "Invalid webhook signature" });
      }
      const payload = JSON.parse(raw || "{}");
      // Map Polar.sh / Lemon Squeezy payload -> planId / credits
      const meta = payload?.data?.metadata || payload?.meta?.custom_data || payload?.metadata || {};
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

      const snapshot = await applyBillingTopup({
        planId,
        credits: meta.credits ? Number(meta.credits) : undefined,
        label: `Billing Webhook (${planId.toUpperCase()})`,
      });
      return sendJson(res, 200, { ok: true, planId, credits: snapshot.billing.credits });
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    sendJson(res, 500, {
      isError: true,
      content: [{ type: "text", text: err?.message || "Internal server error" }],
    });
  }
});

webServer.listen(PORT, HOST, () => {
  console.log(`[Fox AI Office Web SaaS] Listening on http://${HOST}:${PORT}`);
  console.log(`  UI:       http://${HOST}:${PORT}/`);
  console.log(`  Health:   http://${HOST}:${PORT}/healthz`);
  console.log(`  Webhook:  POST http://${HOST}:${PORT}/api/webhooks/billing`);
});
