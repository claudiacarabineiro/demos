/**
 * Predictive Maintenance — Main Backend Server
 * Express + Socket.IO + In-Memory Event Bus + AI Agent + S/4HANA Orchestration
 */
require('dotenv').config();

const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');

const eventBus   = require('./lib/eventBus');
const aemAdapter = require('./lib/aemAdapter');
const aiAgent    = require('./lib/aiAgent');
const s4Router   = require('../s4mock/router');
// Direct service functions — no HTTP loopback needed
const s4Service  = require('../s4mock/service');

const PORT = process.env.PORT || 3001;


// ─── Express + Socket.IO Setup ────────────────────────────────────────────────
const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

app.use(cors());
app.use(express.json());
app.use(express.static('app')); // Serve built React app

// ─── S/4HANA Mock REST routes (for local dev / direct API access) ─────────────
app.use('/', s4Router);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'predictive-maintenance-backend', port: PORT });
});

// ─── Sensor Data Endpoint ─────────────────────────────────────────────────────
app.post('/api/sensor-data', async (req, res) => {
  const { machineId, sensors, timestamp } = req.body;

  if (!machineId || !sensors) {
    return res.status(400).json({ error: 'machineId and sensors are required' });
  }

  const ts = timestamp || new Date().toISOString();

  console.log(`M1.achieved: sensor data received for ${machineId} — temp=${sensors.temperature?.toFixed(1)}, vib=${sensors.vibration?.toFixed(2)}, pressure=${sensors.pressure?.toFixed(1)}`);

  // Publish to event bus (triggers AI analysis pipeline)
  eventBus.publish(`factory/${machineId}/sensors`, { machineId, sensors, timestamp: ts });

  res.json({ success: true, timestamp: ts });
});

// ─── Event Bus Subscriptions ──────────────────────────────────────────────────

// 1. Sensor data received → run AI analysis
eventBus.subscribe('factory/+/sensors', async (topic, data) => {
  const { machineId, sensors, timestamp } = data;

  // Forward to all connected dashboard clients
  io.emit('sensor-update', { machineId, sensors, timestamp });

  // Run AI analysis (with optional LLM enrichment)
  const analysis = await aiAgent.analyzeWithLLM(machineId, sensors);
  io.emit('ai-analysis', { machineId, ...analysis });

  if (analysis.status !== 'normal') {
    const payload = { machineId, timestamp, ...analysis };
    eventBus.publish(`factory/${machineId}/maintenance/required`, payload);

    console.log(`M3.achieved: maintenance/required event published for ${machineId}`);

    io.emit('event-log', {
      type: 'ANOMALY_DETECTED',
      machineId,
      message: `[${analysis.status.toUpperCase()}] ${analysis.issueType}: ${analysis.explanation}`,
      confidence: analysis.confidence,
      timestamp,
    });
  } else {
    console.log(`M3.missed: maintenance event not published — status=normal for ${machineId}`);
  }
});

// 2. Maintenance required → create S/4HANA records (direct function call)
eventBus.subscribe('factory/+/maintenance/required', async (topic, data) => {
  const { machineId, issueType, explanation, recommendedAction, status, confidence, timestamp } = data;

  let notification = null;
  let workOrder    = null;

  // ── Step 1: Create maintenance notification (direct call, no HTTP) ──────────
  try {
    notification = await s4Service.createNotification({
      machineId,
      issueType,
      explanation,
      recommendedAction,
      status,
      confidence,
      timestamp,
    });
  } catch (err) {
    console.error(`M4.missed: S/4HANA notification creation failed — ${err.message}`);
    io.emit('event-log', {
      type: 'S4_ERROR',
      machineId,
      message: `Failed to create S/4HANA notification: ${err.message}`,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // ── Step 2: Create work order (direct call, no HTTP) ────────────────────────
  try {
    workOrder = await s4Service.createWorkOrder({
      machineId,
      notificationId:  notification.id,
      issueType,
      description:     explanation,
      recommendedAction,
      priority:        status === 'critical' ? 'HIGH' : 'MEDIUM',
      timestamp,
    });
  } catch (err) {
    console.error(`M4.missed: S/4HANA work order creation failed — ${err.message}`);
    io.emit('event-log', {
      type: 'S4_ERROR',
      machineId,
      message: `Failed to create S/4HANA work order: ${err.message}`,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  console.log(`M4.achieved: S/4HANA records created — notificationId=${notification.id}, workOrderId=${workOrder.id}`);
  // n8n polls /s4/notifications on a schedule — no outbound push call needed
  console.log(`M5.achieved: notification ${notification.id} available at /s4/notifications for n8n polling`);

  // Publish maintenance/created event
  const createdPayload = {
    machineId,
    notificationId: notification.id,
    workOrderId:    workOrder.id,
    issueType,
    status,
    priority:       notification.priority,   // HIGH or MEDIUM — used by n8n
    explanation,
    confidence,
    timestamp: new Date().toISOString(),
  };
  eventBus.publish(`factory/${machineId}/maintenance/created`, createdPayload);
});

// 3. Maintenance created → update frontend
eventBus.subscribe('factory/+/maintenance/created', (topic, data) => {
  const { machineId, notificationId, workOrderId, issueType } = data;

  io.emit('maintenance-created', data);

  io.emit('event-log', {
    type: 'MAINTENANCE_CREATED',
    machineId,
    message: `SAP S/4HANA: Notification ${notificationId} + Work Order ${workOrderId} created (${issueType})`,
    timestamp: data.timestamp,
  });
});

// ─── Socket.IO Connection ─────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log('[Socket.IO] Client connected:', socket.id);
  socket.emit('connection-status', {
    connected: true,
    mode: 'demo',
    timestamp: new Date().toISOString(),
  });

  socket.on('disconnect', () => {
    console.log('[Socket.IO] Client disconnected:', socket.id);
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────
aemAdapter.connect();

server.listen(PORT, () => {
  console.log(`\n🏭  Predictive Maintenance Backend running on port ${PORT}`);
  console.log(`📡  Socket.IO ready`);
  console.log(`🏢  S/4HANA Mock: direct function calls (no separate process)`);
  console.log(`📊  n8n polling endpoint: /s4/notifications\n`);
});

module.exports = { app, server, io };
