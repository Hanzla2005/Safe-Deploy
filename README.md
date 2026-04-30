# 🚀 safe-deploy — Blue-Green Deployment CLI
### Docker + Kubernetes Edition

A complete **Blue-Green Deployment** system built with **Node.js**, **Docker**, and **Kubernetes**.  
Deploy new app versions with **zero downtime**, test while production stays live, switch traffic instantly, rollback in seconds.

---

## 📁 Project Structure

```
safe-deploy/
│
├── apps/
│   ├── blue/                      # App Version 1.0.0 (Stable)
│   │   ├── index.js               #   Node.js HTTP server
│   │   ├── package.json
│   │   └── Dockerfile             #   Builds myapp-blue:latest
│   │
│   └── green/                     # App Version 2.0.0 (New)
│       ├── index.js               #   Node.js HTTP server
│       ├── package.json
│       └── Dockerfile             #   Builds myapp-green:latest
│
├── k8s/                           # Kubernetes Manifests
│   ├── namespace.yaml             #   Isolates project in "safe-deploy" namespace
│   ├── blue-deployment.yaml       #   Runs 2 Blue pods (v1.0.0)
│   ├── green-deployment.yaml      #   Runs 2 Green pods (v2.0.0)
│   └── service.yaml               #   THE TRAFFIC SWITCH ← key file
│
├── cli/                           # Node.js CLI Tool
│   ├── package.json
│   └── src/
│       ├── index.js               #   All commands (init/deploy/rollback/etc.)
│       ├── kubectl.js             #   Wraps kubectl commands
│       ├── docker.js              #   Builds images, loads into Minikube
│       ├── state.js               #   Tracks active env + history
│       └── health.js             #   Health check helpers
│
├── scripts/
│   ├── setup.sh                   # One-time setup
│   └── demo.sh                    # Full auto walkthrough
│
├── dashboard/
│   └── index.html                 # Visual explanation dashboard
│
├── docker-compose.yml             # For building images only
└── README.md
```

---

## 🧠 Architecture — How It All Works

```
┌─────────────────────────────────────────────────────────────────────┐
│                        KUBERNETES CLUSTER                           │
│                       (Minikube locally)                            │
│                                                                     │
│   ┌─────────────────────────────────────────────────────────────┐   │
│   │              Kubernetes Service: myapp-service              │   │
│   │              NodePort 30080 → selector: env=blue            │   │
│   │                                                             │   │
│   │   User traffic hits this ONE service endpoint.              │   │
│   │   The "selector" label decides which pods get traffic.      │   │
│   │   Change selector → instant traffic switch. No restarts.   │   │
│   └──────────────────────┬──────────────────┬───────────────────┘   │
│                          │                  │                        │
│              selector=blue (active)   selector=green (when switched) │
│                          │                  │                        │
│   ┌──────────────────────▼──┐   ┌───────────▼─────────────────────┐ │
│   │   Blue Deployment       │   │   Green Deployment              │ │
│   │   image: myapp-blue     │   │   image: myapp-green            │ │
│   │   label: env=blue       │   │   label: env=green              │ │
│   │   replicas: 2           │   │   replicas: 2                   │ │
│   │   version: v1.0.0       │   │   version: v2.0.0               │ │
│   │                         │   │                                 │ │
│   │  [Pod 1] [Pod 2]        │   │  [Pod 3] [Pod 4]               │ │
│   │  ● Running  ● Running   │   │  ● Running  ● Running          │ │
│   └─────────────────────────┘   └─────────────────────────────────┘ │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
         ▲
         │  Docker builds the images that K8s runs
         │
┌────────┴────────────────────┐
│   Docker                    │
│   docker build → myapp-blue │
│   docker build → myapp-green│
│   minikube image load ...   │
└─────────────────────────────┘
         ▲
         │  CLI controls everything
         │
┌────────┴─────────────────────┐
│   safe-deploy CLI (Node.js)  │
│   $ safe-deploy init         │
│   $ safe-deploy deploy green │
│   $ safe-deploy rollback     │
└──────────────────────────────┘
```

---

## ⚙️ Prerequisites

