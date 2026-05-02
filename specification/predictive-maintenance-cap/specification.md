# Specification: predictive-maintenance-cap

> **Guidelines**: Read [guidelines.md](../guidelines.md) and [guidelines-cap.md](../guidelines-cap.md) before executing ANY tasks below. Follow all constraints described there throughout execution.

## Basic Setup

- [ ] Read `product-requirements-document.md` and `intent.md` in the project root for full context
- [ ] Invoke the `cap-development` skill from `assets/predictive-maintenance-cap/` to set up the CAP project structure
- [ ] Install dependencies (`npm install`), validate the project starts (`cds watch`) and responds on port 4004

---

## REQ-01 + REQ-03: Event Bus Module

- [ ] Create `assets/predictive-maintenance-cap/srv/lib/eventBus.js` — singleton in-memory pub/sub with MQTT-style wildcard support
  - Export a single `EventBus` instance with `publish(topic, data)` and `subscribe(pattern, callback)` methods
  - `subscribe` supports MQTT single-level wildcard `+` in any segment (e.g. `factory/+/sensors`)
  - `matches(pattern, topic)` splits both on `/` and checks equality or `+` wildcard per segment
  - Log every publish with topic and machineId: `console.log('[EventBus] published:', topic)`
- [ ] Create `assets/predictive-maintenance-cap/srv/lib/aemAdapter.js` — SAP Advanced Event Mesh adapter
  - If env vars `AEM_HOST`, `AEM_USERNAME`, `AEM_PASSWORD` are set → connect via MQTT (`mqtt` npm package) and bridge all topics to the in-memory event bus
  - If env vars are missing → log `[AEM] SAP AEM not configured — using in-memory event bus (demo mode)` and return without error
  - Export `connect()` function called at server startup

---

## REQ-02: AI Agent Module

- [ ] Create `assets/predictive-maintenance-cap/srv/lib/aiAgent.js` — rule-based anomaly detection engine
  - Export `analyze(machineId, sensors)` — returns `{ status, issueType, explanation, recommendedAction, confidence }`
  - Sensor thresholds (all configurable via constants at top of file):
    - `temperature`: warning ≥ 75°C, critical ≥ 85°C
    - `vibration`: warning ≥ 0.70g, critical ≥ 0.85g
    - `pressure`: warning ≤ 30 PSI (low is bad), critical ≤ 20 PSI
    - `humidity`: warning ≥ 75%, critical ≥ 85%
    - `motorCurrent`: warning ≥ 8.5A, critical ≥ 9.5A
  - Detection rules (in priority order):
    1. **BEARING_FAILURE** (critical): vibration ≥ 0.85g AND temperature ≥ 75°C AND motorCurrent ≥ 8.5A → confidence 0.92
    2. **OVERHEATING** (critical): temperature ≥ 85°C → confidence 0.95
    3. **HIGH_TEMPERATURE** (warning): temperature ≥ 75°C → confidence 0.88
    4. **PRESSURE_LEAK** (critical): pressure ≤ 20 PSI AND humidity ≥ 75% → confidence 0.87
    5. **LOW_PRESSURE** (warning): pressure ≤ 30 PSI → confidence 0.82
    6. **normal**: all within range → confidence 0.98
  - Each result includes a human-readable `explanation` with actual sensor values and a `recommendedAction`
  - Optional LLM enrichment: if `LLM_API_KEY` env var is set, call an LLM to generate a richer explanation (graceful fallback to rule-based if call fails)
  - Log milestone M2: on anomaly → `console.log('M2.achieved: anomaly detected on', machineId, '— type=', issueType, 'confidence=', confidence)`; on normal → `console.log('M2.missed: no anomaly detected — status=normal for', machineId)`

---

## REQ-04: Mock SAP S/4HANA Plant Maintenance Service

- [ ] Create `assets/predictive-maintenance-cap/s4mock/server.js` — standalone Express server on port 3002
  - Add `cors` and `express.json()` middleware
  - In-memory arrays: `notifications = []`, `workOrders = []`; counters start at MN-1001, WO-2001
  - `POST /maintenance-notification` — validate body, apply 300ms simulated delay, auto-assign `id: MN-${counter++}`, push to array, return created object
  - `POST /work-order` — validate body, apply 500ms delay, auto-assign `id: WO-${counter++}`, set `status: 'CREATED'`, push to array, return created object
  - `GET /notifications` — return all notifications array (JSON)
  - `GET /work-orders` — return all work orders array (JSON)
  - `GET /health` — return `{ status: 'ok', service: 'Mock S/4HANA PM', port: 3002 }`
  - Log each created record: `console.log('[S4Mock] Created notification:', id)` / `console.log('[S4Mock] Created work order:', id)`
