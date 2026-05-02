# Predictive Maintenance AI — SAP S/4HANA Demo

> **Event-Driven · Multi-Sensor · AI Agent · Real-Time Dashboard**
>
> Multiple sensor events → AI decision → event → SAP S/4HANA business process → automated workflow

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        BROWSER :3000                            │
│  ┌──────────────┐  ┌─────────────┐  ┌──────────┐  ┌─────────┐ │
│  │ Sensor Ctrl  │  │ AI Agent    │  │ S/4HANA  │  │ Event   │ │
│  │ (Sliders,    │  │ Panel       │  │ Panel    │  │ Log     │ │
│  │  Scenarios)  │  │ (Analysis)  │  │ (Tables) │  │         │ │
│  └──────┬───────┘  └─────────────┘  └──────────┘  └─────────┘ │
│         │ POST /api/sensor-data       ← Socket.IO events        │
└─────────┼───────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│                     BACKEND :3001                               │
│  ┌────────────┐  ┌─────────────┐  ┌───────────────────────┐    │
│  │ Express +  │  │ In-Memory   │  │ AI Agent (rule-based  │    │
│  │ Socket.IO  │  │ Event Bus   │  │ + optional LLM)       │    │
│  └────────────┘  └─────────────┘  └───────────────────────┘    │
│         │                │                                       │
│         │    factory/+/maintenance/required                      │
│         │                │                                       │
│         ▼                ▼                                       │
│  ┌──────────────────────────────────────┐                       │
│  │ Orchestration: POST /maintenance-*   │ → S4 Mock :3002       │
│  │               POST /webhook/...      │ → n8n :5678           │
│  └──────────────────────────────────────┘                       │
└─────────────────────────────────────────────────────────────────┘
          │                                  │
          ▼                                  ▼
┌──────────────────────┐          ┌──────────────────────┐
│  MOCK S/4HANA :3002  │          │   n8n WORKFLOW :5678 │
│  POST /maintenance-  │          │   Webhook → Severity │
│       notification   │          │   Check → Escalate   │
│  POST /work-order    │          │   or Monitor         │
│  GET  /notifications │          └──────────────────────┘
│  GET  /work-orders   │
└──────────────────────┘
```

---

## Prerequisites

- Node.js ≥ 18
- npm ≥ 9
- (Optional) n8n — desktop app or Docker on port 5678

---

## Quick Start

Open **4 terminals**:

### Terminal 1 — Mock S/4HANA (port 3002)
```bash
cd assets/predictive-maintenance-cap/s4mock
npm install
npm start
```

### Terminal 2 — Backend (port 3001)
```bash
cd assets/predictive-maintenance-cap
cp .env.example .env     # edit if needed
npm install
npm start
```

### Terminal 3 — React Frontend (port 3000, dev mode)
```bash
cd assets/predictive-maintenance-cap/ui
npm install
npm start
```

### Terminal 4 (optional) — n8n
```bash
# Option A: Docker
docker run -it --rm -p 5678:5678 n8nio/n8n

# Option B: Desktop app — download from https://n8n.io
```
Then import `assets/n8n/workflows/maintenance-alert.n8n.json` via n8n → Workflows → Import.

---

## Demo Scenarios

Open **http://localhost:3000** and try these:

| Button | What happens |
|--------|-------------|
| **⚡ Bearing Failure** | Vibration→0.92g, Temp→82°C, Current→9.8A → BEARING_FAILURE alert |
| **🌡 Overheating** | Temperature→91°C → OVERHEATING alert |
| **💨 Pressure Leak** | Pressure→15 PSI, Humidity→88% → PRESSURE_LEAK alert |
| **↺ Reset Normal** | All sensors return to baseline → normal status |
| **▶ Auto-Simulate** | Sensors drift randomly; use sliders for manual injection |

Every anomaly scenario triggers the full chain:
1. AI analysis → issue detected
2. `factory/machine1/maintenance/required` published
3. S/4HANA notification + work order created (MN-xxxx, WO-xxxx)
4. n8n webhook called
5. Dashboard updates in real time

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Backend port |
| `S4_MOCK_URL` | `http://localhost:3002` | Mock S/4HANA URL |
| `N8N_WEBHOOK_URL` | `http://localhost:5678/webhook/maintenance-alert` | n8n webhook |
| `AEM_HOST` | — | SAP AEM host (demo works without this) |
| `AEM_USERNAME` | — | SAP AEM username |
| `AEM_PASSWORD` | — | SAP AEM password |
| `LLM_API_KEY` | — | OpenAI API key for LLM-enriched explanations |
| `LLM_MODEL` | `gpt-4o` | LLM model to use |

---

## AI Agent Detection Rules

| Fault Type | Trigger Conditions | Status | Confidence |
|------------|-------------------|--------|-----------|
| BEARING_FAILURE | vibration ≥ 0.85g AND temp ≥ 75°C AND current ≥ 8.5A | 🔴 Critical | 92% |
| OVERHEATING | temperature ≥ 85°C | 🔴 Critical | 95% |
| HIGH_TEMPERATURE | temperature ≥ 75°C | ⚠️ Warning | 88% |
| PRESSURE_LEAK | pressure ≤ 20 PSI AND humidity ≥ 75% | 🔴 Critical | 87% |
| LOW_PRESSURE | pressure ≤ 30 PSI | ⚠️ Warning | 82% |
| normal | all within range | ✅ Normal | 98% |
