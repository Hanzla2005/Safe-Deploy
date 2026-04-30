const http = require("http");

// When running via Minikube, app is at localhost:30080 (NodePort)
// Individual apps for testing: 3001 (blue), 3002 (green)
const PORTS = { blue: 3001, green: 3002, service: 30080 };

function check(target) {
  return new Promise((resolve) => {
    const port = PORTS[target] || PORTS.service;
    const req = http.request(
      { hostname: "localhost", port, path: "/health", method: "GET", timeout: 3000 },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          try { resolve({ ok: res.statusCode === 200, data: JSON.parse(data) }); }
          catch (_) { resolve({ ok: res.statusCode === 200, data: {} }); }
        });
      }
    );
    req.on("error", () => resolve({ ok: false, data: {} }));
    req.on("timeout", () => { req.destroy(); resolve({ ok: false, data: {} }); });
    req.end();
  });
}

async function waitHealthy(target, retries = 12, delay = 3000) {
  for (let i = 0; i < retries; i++) {
    const r = await check(target);
    if (r.ok) return r;
    await new Promise((res) => setTimeout(res, delay));
  }
  return { ok: false, data: {} };
}

module.exports = { check, waitHealthy, PORTS };
