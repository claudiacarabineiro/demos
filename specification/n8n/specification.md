# Specification: n8n

> **Guidelines**: Read [guidelines.md](../guidelines.md) and [guidelines-n8n-workflow.md](../guidelines-n8n-workflow.md) before executing ANY tasks below. Follow all constraints described there throughout execution.

## Basic Setup

- [ ] Read `product-requirements-document.md` and `intent.md` in the project root for full context
- [ ] Create directory `assets/n8n/workflows/`
- [ ] Create `assets/n8n/asset.yaml` (see below)

---

## REQ-05: Maintenance Alert Webhook Workflow

- [ ] Create `assets/n8n/workflows/maintenance-alert.n8n.json` — n8n workflow for predictive maintenance alerting
  - **Workflow name**: `Predictive Maintenance Alert`
  - **Node 1 — Webhook trigger** (`n8n-nodes-base.webhook`, typeVersion 2):
    - `httpMethod`: POST
    - `path`: maintenance-alert
    - `responseMode`: responseNode
    - Position: [260, 300]
  - **Node 2 — Extract & Enrich** (`n8n-nodes-base.set`, typeVersion 3.4):
    - Assignments (using n8n expressions):
      - `alertMessage` (string): `"MAINTENANCE ALERT [{{ $json.issueType }}] on {{ $json.machineId }} — {{ $json.explanation }}"`
      - `severity` (string): `"{{ $json.status?.toUpperCase() || 'UNKNOWN' }}"`
      - `notificationId` (string): `"{{ $json.notificationId }}"`
      - `workOrderId` (string): `"{{ $json.workOrderId }}"`
      - `machineId` (string): `"{{ $json.machineId }}"`
      - `issueType` (string): `"{{ $json.issueType }}"`
      - `timestamp` (string): `"{{ $json.timestamp }}"`
    - Position: [480, 300]
  - **Node 3 — Check Severity** (`n8n-nodes-base.if`, typeVersion 2):
    - Condition: `{{ $json.severity }}` equals (string) `CRITICAL`
    - Position: [700, 300]
  - **Node 4 — Log Critical Alert** (`n8n-nodes-base.noOp`, typeVersion 1) — true branch placeholder for future escalation (email, SMS, ticket):
    - Name: "Critical Alert — Escalate"
    - Position: [920, 200]
  - **Node 5 — Log Warning** (`n8n-nodes-base.noOp`, typeVersion 1) — false branch placeholder for warning-level handling:
    - Name: "Warning Alert — Monitor"
    - Position: [920, 400]
  - **Node 6 — Respond to Webhook** (`n8n-nodes-base.respondToWebhook`, typeVersion 1.1):
    - `respondWith`: json
    - `responseBody`: `'{"status":"received","notificationId":"{{ $('Webhook').item.json.notificationId }}","machineId":"{{ $('Webhook').item.json.machineId }}","processedAt":"{{ new Date().toISOString() }}"}'`
    - Position: [1140, 300]
  - **Connections**:
    - `Webhook` → `Extract & Enrich` (main[0])
    - `Extract & Enrich` → `Check Severity` (main[0])
    - `Check Severity` → `Critical Alert — Escalate` (main[0], true branch)
    - `Check Severity` → `Warning Alert — Monitor` (main[1], false branch)
    - `Critical Alert — Escalate` → `Respond to Webhook` (main[0])
    - `Warning Alert — Monitor` → `Respond to Webhook` (main[0])
  - Set `"active": true` and `"settings": { "executionOrder": "v1" }`
  - **NEVER** include a `"credentials"` block in any node
  - `connections` must reference nodes by `name`, not by `id`

- [ ] Validate `maintenance-alert.n8n.json` is well-formed JSON (no trailing commas, matching braces)
- [ ] Confirm `connections` object uses node names as keys (e.g. `"Webhook"`, `"Extract & Enrich"`)
- [ ] Confirm no `"credentials"` blocks exist in any node definition

---

## Asset Configuration

- [ ] Create `assets/n8n/asset.yaml`:
  ```yaml
  apiVersion: asset.sap/v1
  kind: Asset
  type: n8n-workflow
  metadata:
    name: predictive-maintenance-n8n
  spec:
    sourceRoot: workflows
  ```

---

## Validation

- [ ] Open n8n UI at `http://localhost:5678`
- [ ] Import `assets/n8n/workflows/maintenance-alert.n8n.json` via n8n → Workflows → Import
- [ ] Activate the workflow (toggle to Active)
- [ ] Send a test POST request to `http://localhost:5678/webhook/maintenance-alert` with body:
  ```json
  {
    "notificationId": "MN-1001",
    "workOrderId": "WO-2001",
    "machineId": "machine1",
    "issueType": "BEARING_FAILURE",
    "status": "critical",
    "explanation": "High vibration and temperature detected",
    "timestamp": "2026-04-30T12:00:00Z"
  }
  ```
- [ ] Verify response is HTTP 200 with JSON body containing `status: "received"` and `notificationId: "MN-1001"`
- [ ] Verify in n8n execution log that both "Extract & Enrich" and "Check Severity" nodes executed
- [ ] Verify "Critical Alert — Escalate" branch was triggered (severity = CRITICAL)
