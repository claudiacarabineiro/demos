# Product Requirements Document (PRD)

**Title:** Predictive Maintenance with AI Agent + SAP S/4HANA (Event-Driven, Multi-Sensor)
**Date:** 2026-04-30
**Owner:** Platform Engineering / SAP BTP Center of Excellence
**Solution Category:** BTP Extension, n8n Workflow

---

## Product Purpose & Value Proposition

**Elevator Pitch:**
Industrial machines fail silently — operators only notice after breakdown. This solution continuously reads multi-sensor data from factory equipment, applies AI-driven anomaly detection, and automatically triggers SAP S/4HANA maintenance notifications and work orders the moment a fault pattern is identified, eliminating manual inspection cycles and cutting unplanned downtime.

**Business Need:**
Plant operators currently rely on scheduled or reactive maintenance. Sensor data from machines (temperature, vibration, pressure, humidity, motor current) exists but is not systematically analyzed in real time. There is no automated bridge from sensor anomalies to SAP S/4HANA Plant Maintenance records — this gap results in late fault detection, missed maintenance windows, and costly emergency repairs.

**Expected Value:**
- Reduction in unplanned downtime through early fault detection (bearing failure, overheating, pressure leaks)
- Elimination of manual handoff from condition monitoring to SAP business process creation
- End-to-end traceability from raw sensor event to maintenance work order in S/4HANA
- Automated downstream workflow alerting via n8n for notifications and escalations

**Product Objectives (Prioritized):**
1. Detect machine anomalies in real time from multi-sensor data streams across multiple machines
2. Automatically create SAP S/4HANA maintenance notifications and work orders on anomaly detection
3. Provide a live dashboard that shows sensor state, AI analysis, and S/4HANA records in one view
4. Notify downstream workflows (n8n) immediately after S/4HANA records are created

---

## User Profiles & Personas

### Primary Persona: Plant Maintenance Operator — "Marcus"

Marcus, 41, works a shift on the production floor managing three machine lines. He monitors equipment health using periodic manual checks and relies on operators shouting if something sounds wrong. He's frustrated by emergency shutdowns that could have been prevented with earlier warning. He's comfortable with dashboards but has no time to dig through raw data. He needs a system that tells him when and where a problem is developing — and that already has the work order created in SAP before he even picks up the phone.

### Secondary Persona: Maintenance Manager — "Priya"

Priya, 47, oversees the maintenance team and reports on plant availability to site management. She needs visibility into all open maintenance notifications and work orders without manually querying SAP. She wants automated escalation when a machine reaches critical status so the right technician is dispatched immediately. Her success metric is plant uptime percentage.

### Other User Types

- **Demo Audience / Architects**: Evaluators who want to see the full event-driven flow from sensor to SAP business object, rendered end-to-end in a single browser session.
- **Integration Engineers**: Developers who connect the n8n webhook output to email, ticketing systems, or further SAP processes.

---

## User Goals & Tasks

### For Marcus (Plant Maintenance Operator):

**Goals:**
- Know immediately when any machine enters a warning or critical state
- Have a maintenance notification and work order already exist in SAP by the time he acts

**Key Tasks:**
- View real-time sensor readings and status indicators per machine
- Trigger scenario simulations (bearing failure, overheating, pressure leak) during demos or testing
- Review AI agent analysis: issue type, confidence score, recommended action
- Confirm that S/4HANA records (MN-xxxx, WO-xxxx) have been auto-created

### For Priya (Maintenance Manager):

**Goals:**
- Full visibility into open maintenance notifications and work orders without logging into SAP directly
- Receive downstream alerts when critical maintenance events are created

**Key Tasks:**
- View the S/4HANA notifications and work orders panel on the dashboard
- Monitor the live event log to trace the full chain from sensor anomaly to business process
- Rely on n8n workflow to deliver alerts to downstream channels

---

## Product Principles

1. **Event-Driven by Default**: Every action is triggered by an event, not a polling loop. Sensor data → event → AI decision → event → SAP record.
2. **Demo-Friendly Resilience**: All external dependencies (SAP AEM, LLM API) have working fallbacks so the demo never fails due to missing credentials.
3. **Real-Time Transparency**: Every step in the chain is visible on the dashboard — no black-box actions.
4. **SAP-Native Record Creation**: The output of every anomaly is a real SAP-shaped business object (notification + work order), not just an alert.

---

## Business Context

**Current State:**
Sensor data is collected but not systematically analyzed. Maintenance is scheduled on fixed intervals or triggered reactively after a machine fails. SAP Plant Maintenance records are created manually after incident reports.

