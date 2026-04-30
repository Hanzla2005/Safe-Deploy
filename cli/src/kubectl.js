const { execSync } = require("child_process");

const NS = "safe-deploy";

function run(cmd, silent = true) {
  try {
    const result = execSync(cmd, { stdio: silent ? "pipe" : "inherit" });
    return result ? result.toString().trim() : "";
  } catch (e) {
    if (!silent) throw e;
    return null;
  }
}

// ── Namespace ────────────────────────────────────────────────
function createNamespace() {
  run(`kubectl apply -f k8s/namespace.yaml`, false);
}

// ── Deployments ─────────────────────────────────────────────
function applyDeployment(color) {
  run(`kubectl apply -f k8s/${color}-deployment.yaml`, false);
}

function applyAllDeployments() {
  // Apply in sequence to avoid timing issues
  // 1. First create the namespace
  createNamespace();
  // 2. Wait a moment for namespace to be ready
  const { execSync } = require("child_process");
  try {
    execSync("sleep 1");
  } catch (e) {
    // sleep might fail, but that's ok
  }
  // 3. Then apply deployments and service
  applyDeployment("blue");
  applyDeployment("green");
  applyService();
}

// ── Service (The Traffic Switch) ─────────────────────────────
function applyService() {
  run(`kubectl apply -f k8s/service.yaml`, false);
}

// ── THE CORE SWITCH — patches the Service selector ──────────
// This is the entire Blue-Green switch mechanism in Kubernetes.
// Changing env: blue → env: green instantly reroutes all traffic.
function switchServiceTo(color) {
  const targetPort = color === "blue" ? 3001 : 3002;
  const patch = JSON.stringify({
    spec: {
      selector: { app: "myapp", env: color },
      ports: [{ name: "http", protocol: "TCP", port: 80, targetPort, nodePort: 30080 }]
    }
  });
  run(`kubectl patch service myapp-service -n ${NS} -p '${patch}'`, false);

  // Automatically refresh port-forwarding for macOS users (Docker driver limitation)
  try {
    run(`pkill -f "kubectl port-forward service/myapp-service"`, true);
  } catch (e) {}
  
  try {
    const { exec } = require("child_process");
    exec(`kubectl port-forward service/myapp-service -n ${NS} 30080:80 > /dev/null 2>&1 &`);
  } catch (e) {}
}

// ── Pod Status ───────────────────────────────────────────────
function getPods(color) {
  const out = run(`kubectl get pods -n ${NS} -l env=${color} --no-headers 2>/dev/null`);
  if (!out) return [];
  return out.split("\n").filter(Boolean).map(line => {
    const parts = line.trim().split(/\s+/);
    return { name: parts[0], ready: parts[1], status: parts[2], restarts: parts[3], age: parts[4] };
  });
}

function getAllPods() {
  const out = run(`kubectl get pods -n ${NS} --no-headers 2>/dev/null`);
  if (!out) return [];
  return out.split("\n").filter(Boolean).map(line => {
    const parts = line.trim().split(/\s+/);
    return { name: parts[0], ready: parts[1], status: parts[2], restarts: parts[3], age: parts[4] };
  });
}

// ── Service Info ─────────────────────────────────────────────
function getServiceSelector() {
  const out = run(`kubectl get service myapp-service -n ${NS} -o jsonpath='{.spec.selector.env}' 2>/dev/null`);
  return out || "unknown";
}

// ── Deployment Rollout ───────────────────────────────────────
function waitForRollout(color) {
  run(`kubectl rollout status deployment/myapp-${color} -n ${NS} --timeout=60s`, false);
}

// ── Logs ────────────────────────────────────────────────────
function getPodLogs(color, lines = 30) {
  const pods = getPods(color);
  if (!pods.length) return "No pods found.";
  const podName = pods[0].name;
  return run(`kubectl logs ${podName} -n ${NS} --tail=${lines} 2>/dev/null`) || "No logs.";
}

// ── Delete/Cleanup ───────────────────────────────────────────
function deleteAll() {
  run(`kubectl delete namespace ${NS} --ignore-not-found=true`, false);
}

module.exports = {
  createNamespace, applyDeployment, applyAllDeployments, applyService,
  switchServiceTo, getPods, getAllPods, getServiceSelector,
  waitForRollout, getPodLogs, deleteAll,
};
