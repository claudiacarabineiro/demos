/**
 * Mock SAP S/4HANA Plant Maintenance Service
 * Mirrors API_MAINTNOTIFICATION + CE_API_MAINTENANCEORDER_0002
 * In-memory storage, simulated delays, auto-incremented IDs.
 */
const express = require('express');
const cors    = require('cors');

const app  = express();
const PORT = process.env.S4_PORT || 3002;

app.use(cors());
app.use(express.json());

// ─── In-Memory Storage ────────────────────────────────────────────────────────
let notifications = [];
let workOrders    = [];
let notifCounter  = 1001;
let woCounter     = 2001;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// ─── Routes ───────────────────────────────────────────────────────────────────

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Mock S/4HANA Plant Maintenance', port: PORT });
});

// GET /notifications
app.get('/notifications', (req, res) => {
  res.json(notifications);
});

// GET /work-orders
app.get('/work-orders', (req, res) => {
  res.json(workOrders);
});

// POST /maintenance-notification — create a new maintenance notification
app.post('/maintenance-notification', async (req, res) => {
  await delay(300); // Simulate SAP API latency

  const {
    machineId,
    issueType,
    explanation,
    recommendedAction,
    status,
    confidence,
    timestamp,
  } = req.body;

  const notification = {
    id:               `MN-${notifCounter++}`,
    machineId:        machineId || 'unknown',
    issueType:        issueType || 'UNKNOWN',
    description:      explanation || '',
    recommendedAction: recommendedAction || '',
    priority:         status === 'critical' ? 'HIGH' : 'MEDIUM',
    status:           'OPEN',
    confidence:       confidence || 0,
    sourceTimestamp:  timestamp || new Date().toISOString(),
    createdAt:        new Date().toISOString(),
    sapSystem:        'S/4HANA-MOCK',
  };

  notifications.push(notification);
  console.log(`[S4Mock] Created notification: ${notification.id} for machine ${machineId} (${issueType})`);
  res.status(201).json(notification);
});

// POST /work-order — create a maintenance work order
app.post('/work-order', async (req, res) => {
  await delay(500); // Simulate SAP API latency

  const {
    machineId,
    notificationId,
    issueType,
    description,
    recommendedAction,
    priority,
    timestamp,
  } = req.body;

  const workOrder = {
    id:              `WO-${woCounter++}`,
    machineId:       machineId || 'unknown',
    notificationId:  notificationId || null,
    issueType:       issueType || 'UNKNOWN',
    description:     description || '',
    workDescription: recommendedAction || '',
    priority:        priority || 'MEDIUM',
    status:          'CREATED',
    assignedTo:      null,
    plannedStart:    null,
    sourceTimestamp: timestamp || new Date().toISOString(),
    createdAt:       new Date().toISOString(),
    sapSystem:       'S/4HANA-MOCK',
  };

  workOrders.push(workOrder);
  console.log(`[S4Mock] Created work order: ${workOrder.id} linked to ${notificationId}`);
  res.status(201).json(workOrder);
});

// DELETE /reset — clear all data (for demo resets)
app.delete('/reset', (req, res) => {
  notifications = [];
  workOrders    = [];
  notifCounter  = 1001;
  woCounter     = 2001;
  console.log('[S4Mock] All data reset');
  res.json({ status: 'reset', message: 'All notifications and work orders cleared' });
});

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🏢  Mock SAP S/4HANA Plant Maintenance running on port ${PORT}`);
  console.log(`   POST /maintenance-notification`);
  console.log(`   POST /work-order`);
  console.log(`   GET  /notifications`);
  console.log(`   GET  /work-orders\n`);
});

module.exports = app;