- [ ] Create `assets/predictive-maintenance-cap/s4mock/package.json` with dependencies: `express`, `cors`; scripts: `start: node server.js`, `dev: nodemon server.js`

---

## REQ-03 + REQ-04 + REQ-05: Backend Orchestration Service (CAP + Socket.IO)

- [ ] Create `assets/predictive-maintenance-cap/srv/server.js` — custom CAP entry point that adds Socket.IO
  - Bootstrap CAP application: `const app = require('@sap/cds').app`
  - Create `http.createServer(app)` and attach `socket.io` with CORS `origin: '*'`
  - Store `io` instance in `cds.context` or module-level for use in service handlers
  - Start AEM adapter: `require('./lib/aemAdapter').connect()`
  - Set up all event bus subscriptions (see below) before `server.listen(3001)`
- [ ] In `server.js`, subscribe to `factory/+/sensors` on the event bus:
  - Emit to frontend: `io.emit('sensor-update', data)`
  - Call `aiAgent.analyze(machineId, sensors)` → store result
  - Emit to frontend: `io.emit('ai-analysis', { machineId, ...analysis })`
  - Log milestone M1: `console.log('M1.achieved: sensor data received for', machineId)`
  - If `analysis.status !== 'normal'`:
    - Publish to event bus: `factory/{machineId}/maintenance/required`
    - Log milestone M3: `console.log('M3.achieved: maintenance/required event published for', machineId)`
    - Emit event log to frontend: `io.emit('event-log', { type: 'ANOMALY_DETECTED', machineId, ... })`
  - If `analysis.status === 'normal'`: log `M3.missed: maintenance event not published — anomaly below threshold`
- [ ] In `server.js`, subscribe to `factory/+/maintenance/required` on the event bus:
  - Call S/4 mock `POST /maintenance-notification` via `axios` (catch errors, log M4.missed on failure)
  - Call S/4 mock `POST /work-order` via `axios` (catch errors, log M4.missed on failure)
  - On both success: log `M4.achieved: S/4HANA records created — notificationId={id}, workOrderId={id}`
  - Publish `factory/{machineId}/maintenance/created` event with notificationId + workOrderId
  - Call n8n webhook `POST http://localhost:5678/webhook/maintenance-alert` with `{ notificationId, machineId, issueType, explanation, timestamp }` (catch errors — non-fatal, log M5.missed)
  - On n8n success: log `M5.achieved: n8n webhook notified — notificationId={id}, machineId={machineId}`
- [ ] In `server.js`, subscribe to `factory/+/maintenance/created`:
  - Emit to frontend: `io.emit('maintenance-created', data)` containing notificationId, workOrderId, machineId, issueType
  - Emit event log: `io.emit('event-log', { type: 'MAINTENANCE_CREATED', machineId, message: 'Notification ' + notificationId + ' + Work Order ' + workOrderId + ' created', timestamp })`
- [ ] Create `assets/predictive-maintenance-cap/srv/sensor-service.cds` — minimal CDS service definition
  - Service `SensorService @(path:'/api')` with action `submitSensorData(machineId: String, sensors: {temperature: Decimal, vibration: Decimal, pressure: Decimal, humidity: Decimal, motorCurrent: Decimal})` returns `{ success: Boolean }`
  - Entity `MachineStatus` with fields: `machineId`, `status`, `issueType`, `confidence`, `lastUpdated`
- [ ] Create `assets/predictive-maintenance-cap/srv/sensor-service.js` — CAP service handler
  - `on('submitSensorData')`: publish sensor event to event bus, return `{ success: true }`
  - Also expose `POST /api/sensor-data` as a plain REST endpoint (JSON body: `{ machineId, sensors, timestamp }`) using `cds.app.post(...)` or a separate Express route for frontend convenience
  - Log M1 on successful submission
- [ ] Add `"cds": { "requires": { ... }, "server": "srv/server.js" }` in `package.json` to use custom server entry

