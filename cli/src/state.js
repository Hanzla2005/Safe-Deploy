const fs = require("fs");
const path = require("path");

const STATE_FILE = path.join(__dirname, "../../.deploy-state.json");

function load() {
  try {
    if (fs.existsSync(STATE_FILE)) return JSON.parse(fs.readFileSync(STATE_FILE, "utf-8"));
  } catch (_) {}
  return { active: "blue", previous: null, deployedAt: null, history: [] };
}

function save(s) { fs.writeFileSync(STATE_FILE, JSON.stringify(s, null, 2)); }

function getActive() { return load().active; }
function getInactive() { return getActive() === "blue" ? "green" : "blue"; }

function switchActive(to) {
  const s = load();
  const from = s.active;
  s.history.unshift({ from, to, at: new Date().toISOString() });
  s.history = s.history.slice(0, 10);
  s.previous = from;
  s.active = to;
  s.deployedAt = new Date().toISOString();
  save(s);
  return { from, to };
}

module.exports = { getActive, getInactive, switchActive, getState: load };