**Strategic Alignment:**
Aligns with SAP's Acquire to Decommission E2E (E2E-219), specifically the Operate to Maintain phase (BA-2739: Monitor asset health, BA-2782: Perform asset maintenance). Supports the broader move to intelligent, event-driven plant operations on SAP BTP.

**Success Criteria:**
- Anomaly detected and S/4HANA records created within 5 seconds of sensor threshold breach
- All five sensor types correctly trigger their respective anomaly rules
- n8n webhook receives alert payload within 2 seconds of work order creation
- Dashboard updates in real time with no manual refresh required

---

## Goals and Non-Goals

### Goals (In Scope)
- Multi-machine, multi-sensor simulation with manual sliders and auto-simulation mode
- Rule-based AI agent for bearing failure, overheating, and pressure leak detection (optional LLM enhancement)
- In-memory event bus with SAP Advanced Event Mesh (MQTT) adapter and automatic fallback
- Mock SAP S/4HANA Plant Maintenance REST API (notifications + work orders, in-memory)
- n8n workflow triggered on maintenance creation (webhook)
- Real-time React dashboard: sensor charts, AI panel, S/4HANA panel, event log
- Socket.IO for live push updates to the frontend

### Non-Goals (Out of Scope)
- Connection to real production SAP S/4HANA system (mock only)
- Historical data persistence beyond the session (in-memory only)
- User authentication or multi-tenant access control
- Mobile-optimized layout
- Machine learning model training (rule-based engine only in v1)
- SAP Datasphere or SAP Analytics Cloud integration

---

## Requirements

### Must-Have Requirements

**REQ-01**: Multi-Machine, Multi-Sensor Control Panel

- **Problem to Solve**: Operators and demo audiences need to control and observe sensor values across multiple machines simultaneously to demonstrate realistic factory scenarios.
- **User Story**: As a plant operator, I need to adjust sensor readings per machine and inject fault scenarios so that I can observe the AI agent's response in real time.
- **Acceptance Criteria**:
  - Given the dashboard is open, when I select Machine 1/2/3, then I see sliders for all 5 sensors (temperature, vibration, pressure, humidity, motor current)
  - Given auto-simulation is enabled, when time passes, then sensor values drift naturally within normal operating ranges
  - Given I click "Inject Bearing Failure", when the button is pressed, then vibration, temperature, and motor current rise to trigger the bearing failure rule
  - Given I click "Reset", when the button is pressed, then all sensors return to normal baseline values
- **Maps to Objective**: Objective 1 — real-time anomaly detection
- **Priority Rank**: 1

**REQ-02**: AI Agent Anomaly Detection

- **Problem to Solve**: Sensor data alone does not tell operators what is wrong; an AI agent must classify the fault type and recommend action.
- **User Story**: As a plant operator, I need the system to automatically identify the type of machine fault and suggest a corrective action so that I can respond with the right resources.
- **Acceptance Criteria**:
  - Given sensor values are within normal ranges, when AI analysis runs, then status is "normal" with confidence ≥ 0.95
  - Given vibration > 0.85g AND temperature > 75°C AND motor current > 8.5A, when AI runs, then issue type is BEARING_FAILURE, status is "critical"
  - Given temperature > 85°C, when AI runs, then issue type is OVERHEATING, status is "critical"
  - Given pressure < 20 PSI AND humidity > 75%, when AI runs, then issue type is PRESSURE_LEAK, status is "warning" or "critical"
  - Every analysis result includes: status, issueType, explanation, recommendedAction, confidence
- **Maps to Objective**: Objective 1 — real-time anomaly detection
- **Priority Rank**: 2

**REQ-03**: Event-Driven Architecture with Topic Routing

- **Problem to Solve**: AI decisions and SAP integrations must be decoupled via an event bus to allow scalable, loosely-coupled processing.
- **User Story**: As a solution architect, I need all components to communicate via event topics so that any component can be replaced without breaking the chain.
- **Acceptance Criteria**:
  - Given sensor data is submitted, when the backend processes it, then event is published to `factory/{machineId}/sensors`
  - Given an anomaly is detected, when AI analysis completes, then event is published to `factory/{machineId}/maintenance/required`
  - Given a maintenance record is created, when S/4HANA mock responds, then event is published to `factory/{machineId}/maintenance/created`
  - Given SAP AEM is not configured, when the app starts, then in-memory event bus is used transparently
- **Maps to Objective**: Objective 2 — auto-create S/4HANA records
- **Priority Rank**: 3