---

## REQ-06: React Frontend Dashboard

- [ ] Create React app in `assets/predictive-maintenance-cap/ui/` using `npx create-react-app ui --template minimal` or manual setup
- [ ] Install frontend dependencies: `recharts`, `socket.io-client`, `axios`
- [ ] Create `assets/predictive-maintenance-cap/ui/src/socket.js` — singleton Socket.IO client connecting to `http://localhost:3001`
- [ ] Create `assets/predictive-maintenance-cap/ui/src/App.jsx` — main state container
  - State: `activeMachine` (string), `sensorValues` (object per machine), `sensorHistory` (per machine per sensor, max 20 points), `aiAnalysis` (per machine), `isAutoSim` (per machine boolean), `notifications` (array), `workOrders` (array), `eventLog` (array, max 50 entries)
  - Machine definitions: `{ machine1: { name: 'CNC Machine 1', location: 'Plant A - Line 1' }, machine2: { name: 'Hydraulic Press 2', location: 'Plant A - Line 2' }, machine3: { name: 'Assembly Robot 3', location: 'Plant B - Line 1' } }`
  - Default sensor baselines: `{ temperature: 65, vibration: 0.30, pressure: 45, humidity: 50, motorCurrent: 7.2 }`
  - On mount: connect to Socket.IO; listen for `sensor-update`, `ai-analysis`, `maintenance-created`, `event-log` events
  - Auto-simulation: per machine `setInterval` (every 2s) that adds small random deltas to each sensor (±2 for temp, ±0.02 for vibration, ±1 for pressure, ±1 for humidity, ±0.1 for current), then POSTs to `/api/sensor-data`
  - Manual send: when user moves a slider, POST immediately to `/api/sensor-data`
  - On `sensor-update`: update `sensorHistory` — push new data point, keep last 20 per sensor
  - On `ai-analysis`: update `aiAnalysis[machineId]`
  - On `maintenance-created`: add to `notifications` and `workOrders` arrays (with full metadata)
  - On `event-log`: prepend to `eventLog` array, cap at 50 entries
- [ ] Create `assets/predictive-maintenance-cap/ui/src/components/Header.jsx`
  - Shows: app title "Predictive Maintenance AI", connection status dot (green=connected, red=disconnected), demo mode badge
- [ ] Create `assets/predictive-maintenance-cap/ui/src/components/MachineSelector.jsx`
  - Tab strip for machine1 / machine2 / machine3; active tab highlighted; shows status badge (normal/warning/critical) per machine
- [ ] Create `assets/predictive-maintenance-cap/ui/src/components/SensorControlPanel.jsx`
  - 5 sliders (one per sensor) with label, current value, and color-coded status (green/yellow/red based on thresholds)
  - Sensor ranges: temperature 20–100°C, vibration 0–1.0g, pressure 0–60 PSI, humidity 0–100%, motorCurrent 0–12A
  - Auto-simulation toggle button
  - Scenario buttons: "⚡ Bearing Failure", "🌡 Overheating", "💨 Pressure Leak", "↺ Reset"
  - Scenario values: Bearing Failure → `{temperature:82, vibration:0.92, motorCurrent:9.8}`; Overheating → `{temperature:91}`; Pressure Leak → `{pressure:15, humidity:88}`; Reset → defaults
  - On scenario click: set sensor values and immediately POST to backend
- [ ] Create `assets/predictive-maintenance-cap/ui/src/components/SensorChart.jsx`
  - Uses `recharts` `LineChart` / `AreaChart` — one chart per sensor (5 total), showing last 20 readings
  - Y-axis domain auto-scaled to sensor range; reference lines at warning and critical thresholds
  - Chart color: green (normal), amber (warning), red (critical) based on current value
  - X-axis shows relative timestamps (e.g. "-20s", "-18s" ... "now")
- [ ] Create `assets/predictive-maintenance-cap/ui/src/components/AIAgentPanel.jsx`
  - Shows current analysis for active machine: status badge (NORMAL / WARNING / CRITICAL), issueType chip, confidence bar, explanation text, recommendedAction, timestamp
  - Status badge color: green=normal, amber=warning, red=critical
  - Animated pulse on status change
