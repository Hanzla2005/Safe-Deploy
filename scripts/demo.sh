#!/bin/bash
# ─────────────────────────────────────────────────────────────
# safe-deploy Full Demo Script
# Walks through the entire Blue-Green deployment workflow
# ─────────────────────────────────────────────────────────────

C='\033[0;36m' G='\033[0;32m' Y='\033[1;33m' B='\033[1m' N='\033[0m' GR='\033[0;90m'

pause() { echo -e "${GR}  [Press ENTER to continue...]${N}"; read -r; }

step() {
  echo ""
  echo -e "${C}${B}┌─────────────────────────────────────────────┐${N}"
  echo -e "${C}${B}│  STEP $1${N}"
  echo -e "${C}${B}└─────────────────────────────────────────────┘${N}"
  echo ""
  sleep 0.5
}

run() {
  echo -e "${Y}  \$ $1${N}"
  sleep 0.5
  eval "$1"
  echo ""
}

clear
echo -e "${C}${B}"
echo "  ╔══════════════════════════════════════════════╗"
echo "  ║       safe-deploy — Live Demo                ║"
echo "  ║       Docker + Kubernetes Blue-Green         ║"
echo "  ╚══════════════════════════════════════════════╝"
echo -e "${N}"
echo -e "${GR}  This demo walks through the full workflow:${N}"
echo -e "${GR}  Build → Deploy → Test → Switch → Rollback${N}"
pause

# ── Step 1 ────────────────────────────────────────────────────
step "1 of 7 — Start Minikube Cluster"
echo -e "${GR}  Minikube is a local Kubernetes cluster that runs on your machine.${N}"
echo -e "${GR}  In production this would be a real cloud K8s cluster (GKE, EKS, AKS).${N}\n"
run "minikube start"
pause

# ── Step 2 ────────────────────────────────────────────────────
step "2 of 7 — Build Docker Images + Deploy to Kubernetes"
echo -e "${GR}  Docker builds the images. Kubernetes runs them as pods.${N}"
echo -e "${GR}  Both Blue (v1.0.0) and Green (v2.0.0) deploy simultaneously.${N}\n"
run "safe-deploy init"
pause

# ── Step 3 ────────────────────────────────────────────────────
step "3 of 7 — Check Status (Blue is Active)"
echo -e "${GR}  Blue is receiving all live traffic.${N}"
echo -e "${GR}  Green is running but in standby — ready for testing.${N}\n"
run "safe-deploy status"
pause

# ── Step 4 ────────────────────────────────────────────────────
step "4 of 7 — View All Running Pods"
echo -e "${GR}  Kubernetes runs multiple pod replicas for reliability.${N}"
echo -e "${GR}  4 pods total: 2 Blue + 2 Green, all running simultaneously.${N}\n"
run "safe-deploy pods"
pause

# ── Step 5 ────────────────────────────────────────────────────
step "5 of 7 — Deploy Green (Switch Live Traffic)"
echo -e "${GR}  This is the core of Blue-Green deployment.${N}"
echo -e "${GR}  One kubectl patch command moves ALL traffic to Green.${N}"
echo -e "${GR}  Blue keeps running. Zero downtime. Users notice nothing.${N}\n"
run "safe-deploy deploy green"
echo -e "${G}  ✔ Open http://localhost:30080 — you'll see Green (v2.0.0) now!${N}\n"
pause

# ── Step 6 ────────────────────────────────────────────────────
step "6 of 7 — Status After Switch"
echo -e "${GR}  Green is now live. Blue is on standby — still running.${N}"
echo -e "${GR}  Notice the K8s Service selector changed: env=blue → env=green${N}\n"
run "safe-deploy status"
pause

# ── Step 7 ────────────────────────────────────────────────────
step "7 of 7 — Rollback to Blue (Instant Recovery)"
echo -e "${GR}  Something went wrong with Green? No problem.${N}"
echo -e "${GR}  Rollback switches the selector back to Blue in under 2 seconds.${N}"
echo -e "${GR}  This is why Blue-Green is safer than traditional deployments.${N}\n"
run "safe-deploy rollback"
run "safe-deploy history"
pause

# ── Summary ───────────────────────────────────────────────────
echo ""
echo -e "${G}${B}  ╔══════════════════════════════════════════════╗"
echo "  ║   Demo Complete! Here's what happened:       ║"
echo "  ╚══════════════════════════════════════════════╝${N}"
echo ""
echo -e "  ${C}1.${N} Minikube gave us a local Kubernetes cluster"
echo -e "  ${C}2.${N} Docker built Blue (v1) and Green (v2) images"
echo -e "  ${C}3.${N} Kubernetes ran both simultaneously (4 pods)"
echo -e "  ${C}4.${N} Blue served live traffic while Green was tested"
echo -e "  ${C}5.${N} One command switched all traffic to Green"
echo -e "  ${C}6.${N} Rollback restored Blue in under 2 seconds"
echo ""
echo -e "  ${Y}Zero downtime. Zero restarts. Real users unaffected.${N}"
echo ""
echo -e "  ${GR}Run 'safe-deploy teardown' to clean up all resources.${N}"
echo ""
