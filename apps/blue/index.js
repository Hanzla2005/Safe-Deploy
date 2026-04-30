const http = require("http");

const VERSION = "v1.0.0";
const COLOR = "blue";
const PORT = process.env.PORT || 3001;

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "healthy", version: VERSION, color: COLOR, port: PORT, timestamp: new Date().toISOString() }));
    return;
  }
  if (req.url === "/info") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ version: VERSION, color: COLOR, features: ["Basic UI", "Core API", "Auth Module"] }));
    return;
  }
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>MyApp — Blue (${VERSION})</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;
      background:linear-gradient(135deg,#0f0c29,#1a1a4e,#0f0c29);font-family:'Courier New',monospace;color:#fff}
    .env{background:#00b4d8;color:#000;font-weight:700;padding:6px 20px;border-radius:999px;
      font-size:12px;letter-spacing:3px;text-transform:uppercase;margin-bottom:20px}
    h1{font-size:3rem;margin-bottom:8px}
    .ver{color:#90e0ef;margin-bottom:30px;font-size:1.1rem}
    .pill{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.06);
      border:1px solid rgba(0,180,216,.3);border-radius:10px;padding:14px 24px}
    .dot{width:9px;height:9px;border-radius:50%;background:#00b4d8;animation:p 1.5s infinite}
    @keyframes p{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.4;transform:scale(1.4)}}
    footer{position:fixed;bottom:16px;font-size:11px;color:#444}
  </style>
</head>
<body>
  <div class="env">🔵 Blue Environment</div>
  <h1>Hello from Blue!</h1>
  <p class="ver">Version: ${VERSION} &nbsp;|&nbsp; Port: ${PORT}</p>
  <div class="pill"><div class="dot"></div><span>Blue is LIVE — serving real traffic</span></div>
  <footer>safe-deploy · Docker + Kubernetes Blue-Green Demo</footer>
</body></html>`;
  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(html);
});

server.listen(PORT, () => console.log(`🔵 Blue App (${VERSION}) → http://localhost:${PORT}`));