- [ ] Create `assets/predictive-maintenance-cap/ui/src/components/S4HanaPanel.jsx`
  - Two sub-panels side by side: Maintenance Notifications table + Work Orders table
  - Notifications columns: ID, Machine, Issue Type, Status, Created At
  - Work Orders columns: ID, Machine, Priority, Status, Created At
  - Highlight newest row with a brief fade-in animation
  - Shows "No records yet" placeholder when empty
- [ ] Create `assets/predictive-maintenance-cap/ui/src/components/EventLogPanel.jsx`
  - Scrollable log panel showing timestamped events in reverse-chronological order
  - Color-coded by type: ANOMALY_DETECTED=amber, MAINTENANCE_CREATED=blue, SENSOR_UPDATE=grey
  - Shows machine ID chip, event type badge, message text, and timestamp
  - Auto-scrolls to newest entry
- [ ] Create `assets/predictive-maintenance-cap/ui/src/App.css` — dark industrial theme
  - Color vars: `--bg: #0f1117`, `--card: #1a1d24`, `--border: #2d3340`, `--primary: #0070F2`, `--text: #e0e0e0`, `--success: #36a41d`, `--warning: #e07b00`, `--critical: #e02020`
  - Card-based layout with subtle box shadows; responsive grid layout
  - Status badges with colored left borders; smooth transitions on value changes
- [ ] Build React app: `npm run build` inside `ui/` → output to `../app/` (set `BUILD_PATH=../app` in build script or `package.json`)
- [ ] Verify CAP serves frontend at root `/` via `app/index.html`

---

## Integration Wiring

- [ ] Create `assets/predictive-maintenance-cap/.env.example`:
  ```
  # SAP Advanced Event Mesh (optional — app works without these)
  AEM_HOST=
  AEM_USERNAME=
  AEM_PASSWORD=
  AEM_VPN=
  # LLM (optional — rule-based fallback used if absent)
  LLM_API_KEY=
  LLM_MODEL=gpt-4o
  # S/4HANA Mock URL (default: http://localhost:3002)
  S4_MOCK_URL=http://localhost:3002
  # n8n Webhook URL (default: http://localhost:5678)
  N8N_WEBHOOK_URL=http://localhost:5678/webhook/maintenance-alert
  ```
- [ ] Create `assets/predictive-maintenance-cap/README.md` with startup instructions:
  - Step 1: `cd s4mock && npm install && npm start` (terminal 1)
  - Step 2: `npm install && npm start` from CAP root (terminal 2)
  - Step 3: `cd ui && npm install && npm start` (terminal 3, dev mode) or build first for production
  - Step 4 (optional): import `../../specification/n8n/` workflow into local n8n instance
  - Demo scenarios: how to use each scenario button
  - Architecture diagram (ASCII)

---

## Milestone Logging Verification

- [ ] Confirm M1 log fires in `sensor-service.js` on successful `POST /api/sensor-data`
- [ ] Confirm M2 log fires in `aiAgent.js` — achieved for anomaly, missed for normal
- [ ] Confirm M3 log fires in `server.js` event bus subscription after anomaly decision
- [ ] Confirm M4 log fires in `server.js` after both S/4 mock HTTP calls resolve
- [ ] Confirm M5 log fires in `server.js` after n8n webhook call (success or failure)

---

## Final Validation

- [ ] Run `cds compile srv/` — no errors
- [ ] Start S/4 mock: `cd s4mock && node server.js` — responds on port 3002
- [ ] Start CAP backend: `npm start` — responds on port 3001 with Socket.IO
- [ ] Start React dev server: `cd ui && npm start` — dashboard loads at `http://localhost:3000`
- [ ] Manually move a slider → verify `POST /api/sensor-data` fires and `sensor-update` Socket.IO event arrives
- [ ] Click "Bearing Failure" scenario → verify AI panel shows BEARING_FAILURE, S/4HANA panel shows new MN-xxxx + WO-xxxx, event log shows ANOMALY_DETECTED and MAINTENANCE_CREATED
- [ ] Click "Overheating" scenario → verify OVERHEATING detection
- [ ] Click "Pressure Leak" scenario → verify PRESSURE_LEAK detection
- [ ] Click "Reset" → verify all sensors return to baseline, status returns to normal
- [ ] Switch machine tabs → verify each machine has independent state
- [ ] Toggle auto-simulation → verify sensor values drift automatically and charts update
