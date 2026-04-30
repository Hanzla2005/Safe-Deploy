const http = require("http");

const VERSION = "v2.0.0";
const COLOR = "green";
const PORT = process.env.PORT || 3002;

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "healthy", version: VERSION, color: COLOR, port: PORT, timestamp: new Date().toISOString() }));
    return;
  }
  if (req.url === "/info") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ version: VERSION, color: COLOR, features: ["Basic UI", "Core API", "Auth Module", "🆕 Dark Mode", "🆕 Performance Boost", "🆕 New Dashboard"] }));
    return;
  }
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>MyApp — Green (${VERSION})</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;
      background:linear-gradient(135deg,#0a1f0a,#1a4d1a,#0a1f0a);font-family:'Courier New',monospace;color:#fff}
    .env{background:#52b788;color:#000;font-weight:700;padding:6px 20px;border-radius:999px;
      font-size:12px;letter-spacing:3px;text-transform:uppercase;margin-bottom:20px}
    h1{font-size:3rem;margin-bottom:8px}
    .ver{color:#95d5b2;margin-bottom:30px;font-size:1.1rem}
    .pill{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.06);
      border:1px solid rgba(82,183,136,.3);border-radius:10px;padding:14px 24px}
    .dot{width:9px;height:9px;border-radius:50%;background:#52b788;animation:p 1.5s infinite}
    @keyframes p{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(1.4)}}
    .new{margin-top:20px;border:1px solid #52b788;border-radius:10px;padding:12px 22px;
      font-size:.85rem;color:#95d5b2;background:rgba(82,183,136,.08)}
    footer{position:fixed;bottom:16px;font-size:11px;color:#444}
  </style>
</head>
<body>
  <div class="env">🟢 Green Environment</div>
  <h1>Hello from Green!</h1>
  <p class="ver">Version: ${VERSION} &nbsp;|&nbsp; Port: ${PORT}</p>
  <div class="pill"><div class="dot"></div><span>Green is LIVE — serving real traffic</span></div>
  <div class="new">✨ New in v2.0.0 — Dark Mode · Performance Boost · New Dashboard</div>
  <footer>safe-deploy · Docker + Kubernetes Blue-Green Demo</footer>
</body></html>`;
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(html);
});

server.listen(PORT, () => console.log(`🟢 Green App (${VERSION}) → http://localhost:${PORT}`));