| Tool | Purpose | Install |
|------|---------|---------|
| Node.js 16+ | Run the CLI | [nodejs.org](https://nodejs.org) |
| Docker | Build container images | [docker.com](https://docker.com) |
| kubectl | Talk to Kubernetes | [kubernetes.io/docs/tasks/tools](https://kubernetes.io/docs/tasks/tools) |
| Minikube | Local Kubernetes cluster | [minikube.sigs.k8s.io](https://minikube.sigs.k8s.io) |

---

## 🛠️ Installation & Setup

```bash
# 1. Run the setup script
bash scripts/setup.sh

# 2. Start Minikube (local K8s cluster)
minikube start

# 3. Initialize — builds images + deploys everything to K8s
safe-deploy init
```

---

## 🎮 CLI Commands — Full Reference

### `safe-deploy init`
**Build Docker images → Load into Minikube → Deploy all Kubernetes resources**

```bash
safe-deploy init
```

Does 4 things automatically:
1. `docker build` — builds `myapp-blue:latest` and `myapp-green:latest`
2. `minikube image load` — puts images into the K8s cluster
3. `kubectl apply -f k8s/` — creates namespace, deployments, service
4. Waits for all pods to become Ready

---

### `safe-deploy status`
**Show complete live status — pods, K8s service selector, active environment**

```bash
safe-deploy status
```

Output:
```
  Environment   Role            Pods           Selector     Traffic
  🔵 Blue       v1.0.0 Stable   2/2 Running    env=blue ✔   ◀ LIVE TRAFFIC
  🟢 Green      v2.0.0 New      2/2 Running    env=green    Standby / Testing

  Kubernetes Service
  Service Name:  myapp-service
  Selector:      env=blue  ← This controls traffic routing
  App URL:       http://localhost:30080
```

---

### `safe-deploy pods`
**List all pods running in the safe-deploy namespace**

```bash
safe-deploy pods
```

Shows all 4 pods (2 blue + 2 green) with status, readiness, restarts.

---

### `safe-deploy deploy <color>`
**Switch all live traffic to blue or green**

```bash
safe-deploy deploy green     # Deploy Green (new version)
safe-deploy deploy blue      # Deploy Blue (stable version)
```

Under the hood, this runs:
```bash
kubectl patch service myapp-service -n safe-deploy \
  -p '{"spec":{"selector":{"env":"green"}}}'
```

That single command is the entire traffic switch. No restarts. No downtime.

---

### `safe-deploy switch`
**Toggle between environments (whichever is not currently active)**

```bash
safe-deploy switch
```

---

### `safe-deploy rollback`
**Instantly roll back to the previous active environment**

```bash
safe-deploy rollback
```

Takes ~1-2 seconds. Just patches the selector back.

---

### `safe-deploy logs <color>`
**View logs from blue or green pods**

```bash
safe-deploy logs blue            # Blue pod logs
safe-deploy logs green           # Green pod logs
safe-deploy logs green -n 50     # Last 50 lines
```

---

### `safe-deploy history`
**Show deployment history**

```bash
safe-deploy history
```

```
  #   From     To       When
  1   🔵 BLUE  🟢 GREEN  4/9/2026, 10:32 AM
  2   🟢 GREEN 🔵 BLUE   4/9/2026, 10:28 AM
```

---

### `safe-deploy teardown`
**Delete all Kubernetes resources**

```bash
safe-deploy teardown
```

Deletes the entire `safe-deploy` namespace and everything inside.

---

## 🔄 Complete Workflow

```bash
# ── Setup ──────────────────────────────────────────
minikube start                   # Start local K8s cluster
safe-deploy init                 # Build + deploy everything

# ── Day 1: Blue is live ────────────────────────────
safe-deploy status               # Blue is active, Green is standby

# ── Testing new version ────────────────────────────
# Developers test Green directly: http://localhost:30080
# (while real users still see Blue — no interference)

# ── Go live with Green ─────────────────────────────
safe-deploy deploy green         # Switch traffic: Blue → Green
# Open http://localhost:30080 → Now shows Green (v2.0.0)

# ── Something wrong? ──────────────────────────────
safe-deploy rollback             # Back to Blue in 2 seconds

# ── View what happened ─────────────────────────────
safe-deploy history

# ── Clean up ──────────────────────────────────────
safe-deploy teardown
minikube stop
```

---

## 🐳 Docker Role

Docker is responsible for **building the container images**:

```bash
# What safe-deploy init does internally:
docker build -t myapp-blue:latest  ./apps/blue
docker build -t myapp-green:latest ./apps/green
minikube image load myapp-blue:latest
minikube image load myapp-green:latest
```

Once images are in Minikube, **Kubernetes takes over** — it runs the containers as pods, manages restarts, and handles health checks automatically.

---

## ☸️ Kubernetes Role

Kubernetes handles everything after the image is built:

| K8s Resource | File | Purpose |
|-------------|------|---------|
| Namespace | `namespace.yaml` | Isolates all resources under `safe-deploy` |
| Deployment (Blue) | `blue-deployment.yaml` | Runs 2 Blue pods, auto-restarts if they crash |
| Deployment (Green) | `green-deployment.yaml` | Runs 2 Green pods simultaneously |
| Service | `service.yaml` | **The traffic switch** — selector routes traffic |

**The key concept:** The Service `selector: env=blue` means "send traffic to all pods with label `env=blue`". Change it to `env=green` → traffic goes to Green pods. Change it back → instant rollback.

---

## 🏥 Health Checks

Both deployments have Kubernetes-native health checks configured:

```yaml
readinessProbe:            # Pod only receives traffic when this passes
  httpGet:
    path: /health
    port: 3001
  initialDelaySeconds: 5
  periodSeconds: 10

livenessProbe:             # Pod is restarted if this fails
  httpGet:
    path: /health
    port: 3001
```

Kubernetes **never sends traffic to unhealthy pods**. No manual checking needed.

---

## 📊 Why Blue-Green Over Traditional Deployment?

| Traditional Deployment | Blue-Green (This Project) |
|----------------------|--------------------------|
| Stop old version | Old version keeps running ✅ |
| Users see downtime ❌ | Zero downtime ✅ |
| Deploy new version | New version already running ✅ |
| Wait for startup | Switch is instant ✅ |
| Hard rollback (re-deploy) | Rollback in 2 seconds ✅ |
| Test in production? Risky | Test Green while Blue is live ✅ |

---

## 🧩 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| CLI Framework | Commander.js | Command parsing and routing |
| Terminal UI | Chalk, Ora, Boxen, Figlet, cli-table3 | Beautiful terminal output |
| Container Build | Docker | Package apps into images |
| Orchestration | Kubernetes (Minikube) | Run, manage, and switch pods |
| Traffic Routing | K8s Service (NodePort) | The actual traffic switch |
| Apps | Node.js (plain HTTP) | Blue (v1) and Green (v2) demo apps |
| Language | JavaScript / Node.js 18 | CLI + apps |

---

## 🎬 Run the Full Demo

```bash
bash scripts/demo.sh
```

Steps through the entire workflow automatically with explanations at each stage.

---

*Built with Node.js · Docker · Kubernetes · Commander.js*
