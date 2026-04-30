const { execSync } = require("child_process");
const path = require("path");

const ROOT = path.join(__dirname, "../../");

function run(cmd, silent = false) {
  return execSync(cmd, { cwd: ROOT, stdio: silent ? "pipe" : "inherit" });
}

function buildImage(color) {
  const tag = `myapp-${color}:latest`;
  run(`docker build -t ${tag} ./apps/${color}`);
}

// Load image into Minikube so K8s can use it (imagePullPolicy: Never)
function loadIntoMinikube(color) {
  const tag = `myapp-${color}:latest`;
  run(`minikube image load ${tag}`);
}

function buildAll() {
  buildImage("blue");
  buildImage("green");
}

function loadAllIntoMinikube() {
  loadIntoMinikube("blue");
  loadIntoMinikube("green");
}

module.exports = { buildImage, loadIntoMinikube, buildAll, loadAllIntoMinikube };