**REQ-04**: Mock SAP S/4HANA Plant Maintenance Service

- **Problem to Solve**: A real SAP S/4HANA system is not available for demos; a mock service must mirror the actual API shape to illustrate the integration pattern.
- **User Story**: As a maintenance manager, I need maintenance notifications and work orders to be created automatically in SAP after an anomaly is detected so that the right technician is dispatched without manual data entry.
- **Acceptance Criteria**:
  - Given a maintenance/required event is received, when the mock processes it, then a notification (MN-1001+) and work order (WO-2001+) are created with auto-incremented IDs
  - Given GET /notifications is called, when the mock responds, then all created notifications are returned
  - Given GET /work-orders is called, when the mock responds, then all created work orders are returned
  - Given POST /maintenance-notification is called, when the mock responds, then there is a simulated delay of ~300ms
- **Maps to Objective**: Objective 2 — auto-create S/4HANA records
- **Priority Rank**: 4

**REQ-05**: n8n Workflow — Maintenance Alert Webhook

- **Problem to Solve**: Downstream teams (e.g., technician dispatch, email notification, ticketing) need to be notified when a maintenance record is created, without polling.
- **User Story**: As an integration engineer, I need a webhook-triggered n8n workflow to receive maintenance alert payloads so that downstream systems can be automatically notified.
- **Acceptance Criteria**:
  - Given a maintenance record is created, when the backend calls `POST http://localhost:5678/webhook/maintenance-alert`, then n8n receives notificationId, machineId, issueType, explanation, and timestamp
  - Given the n8n workflow is active, when it receives the webhook, then it responds with HTTP 200 and a confirmation JSON body
  - n8n workflow JSON file is importable directly into a local n8n instance
- **Maps to Objective**: Objective 4 — notify downstream workflows
- **Priority Rank**: 5

**REQ-06**: Real-Time React Dashboard

- **Problem to Solve**: All events, AI decisions, and S/4HANA records must be visible in a single live view — a demo that requires navigating multiple tools is not compelling.
- **User Story**: As a demo audience member, I need to see the full chain from sensor reading to SAP work order creation on one screen updating in real time so that I understand the business value instantly.
- **Acceptance Criteria**:
  - Dashboard shows: machine selector tabs, sensor sliders, real-time line charts (last 20 values per sensor), AI agent panel, S/4HANA notifications table, S/4HANA work orders table, event log panel
  - All panels update via Socket.IO without page refresh
  - AI agent panel shows current status badge (normal / warning / critical), issue type, explanation, confidence, and recommended action
  - Event log shows timestamped entries for every event in the chain
- **Maps to Objective**: Objective 3 — live dashboard
- **Priority Rank**: 6

---

## Solution Architecture

**Architecture Overview:**
Three Node.js services run locally. The React frontend communicates with the backend via HTTP (sensor data submission) and Socket.IO (real-time push). The backend hosts an in-memory event bus, AI agent, and orchestration logic. The mock S/4HANA service runs independently on a separate port. n8n runs as a separate local process.

**Key Components:**

| Component | Port | Purpose |
|-----------|------|---------|
| React Frontend | 3000 | Sensor dashboard, charts, AI panel, S/4HANA view, event log |
| Node.js Backend | 3001 | Express API, Socket.IO, event bus, AI agent, orchestration |
| Mock S/4HANA | 3002 | REST API mirroring SAP Plant Maintenance (notifications, work orders) |
| n8n | 5678 | Webhook-triggered workflow for downstream alerting |

**Integration Points:**
- Frontend → Backend: `POST /api/sensor-data` (sensor readings per machine)
- Backend → Mock S/4: `POST /maintenance-notification`, `POST /work-order`
- Backend → n8n: `POST http://localhost:5678/webhook/maintenance-alert`
- Backend → Frontend: Socket.IO events (`sensor-update`, `ai-analysis`, `maintenance-created`, `event-log`)
- SAP AEM (optional): MQTT publish/subscribe on `factory/{machineId}/sensors` and `factory/{machineId}/maintenance/required`

**Deployment Environments:**
- Local development: all services run on localhost; no cloud infrastructure required for demo
- BTP (future): backend deployable as Cloud Foundry app; S/4HANA mock replaced with real API_MAINTNOTIFICATION + CE_API_MAINTENANCEORDER_0002 OData services

### Automation & Agent Behaviour

**Automation Level:** Rule-based (with optional LLM-assisted explanation if API key is configured)

