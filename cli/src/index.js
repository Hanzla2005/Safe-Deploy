#!/usr/bin/env node
"use strict";

const { Command } = require("commander");
const chalk = require("chalk");
const ora = require("ora");
const boxen = require("boxen");
const figlet = require("figlet");
const Table = require("cli-table3");

const state = require("./state");
const kubectl = require("./kubectl");
const docker = require("./docker");
const health = require("./health");

const program = new Command();

// ── Banner ───────────────────────────────────────────────────
function banner() {
  const art = figlet.textSync("SafeDeploy", { font: "Small" });
  console.log(boxen(
    chalk.cyan(art) + "\n" +
    chalk.gray("  Docker + Kubernetes  Blue-Green Deployment CLI"),
    { padding: 1, borderColor: "cyan", borderStyle: "round", margin: { top: 1 } }
  ));
}

// ── Color helpers ────────────────────────────────────────────
const tag = (c) => c === "blue"
  ? chalk.bgBlue.white.bold(" BLUE ")
  : chalk.bgGreen.black.bold(" GREEN ");

const icon = (ok) => ok ? chalk.green("● HEALTHY") : chalk.red("● DOWN");

const podStatusColor = (status) => {
  if (status === "Running") return chalk.green(status);
  if (status === "Pending") return chalk.yellow(status);
  return chalk.red(status);
};

// ── Commands ─────────────────────────────────────────────────
program.name("safe-deploy").description("Blue-Green Deployment CLI — Docker + Kubernetes").version("2.0.0");

// ── init ────────────────────────────────────────────────────
program
  .command("init")
  .description("Build Docker images → Load into Minikube → Deploy all K8s resources")
  .action(async () => {
    banner();
    console.log(chalk.cyan.bold("\n  Initializing safe-deploy...\n"));

    // Step 1 — Docker build
    let s = ora({ text: "Step 1/4 — Building Docker images with Docker...", color: "cyan" }).start();
    try {
      docker.buildAll();
      s.succeed(chalk.green("Docker images built: myapp-blue:latest  myapp-green:latest"));
    } catch (e) {
      s.fail(chalk.red("Docker build failed: " + e.message)); process.exit(1);
    }

    // Step 2 — Load into Minikube
    s = ora({ text: "Step 2/4 — Loading images into Minikube cluster...", color: "cyan" }).start();
    try {
      docker.loadAllIntoMinikube();
      s.succeed(chalk.green("Images loaded into Minikube successfully"));
    } catch (e) {
      s.fail(chalk.red("Minikube image load failed: " + e.message)); process.exit(1);
    }

    // Step 3 — Apply K8s manifests
    s = ora({ text: "Step 3/4 — Applying Kubernetes manifests (namespace, deployments, service)...", color: "cyan" }).start();
    try {
      kubectl.applyAllDeployments();
      s.succeed(chalk.green("Kubernetes resources created in namespace: safe-deploy"));
    } catch (e) {
      s.fail(chalk.red("kubectl apply failed: " + e.message)); process.exit(1);
    }

    // Step 4 — Wait for rollout
    s = ora({ text: "Step 4/4 — Waiting for Blue pods to be ready...", color: "blue" }).start();
    try {
      kubectl.waitForRollout("blue");
      kubectl.waitForRollout("green");
      s.succeed(chalk.green("Both Blue and Green deployments are running!"));
    } catch (e) {
      s.warn(chalk.yellow("Rollout check timed out — pods may still be starting."));
    }

    console.log(boxen(
      chalk.green.bold("  ✔ Everything is up!\n\n") +
      chalk.white("  🔵 Blue (v1.0.0)  ") + chalk.gray("→ Active, receiving traffic\n") +
      chalk.white("  🟢 Green (v2.0.0) ") + chalk.gray("→ Running, standby for testing\n\n") +
      chalk.white("  🌐 App URL: ") + chalk.cyan("http://localhost:30080") + chalk.gray("  (via Minikube NodePort)\n\n") +
      chalk.gray("  Next: safe-deploy status\n") +
      chalk.gray("        safe-deploy deploy green"),
      { padding: 1, borderColor: "green", borderStyle: "round", margin: { top: 1 } }
    ));
  });

