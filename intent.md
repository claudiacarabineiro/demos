# Predictive Maintenance with AI Agent + SAP S/4HANA (Event-Driven, Multi-Sensor)

Predictive Maintenance Demo — real-time multi-sensor IoT data feeds an AI agent that detects anomalies and automatically triggers SAP S/4HANA business processes via an event-driven architecture.

## Business challenge

Industrial equipment failure causes unplanned downtime and high repair costs. Operators need to detect machine anomalies early (bearing failures, overheating, pressure leaks) using real-time multi-sensor data (temperature, vibration, pressure, humidity, motor current), make AI-driven decisions, and automatically create SAP S/4HANA maintenance notifications and work orders — all without manual intervention, and visible end-to-end in a live dashboard.

## Key Milestones

1. **Sensor data received** — multi-machine, multi-sensor readings ingested by backend
2. **Anomaly detected** — AI agent classifies issue type with confidence score
3. **Maintenance event published** — anomaly triggers `factory/{machineId}/maintenance/required` event
4. **S/4HANA records created** — maintenance notification (MN-xxxx) and work order (WO-xxxx) auto-generated
5. **Workflow notified** — n8n webhook receives alert with full context for downstream automation

## Business Architecture (RBA)

### End-to-End Process

Acquire to Decommission (E2E-219)

### Process Hierarchy

```
Acquire to Decommission (E2E-219)
└── Operate to Maintain (generic) (MBP-547)
    └── Plan Asset Maintenance (generic) (BPS-377)
        └── Monitor asset health and maintenance demand (BA-2739)
        └── Define maintenance plans and rules (BA-2738)
        └── Plan asset maintenance tasks and resources (BA-2781)
    └── Execute Asset Maintenance (generic) (BPS-378)
        └── Perform asset maintenance (BA-2782)
└── Plan to Optimize Assets (generic) (MBP-550)
    └── Optimize Asset Maintenance (generic) (BPS-376)
        └── Analyze assets and maintenance performance (BA-2703)
        └── Define asset maintenance strategies (BA-2702)
```

### Summary

AI-driven predictive maintenance using multi-sensor IoT data maps directly to the Acquire to Decommission E2E, specifically the Operate to Maintain phase covering asset health monitoring (BA-2739), maintenance execution (BA-2782), and resource planning (BA-2781) with automated SAP S/4HANA notification and work order creation in an event-driven architecture.

## Fit Gap Analysis

| Requirement (business) | Standard asset(s) found | API ORD ID | MCP Server ORD ID | Gap? | Notes / assumptions |
| ---------------------- | ----------------------- | ---------- | ----------------- | ---- | ------------------- |
| Real-time multi-sensor IoT data ingestion | SAP Asset Performance Management (Asset Health Monitoring SC5360/SC4314) | — | — | Yes | No standard IoT ingestion in demo scope; custom simulator used |
| AI anomaly detection (bearing failure, overheating, pressure leak) | SAP Asset Performance Management (Asset Reliability Engineering SC5355) | — | — | Yes | Rule-based AI agent + optional LLM in custom code |
| Create maintenance notification in S/4HANA | SAP S/4HANA Cloud (Asset Fault and Incident Response SC5398/SC4404) | `sap.s4:apiResource:API_MAINTNOTIFICATION:v1` | — | No | Mock S/4HANA service simulates API in demo; no MCP server found |
| Create work order in S/4HANA | SAP S/4HANA Cloud (Maintenance Execution SC5061/SC1434) | `sap.s4:apiResource:CE_API_MAINTENANCEORDER_0002:v2` | — | No | Mock S/4HANA service simulates API in demo; no MCP server found |
| Event-driven publish/subscribe (MQTT topics) | SAP Advanced Event Mesh | — | — | No | In-memory event bus fallback for demo mode |
| Automated workflow alerting | n8n webhook trigger | — | — | No | n8n workflow with webhook + notification nodes |
| Real-time dashboard with sensor charts | SAP Analytics Cloud (optional) | — | — | Yes | Custom React dashboard with Socket.IO and Recharts |

### Key findings

- SAP S/4HANA Plant Maintenance APIs (`API_MAINTNOTIFICATION`, `CE_API_MAINTENANCEORDER_0002`) cover notification and work order creation; no MCP servers exist in the current landscape, so mock services are used.
- SAP Asset Performance Management covers asset health monitoring and reliability engineering but requires full SAP landscape; this demo uses a custom AI agent as the gap-fill.
- SAP Advanced Event Mesh (MQTT) is the target event broker; in-memory fallback ensures demo runs without AEM credentials.
- The demo is a BTP Extension pattern: custom React frontend + Node.js backend orchestrates the full flow.
- n8n is the prescribed default workflow tool and handles downstream alerting after S/4HANA records are created.

## Recommendations

### Full-Stack Predictive Maintenance Demo App

#### Executive Summary

Build a complete demo application showing the end-to-end flow: multi-sensor simulation → AI anomaly detection → event-driven messaging → mock SAP S/4HANA business process creation → n8n workflow notification, with a live React dashboard.

#### Recommended Solution

Custom BTP Extension composed of:
- **React frontend** (dashboard with sensor sliders, real-time Recharts, AI panel, S/4HANA panel, event log)
- **Node.js/Express backend** (Socket.IO, in-memory event bus, AI agent, orchestration)
- **Mock S/4HANA service** (Node.js, in-memory, REST APIs mirroring `API_MAINTNOTIFICATION` + `CE_API_MAINTENANCEORDER_0002`)
- **n8n workflow** (webhook trigger → maintenance alert processing)
- **SAP Advanced Event Mesh adapter** (MQTT with in-memory fallback for demo mode)

#### Recommended solution category

BTP Extension, n8n Workflow

#### Intent fit
95%
