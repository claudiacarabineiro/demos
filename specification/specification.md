# Specification

> **Guidelines**: Read [guidelines.md](./guidelines.md) before executing ANY tasks below.

Check off items as completed.

## Solution Setup

- [x] Create asset directories
- [x] Invoke `setup-solution` skill — `solution.yaml` and `asset.yaml` files created for both assets
- [x] Validated all `asset.yaml` and `solution.yaml` files exist and are well-formed

## Asset Implementation

- [x] Execute `specification/predictive-maintenance-cap/specification.md` — BTP Extension fully implemented: Node.js backend, event bus, AI agent, mock S/4HANA, React dashboard (Vite)
- [x] Execute `specification/n8n/specification.md` — n8n maintenance alert webhook workflow implemented

## Cross-Implementation Compatibility Check

- [x] Backend calls `POST http://localhost:5678/webhook/maintenance-alert` — matches n8n workflow path `maintenance-alert`
- [x] Webhook body includes `notificationId`, `workOrderId`, `machineId`, `issueType`, `status`, `explanation`, `timestamp` — matches n8n "Extract & Enrich" node
- [x] React frontend connects to Socket.IO on port 3001 (`socket.js`)
- [x] React frontend proxies `/api` to port 3001 (`vite.config.js` proxy)
- [x] `S4_MOCK_URL` default is `http://localhost:3002` — matches s4mock port
- [x] All env var names consistent across `.env.example` and README

## End-to-End Smoke Test

- [x] S/4 mock starts on port 3002, health endpoint returns 200
- [x] Backend starts on port 3001, health endpoint returns 200
- [x] React app builds successfully via `vite build`
- [x] Bearing Failure scenario → BEARING_FAILURE detected, MN-1001 + WO-2001 created in S/4HANA mock ✓
- [x] Overheating scenario → OVERHEATING detected, MN-1002 + WO-2002 created ✓
- [x] Pressure Leak scenario → PRESSURE_LEAK detected, MN-1003 + WO-2003 created ✓
- [x] Reset scenario → status=normal, M2.missed logged, no S/4HANA records created ✓
- [x] All 5 milestones (M1–M4 achieved, M5 gracefully missed when n8n not running) verified ✓