// ── status ──────────────────────────────────────────────────
program
  .command("status")
  .description("Show full status — pods, service selector, active environment")
  .action(async () => {
    console.log(chalk.cyan.bold("\n  ╔═══════════════════════════════════╗"));
    console.log(chalk.cyan.bold("  ║   safe-deploy — Live Status       ║"));
    console.log(chalk.cyan.bold("  ╚═══════════════════════════════════╝\n"));

    const s = state.getState();
    const activeSelector = kubectl.getServiceSelector();

    // Environment table
    const envTable = new Table({
      head: [chalk.bold("Environment"), chalk.bold("Role"), chalk.bold("Pods"), chalk.bold("K8s Selector"), chalk.bold("Traffic")],
      style: { head: [], border: ["gray"] },
    });

    const bluePods = kubectl.getPods("blue");
    const greenPods = kubectl.getPods("green");
    const blueReady = bluePods.filter(p => p.status === "Running").length;
    const greenReady = greenPods.filter(p => p.status === "Running").length;

    envTable.push(
      [
        tag("blue") + " Blue",
        chalk.gray("v1.0.0 — Stable"),
        chalk.green(`${blueReady}/${bluePods.length} Running`),
        activeSelector === "blue" ? chalk.green("env=blue ✔") : chalk.gray("env=blue"),
        activeSelector === "blue" ? chalk.green.bold("◀ LIVE TRAFFIC") : chalk.gray("Standby"),
      ],
      [
        tag("green") + " Green",
        chalk.gray("v2.0.0 — New"),
        chalk.green(`${greenReady}/${greenPods.length} Running`),
        activeSelector === "green" ? chalk.green("env=green ✔") : chalk.gray("env=green"),
        activeSelector === "green" ? chalk.green.bold("◀ LIVE TRAFFIC") : chalk.gray("Standby / Testing"),
      ]
    );

    console.log(envTable.toString());

    // K8s Service info
    console.log(chalk.cyan.bold("\n  Kubernetes Service\n"));
    console.log(chalk.gray("  Service Name:  ") + chalk.white("myapp-service"));
    console.log(chalk.gray("  Namespace:     ") + chalk.white("safe-deploy"));
    console.log(chalk.gray("  Type:          ") + chalk.white("NodePort"));
    console.log(chalk.gray("  NodePort:      ") + chalk.cyan("30080"));
    console.log(chalk.gray("  Selector:      ") + chalk.yellow(`env=${activeSelector}`) + chalk.gray("  ← This controls traffic routing"));
    console.log(chalk.gray("  App URL:       ") + chalk.cyan("http://localhost:30080\n"));

    console.log(chalk.gray("  Last deployed: ") + chalk.white(s.deployedAt ? new Date(s.deployedAt).toLocaleString() : "—"));
    console.log(chalk.gray("  Previous env:  ") + chalk.white(s.previous || "—") + "\n");
  });

// ── pods ────────────────────────────────────────────────────
program
  .command("pods")
  .description("List all running pods in the safe-deploy namespace")
  .action(() => {
    console.log(chalk.cyan.bold("\n  Kubernetes Pods — namespace: safe-deploy\n"));

    const table = new Table({
      head: [chalk.bold("Pod Name"), chalk.bold("Ready"), chalk.bold("Status"), chalk.bold("Restarts"), chalk.bold("Age")],
      style: { head: [], border: ["gray"] },
    });

    const pods = kubectl.getAllPods();
    if (!pods.length) {
      console.log(chalk.yellow("  No pods found. Run: safe-deploy init\n"));
      return;
    }

    pods.forEach(p => {
      const isBlue = p.name.includes("blue");
      table.push([
        (isBlue ? chalk.blue("●") : chalk.green("●")) + " " + p.name,
        p.ready,
        podStatusColor(p.status),
        p.restarts,
        chalk.gray(p.age),
      ]);
    });

    console.log(table.toString() + "\n");
  });

// ── deploy ──────────────────────────────────────────────────
program
  .command("deploy <color>")
  .description("Switch live traffic to blue or green via Kubernetes Service selector")
  .action(async (color) => {
    color = color.toLowerCase();
    if (!["blue", "green"].includes(color)) {
      console.error(chalk.red('\n  ✖ Use "blue" or "green"\n')); process.exit(1);
    }

    const current = state.getActive();
    if (color === current) {
      console.log(chalk.yellow(`\n  ⚠  ${color} is already active.\n`)); return;
    }

    console.log(chalk.cyan.bold(`\n  Deploying to ${tag(color)}...\n`));
    console.log(chalk.gray("  How it works: kubectl patches the Kubernetes Service selector\n"));

    const s = ora({ text: `Verifying ${color} pods are healthy...`, color: color === "blue" ? "blue" : "green" }).start();

    // Check pods are running
    const pods = kubectl.getPods(color);
    const runningPods = pods.filter(p => p.status === "Running");

    if (!runningPods.length) {
      s.fail(chalk.red(`No running ${color} pods found. Run: safe-deploy init`));
      process.exit(1);
    }

    s.text = `Patching Kubernetes Service selector → env=${color}...`;

    // THE ACTUAL SWITCH — one kubectl patch command
    kubectl.switchServiceTo(color);
    state.switchActive(color);

    s.succeed(chalk.green(`Service selector updated → env=${color}`));

    console.log(boxen(
      chalk.green.bold(`  ✔ Traffic switched to ${color.toUpperCase()}!\n\n`) +
      chalk.gray("  kubectl patch ran:\n") +
      chalk.cyan(`  kubectl patch service myapp-service -n safe-deploy \\\n`) +
      chalk.cyan(`    -p '{"spec":{"selector":{"env":"${color}"}}}'`) +
      chalk.white("\n\n  🌐 URL: ") + chalk.cyan("http://localhost:30080") +
      chalk.gray("\n\n  Rollback anytime: ") + chalk.cyan("safe-deploy rollback"),
      { padding: 1, borderColor: color === "green" ? "green" : "blue", borderStyle: "round", margin: { top: 1 } }
    ));
  });

