#!/bin/bash
# ─────────────────────────────────────────────
# safe-deploy Setup Script
# ─────────────────────────────────────────────
set -e
G='\033[0;32m' C='\033[0;36m' Y='\033[1;33m' R='\033[0;31m' B='\033[1m' N='\033[0m'

echo -e "\n${C}${B}  ╔══════════════════════════════════════╗"
echo -e "  ║  safe-deploy — Setup               ║"
echo -e "  ║  Docker + Kubernetes Edition        ║"
echo -e "  ╚══════════════════════════════════════╝${N}\n"

check() {
  if command -v "$1" &>/dev/null; then
    echo -e "${G}  ✔ $1 found${N}"
  else
    echo -e "${R}  ✖ $1 not found — please install it first${N}"
    exit 1
  fi
}

echo -e "${C}  Checking prerequisites...${N}"
check node
check docker
check kubectl
check minikube

echo -e "\n${C}  Installing CLI dependencies...${N}"
cd "$(dirname "$0")/../cli"
npm install --silent

echo -e "${C}  Linking CLI globally (safe-deploy command)...${N}"
npm link --silent 2>/dev/null || sudo npm link --silent

echo -e "\n${G}${B}  ✔ Setup complete!${N}\n"
echo -e "  ${B}Quick Start:${N}"
echo -e "  ${C}minikube start${N}              ${Y}# Start Minikube cluster${N}"
echo -e "  ${C}safe-deploy init${N}            ${Y}# Build images + deploy to K8s${N}"
echo -e "  ${C}safe-deploy status${N}          ${Y}# View live status${N}"
echo -e "  ${C}safe-deploy deploy green${N}    ${Y}# Switch traffic to Green${N}"
echo -e "  ${C}safe-deploy rollback${N}        ${Y}# Rollback instantly${N}\n"