**Actions performed without human approval:**
- Publish maintenance/required event when anomaly threshold is breached
- Call Mock S/4HANA to create notification and work order
- Call n8n webhook with alert payload
- Push all updates to the frontend via Socket.IO

**Actions requiring human review:**
- Physical dispatch of maintenance technician (out of scope for this system)
- Work order scheduling and resource assignment in SAP (handled by SAP after record creation)

**Model or engine used:** Custom rule-based engine (Node.js); optional LLM via configurable API key for enriched explanations

**Tools or connectors invoked:**
- In-memory Event Bus: read/write — no side effects outside the process
- Mock S/4HANA REST API: write — creates in-memory notification and work order records
- n8n Webhook: write — triggers external workflow (read-only from agent perspective)

**Guardrails & fail-safes:**
- If SAP AEM is not configured, in-memory event bus is used automatically — demo never fails
- If LLM API key is absent, rule-based explanation is used — no degradation to core function
- If n8n is not running, the HTTP call fails silently (logged, not fatal) — S/4HANA records are still created
- If Mock S/4HANA is unreachable, error is logged and Socket.IO event still fires to frontend

---

## Milestones

### M1: Sensor Data Received

- **Description**: Multi-sensor readings from a machine are submitted to the backend and published to the event bus
- **Achieved when**: `POST /api/sensor-data` returns 200 and event is published to `factory/{machineId}/sensors`
- **Log on achievement**: `M1.achieved: sensor data received for {machineId} — temp={temperature}, vib={vibration}, pressure={pressure}`
- **Log on miss**: `M1.missed: sensor data submission failed for {machineId}`

### M2: Anomaly Detected

- **Description**: AI agent classifies a fault type with a confidence score above threshold
- **Achieved when**: AI analysis returns status "warning" or "critical" with issueType defined
- **Log on achievement**: `M2.achieved: anomaly detected on {machineId} — type={issueType}, confidence={confidence}`
- **Log on miss**: `M2.missed: no anomaly detected — status=normal for {machineId}`

### M3: Maintenance Event Published

- **Description**: Maintenance required event is published to the event bus after anomaly detection
- **Achieved when**: Event is published to `factory/{machineId}/maintenance/required`
- **Log on achievement**: `M3.achieved: maintenance/required event published for {machineId}`
- **Log on miss**: `M3.missed: maintenance event not published — anomaly below threshold or event bus error`

### M4: S/4HANA Records Created

- **Description**: Mock S/4HANA service creates both a maintenance notification and a work order
- **Achieved when**: Both `POST /maintenance-notification` and `POST /work-order` return 200 with valid IDs
- **Log on achievement**: `M4.achieved: S/4HANA records created — notificationId={MN-xxxx}, workOrderId={WO-xxxx}`
- **Log on miss**: `M4.missed: S/4HANA record creation failed — {error}`

### M5: Workflow Notified

- **Description**: n8n webhook receives the maintenance alert payload and acknowledges it
- **Achieved when**: `POST http://localhost:5678/webhook/maintenance-alert` returns HTTP 200
- **Log on achievement**: `M5.achieved: n8n webhook notified — notificationId={MN-xxxx}, machineId={machineId}`
- **Log on miss**: `M5.missed: n8n webhook call failed (non-fatal) — {error}`

---

## Risks, Assumptions, and Dependencies

### Risks
- n8n must be running locally on port 5678 for the webhook step to complete; absent n8n is handled gracefully but the milestone will log as missed
- In-memory storage means all notifications and work orders are lost on server restart; acceptable for demo, not for production

### Assumptions
- The demo runs fully on localhost; no network routing or cloud credentials required
- Rule-based thresholds are fixed in configuration and representative of realistic industrial values
- All three machines share the same sensor schema and detection rules

### Dependencies
- Node.js ≥ 18 and npm on the demo machine
- n8n desktop or Docker running on port 5678 (optional, graceful fallback if absent)
- SAP Advanced Event Mesh credentials (optional, in-memory fallback if absent)

---

## Appendix

### References

- SAP S/4HANA API: `sap.s4:apiResource:API_MAINTNOTIFICATION:v1` — Maintenance Notification OData Service
- SAP S/4HANA API: `sap.s4:apiResource:CE_API_MAINTENANCEORDER_0002:v2` — Maintenance Order OData Service
- SAP RBA: Acquire to Decommission E2E-219 — Operate to Maintain (MBP-547)
- SAP Asset Performance Management — Asset Health Monitoring (SC5360, SC4314)
- n8n documentation: https://docs.n8n.io
- SAP Advanced Event Mesh: https://help.sap.com/docs/sap-advanced-event-mesh
