import { handleWebRequest } from "../src/web-server.mjs";

export default async function handler(req, res) {
  try {
    return await handleWebRequest(req, res);
  } catch (err) {
    console.error("[fox-ai-office-vercel] Unhandled error:", err);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    }
    res.end(JSON.stringify({ ok: false, error: err?.message || "Internal error" }));
  }
}
