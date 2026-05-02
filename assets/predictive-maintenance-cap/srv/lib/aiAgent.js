/**
 * AI Agent — Rule-Based Anomaly Detection Engine
 *
 * Detects: BEARING_FAILURE, OVERHEATING, HIGH_TEMPERATURE, PRESSURE_LEAK, LOW_PRESSURE
 * Optional: LLM-enriched explanations if LLM_API_KEY is set.
 */

// ─── Configurable Thresholds ─────────────────────────────────────────────────
const THRESHOLDS = {
  temperature:  { warning: 75,   critical: 85   },  // °C
  vibration:    { warning: 0.70, critical: 0.85 },  // g
  pressure:     { warning: 30,   critical: 20   },  // PSI (low = bad)
  humidity:     { warning: 75,   critical: 85   },  // %
  motorCurrent: { warning: 8.5,  critical: 9.5  },  // A
};

// ─── Helper ───────────────────────────────────────────────────────────────────
function sensorStatus(sensor, value) {
  const t = THRESHOLDS[sensor];
  if (!t) return 'normal';
  if (sensor === 'pressure') {
    if (value <= t.critical) return 'critical';
    if (value <= t.warning)  return 'warning';
    return 'normal';
  }
  if (value >= t.critical) return 'critical';
  if (value >= t.warning)  return 'warning';
  return 'normal';
}

// ─── Core Analysis ────────────────────────────────────────────────────────────
function analyze(machineId, sensors) {
  const { temperature, vibration, pressure, humidity, motorCurrent } = sensors;

  let result;

  // 1. Bearing Failure: vibration + temperature + motor current all elevated
  if (vibration >= THRESHOLDS.vibration.critical &&
      temperature >= THRESHOLDS.temperature.warning &&
      motorCurrent >= THRESHOLDS.motorCurrent.warning) {
    result = {
      status: 'critical',
      issueType: 'BEARING_FAILURE',
      explanation: `High vibration (${vibration.toFixed(2)}g), elevated temperature (${temperature.toFixed(1)}°C), ` +
                   `and motor current spike (${motorCurrent.toFixed(1)}A) strongly indicate bearing degradation.`,
      recommendedAction: 'Immediate shutdown required. Inspect and replace bearings. Check lubrication system.',
      confidence: 0.92,
    };
  }
  // 2. Overheating: temperature critically high
  else if (temperature >= THRESHOLDS.temperature.critical) {
    result = {
      status: 'critical',
      issueType: 'OVERHEATING',
      explanation: `Temperature (${temperature.toFixed(1)}°C) has exceeded the critical threshold of ${THRESHOLDS.temperature.critical}°C.`,
      recommendedAction: 'Reduce machine load immediately. Inspect cooling fans, check coolant levels, schedule maintenance.',
      confidence: 0.95,
    };
  }
  // 3. High Temperature: warning level
  else if (temperature >= THRESHOLDS.temperature.warning) {
    result = {
      status: 'warning',
      issueType: 'HIGH_TEMPERATURE',
      explanation: `Temperature (${temperature.toFixed(1)}°C) exceeds the warning threshold of ${THRESHOLDS.temperature.warning}°C.`,
      recommendedAction: 'Monitor closely. Check cooling system and reduce load if trend continues.',
      confidence: 0.88,
    };
  }
  // 4. Pressure Leak: low pressure + high humidity
  else if (pressure <= THRESHOLDS.pressure.critical && humidity >= THRESHOLDS.humidity.warning) {
    result = {
      status: 'critical',
      issueType: 'PRESSURE_LEAK',
      explanation: `Low pressure (${pressure.toFixed(1)} PSI) combined with elevated humidity (${humidity.toFixed(1)}%) ` +
                   `indicates a pressure leak — moisture ingress detected.`,
      recommendedAction: 'Inspect seals, gaskets, and pneumatic lines. Check for cracks or loose fittings.',
      confidence: 0.87,
    };
  }
  // 5. Low Pressure: warning level
  else if (pressure <= THRESHOLDS.pressure.warning) {
    result = {
      status: 'warning',
      issueType: 'LOW_PRESSURE',
      explanation: `Pressure (${pressure.toFixed(1)} PSI) has dropped below the normal operating range (>${THRESHOLDS.pressure.warning} PSI).`,
      recommendedAction: 'Monitor pressure trend. Schedule inspection if decline continues.',
      confidence: 0.82,
    };
  }
  // 6. Normal
  else {
    result = {
      status: 'normal',
      issueType: null,
      explanation: 'All sensors are within normal operating parameters. No anomalies detected.',
      recommendedAction: 'Continue standard monitoring.',
      confidence: 0.98,
    };
  }

  // Milestone logging
  if (result.status !== 'normal') {
    console.log(`M2.achieved: anomaly detected on ${machineId} — type=${result.issueType}, confidence=${result.confidence}`);
  } else {
    console.log(`M2.missed: no anomaly detected — status=normal for ${machineId}`);
  }

  return { ...result, timestamp: new Date().toISOString(), machineId };
}

// ─── Optional LLM Enrichment ──────────────────────────────────────────────────
async function analyzeWithLLM(machineId, sensors) {
  const base = analyze(machineId, sensors);
  if (base.status === 'normal' || !process.env.LLM_API_KEY) return base;

  try {
    const axios = require('axios');
    const prompt = `You are an industrial maintenance AI. A machine sensor reading shows:
Temperature: ${sensors.temperature}°C, Vibration: ${sensors.vibration}g, Pressure: ${sensors.pressure} PSI, 
Humidity: ${sensors.humidity}%, Motor Current: ${sensors.motorCurrent}A.
Issue type detected: ${base.issueType}. Provide a concise technical explanation (2 sentences max) and recommended action.`;

    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: process.env.LLM_MODEL || 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 150,
      },
      {
        headers: { Authorization: `Bearer ${process.env.LLM_API_KEY}` },
        timeout: 5000,
      }
    );

    const llmText = response.data.choices[0]?.message?.content?.trim();
    if (llmText) {
      return { ...base, explanation: llmText, llmEnriched: true };
    }
  } catch (err) {
    console.warn('[AI Agent] LLM enrichment failed, using rule-based explanation:', err.message);
  }

  return base;
}

module.exports = { analyze, analyzeWithLLM, THRESHOLDS };
