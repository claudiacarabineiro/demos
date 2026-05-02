/**
 * SAP Advanced Event Mesh (AEM) Adapter.
 * Bridges MQTT topics to the in-memory event bus.
 * Falls back gracefully to in-memory-only mode if AEM is not configured.
 */
const eventBus = require('./eventBus');

let mqttClient = null;

async function connect() {
  const { AEM_HOST, AEM_USERNAME, AEM_PASSWORD } = process.env;

  if (!AEM_HOST || !AEM_USERNAME || !AEM_PASSWORD) {
    console.log('[AEM] SAP AEM not configured — using in-memory event bus (demo mode)');
    return;
  }

  try {
    const mqtt = require('mqtt');
    const url = `mqtts://${AEM_HOST}`;

    console.log(`[AEM] Connecting to SAP Advanced Event Mesh at ${AEM_HOST}...`);

    mqttClient = mqtt.connect(url, {
      username: AEM_USERNAME,
      password: AEM_PASSWORD,
      reconnectPeriod: 5000,
      connectTimeout: 10000,
    });

    mqttClient.on('connect', () => {
      console.log('[AEM] Connected to SAP Advanced Event Mesh');
      // Subscribe to all factory topics
      mqttClient.subscribe('factory/+/sensors', { qos: 1 });
      mqttClient.subscribe('factory/+/maintenance/required', { qos: 1 });
      mqttClient.subscribe('factory/+/maintenance/created', { qos: 1 });
    });

    mqttClient.on('message', (topic, payload) => {
      try {
        const data = JSON.parse(payload.toString());
        eventBus.publish(topic, data);
      } catch (err) {
        console.error('[AEM] Failed to parse message on topic', topic, err.message);
      }
    });

    mqttClient.on('error', (err) => {
      console.error('[AEM] Connection error:', err.message);
    });

    mqttClient.on('disconnect', () => {
      console.log('[AEM] Disconnected from SAP Advanced Event Mesh');
    });

  } catch (err) {
    console.warn('[AEM] mqtt package not available or connection failed — falling back to in-memory event bus:', err.message);
  }
}

/**
 * Publish an event to AEM (if connected) in addition to the in-memory bus.
 */
function publishToAEM(topic, data) {
  if (mqttClient && mqttClient.connected) {
    mqttClient.publish(topic, JSON.stringify(data), { qos: 1 });
  }
}

module.exports = { connect, publishToAEM };
