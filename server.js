// server.js - Deploy detta på Railway (US region)
const http = require("http");
const https = require("https");

const PORT = process.env.PORT || 3000;
const TARGET = "https://clob.polymarket.com";

// Headers to strip (avslöjar ursprung)
const STRIP = new Set([
  "cf-connecting-ip", "x-forwarded-for", "x-real-ip",
  "cf-ipcountry", "cf-ray", "cf-visitor", "x-vercel-ip-country",
  "x-vercel-forwarded-for", "fly-client-ip"
]);

const server = http.createServer((req, res) => {
  // CORS
  res.setHeader("access-control-allow-origin", "*");
  res.setHeader("access-control-allow-headers", "*");
  res.setHeader("access-control-allow-methods", "*");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }

  // Debug endpoint
  if (req.url === "/debug") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ status: "ok", region: process.env.RAILWAY_REGION || "unknown" }));
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const target = TARGET + url.pathname + url.search;

  // Clean headers
  const headers = { ...req.headers };
  delete headers.host;
  for (const h of STRIP) delete headers[h];

  const proxyReq = https.request(target, {
    method: req.method,
    headers,
  }, (proxyRes) => {
    res.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(res);
  });

  proxyReq.on("error", (e) => {
    res.writeHead(502, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: e.message }));
  });

  req.pipe(proxyReq);
});

server.listen(PORT, () => console.log(`Proxy on :${PORT}`));