// ── switch ──────────────────────────────────────────────────
program
  .command("switch")
  .description("Toggle traffic between blue and green")
  .action(async () => {
    const from = state.getActive();
    const to = state.getInactive();
    console.log(chalk.cyan.bold(`\n  Toggling: ${tag(from)} → ${tag(to)}\n`));

    const s = ora({ text: `Checking ${to} pods...`, color: "cyan" }).start();
    const pods = kubectl.getPods(to);
    if (!pods.filter(p => p.status === "Running").length) {
      s.fail(chalk.red(`No running pods for ${to}`)); process.exit(1);
    }

    kubectl.switchServiceTo(to);
    state.switchActive(to);
    s.succeed(chalk.green(`Switched! ${tag(to)} is now live.`));
    console.log(chalk.gray("\n  URL: ") + chalk.cyan("http://localhost:30080\n"));
  });

// ── rollback ────────────────────────────────────────────────
program
  .command("rollback")
  .description("Instantly roll back to previous environment")
  .action(async () => {
    const s = state.getState();
    if (!s.previous) {
      console.log(chalk.yellow("\n  ⚠  Nothing to roll back to.\n")); return;
    }

    const target = s.previous;
    console.log(chalk.cyan.bold("\n  Rolling back...\n"));
    console.log(chalk.gray(`  ${tag(s.active)} → ${tag(target)}\n`));

    const spinner = ora({ text: `Patching Service selector → env=${target}`, color: "yellow" }).start();

    kubectl.switchServiceTo(target);
    state.switchActive(target);

    spinner.succeed(chalk.green(`Rolled back to ${tag(target)} in seconds!`));
    console.log(chalk.gray("\n  URL: ") + chalk.cyan("http://localhost:30080\n"));
  });

// ── logs ────────────────────────────────────────────────────
program
  .command("logs <color>")
  .description("Show logs from blue or green pods")
  .option("-n, --lines <n>", "Number of lines", "30")
  .action((color, opts) => {
    console.log(chalk.cyan(`\n  Logs — ${color} pods (last ${opts.lines} lines)\n`));
    const logs = kubectl.getPodLogs(color, opts.lines);
    console.log(chalk.gray(logs) + "\n");
  });

// ── history ─────────────────────────────────────────────────
program
  .command("history")
  .description("Show deployment history")
  .action(() => {
    const s = state.getState();
    console.log(chalk.cyan.bold("\n  Deployment History\n"));
    if (!s.history?.length) {
      console.log(chalk.gray("  No deployments yet.\n")); return;
    }
    const t = new Table({
      head: [chalk.bold("#"), chalk.bold("From"), chalk.bold("To"), chalk.bold("When")],
      style: { head: [], border: ["gray"] },
    });
    s.history.forEach((e, i) => t.push([chalk.gray(i + 1), tag(e.from), tag(e.to), chalk.gray(new Date(e.at).toLocaleString())]));
    console.log(t.toString() + "\n");
  });

// ── teardown ────────────────────────────────────────────────
program
  .command("teardown")
  .description("Delete all Kubernetes resources (namespace + everything inside)")
  .action(() => {
    const s = ora({ text: "Deleting namespace safe-deploy and all resources...", color: "red" }).start();
    kubectl.deleteAll();
    s.succeed(chalk.yellow("All Kubernetes resources deleted."));
    console.log(chalk.gray("  Run safe-deploy init to start fresh.\n"));
  });

program.parse(process.argv);
if (!process.argv.slice(2).length) { banner(); program.outputHelp(); }
