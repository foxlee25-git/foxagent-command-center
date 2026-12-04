let cachedHandleWebRequest = null;

export default async function handler(req, res) {
  try {
    if (!cachedHandleWebRequest) {
      const mod = await import("../src/web-server.mjs");
      cachedHandleWebRequest = mod.handleWebRequest;
    }
    return await cachedHandleWebRequest(req, res);
  } catch (err) {
    console.error("[fox-ai-office-vercel] Boot/Handler error:", err);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    }
    res.end(
      JSON.stringify({
        ok: false,
        error: err?.message || String(err),
        code: err?.code || null,
        stack: String(err?.stack || "").split("\n").slice(0, 6),
      })
    );
  }
}
