import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import socket from './socket';
import Header from './components/Header';
import MachineSelector from './components/MachineSelector';
import SensorControlPanel from './components/SensorControlPanel';
import SensorChart from './components/SensorChart';
import AIAgentPanel from './components/AIAgentPanel';
import S4HanaPanel from './components/S4HanaPanel';
import EventLogPanel from './components/EventLogPanel';
import './App.css';

// ─── n8n Webhook (called from browser — not subject to server-side firewall) ──
const N8N_WEBHOOK_URL =
  'https://n8n-7b4a2ebe.jupiter.test-eu12.orbit.managedn8n.on.dwc.tools.sap/webhook/pm-alert';

function triggerN8nWebhook(data) {
  fetch(N8N_WEBHOOK_URL, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(data),
  })
    .then((res) => console.log(`[n8n] Webhook triggered — status ${res.status}`))
    .catch((err) => console.warn('[n8n] Webhook call failed:', err.message));
}

// ─── Constants ────────────────────────────────────────────────────────────────
const MACHINES = {
  machine1: { name: 'CNC Machine 1',       location: 'Plant A — Line 1' },
  machine2: { name: 'Hydraulic Press 2',   location: 'Plant A — Line 2' },
  machine3: { name: 'Assembly Robot 3',    location: 'Plant B — Line 1' },
};

const DEFAULT_SENSORS = {
  temperature:  65,
  vibration:    0.30,
  pressure:     45,
  humidity:     50,
  motorCurrent: 7.2,
};

const MAX_HISTORY = 20;
const AUTO_SIM_INTERVAL = 2000;

function buildInitialHistory() {
  const h = {};
  Object.keys(MACHINES).forEach((id) => {
    h[id] = {
      temperature:  [],
      vibration:    [],
      pressure:     [],
      humidity:     [],
      motorCurrent: [],
      timestamps:   [],
    };
  });
  return h;
}

function buildInitialSensors() {
  const s = {};
  Object.keys(MACHINES).forEach((id) => {
    s[id] = { ...DEFAULT_SENSORS };
  });
  return s;
}

function buildInitialAnalysis() {
  const a = {};
  Object.keys(MACHINES).forEach((id) => {
    a[id] = {
      status: 'normal',
      issueType: null,
      explanation: 'Awaiting sensor data...',
      recommendedAction: '—',
      confidence: 0,
      timestamp: null,
    };
  });
  return a;
}

// ─── App Component ────────────────────────────────────────────────────────────
export default function App() {
  const [activeMachine,  setActiveMachine]  = useState('machine1');
  const [sensorValues,   setSensorValues]   = useState(buildInitialSensors);
  const [sensorHistory,  setSensorHistory]  = useState(buildInitialHistory);
  const [aiAnalysis,     setAiAnalysis]     = useState(buildInitialAnalysis);
  const [isAutoSim,      setIsAutoSim]      = useState({ machine1: false, machine2: false, machine3: false });
  const [notifications,  setNotifications]  = useState([]);
  const [workOrders,     setWorkOrders]     = useState([]);
  const [eventLog,       setEventLog]       = useState([]);
  const [connected,      setConnected]      = useState(false);
  const [demoMode,       setDemoMode]       = useState(true);

  const autoSimRefs = useRef({});

  // ─── Socket.IO ──────────────────────────────────────────────────────────────
  useEffect(() => {
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('connection-status', (data) => {
      setConnected(true);
      setDemoMode(data.mode === 'demo');
    });

    socket.on('sensor-update', ({ machineId, sensors, timestamp }) => {
      if (!sensors) return;
      setSensorHistory((prev) => {
        const next = { ...prev };
        const mh = { ...next[machineId] };
        Object.keys(sensors).forEach((key) => {
          const arr = [...(mh[key] || []), sensors[key]];
          mh[key] = arr.slice(-MAX_HISTORY);
        });
        mh.timestamps = [...(mh.timestamps || []), timestamp].slice(-MAX_HISTORY);
        next[machineId] = mh;
        return next;
      });
    });

    socket.on('ai-analysis', ({ machineId, ...analysis }) => {
      setAiAnalysis((prev) => ({ ...prev, [machineId]: analysis }));
    });

    socket.on('maintenance-created', (data) => {
      if (data.notificationId) {
        setNotifications((prev) => [data, ...prev].slice(0, 50));
      }
      if (data.workOrderId) {
        setWorkOrders((prev) => [data, ...prev].slice(0, 50));
      }
      // Fire n8n webhook directly from the browser.
      // The browser is NOT behind the server-side Socket Firewall, so this works.
      triggerN8nWebhook(data);
    });

    socket.on('event-log', (entry) => {
      setEventLog((prev) => [entry, ...prev].slice(0, 50));
    });

    return () => socket.removeAllListeners();
  }, []);

  // ─── Send Sensor Data ────────────────────────────────────────────────────────
  const sendSensorData = useCallback(async (machineId, sensors) => {
    try {
      await axios.post('/api/sensor-data', {
        machineId,
        sensors,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.warn('[App] Failed to send sensor data:', err.message);
    }
  }, []);

  // ─── Manual Slider Change ────────────────────────────────────────────────────
  const handleSensorChange = useCallback((sensor, value) => {
    setSensorValues((prev) => {
      const updated = { ...prev, [activeMachine]: { ...prev[activeMachine], [sensor]: value } };
      sendSensorData(activeMachine, updated[activeMachine]);
      return updated;
    });
  }, [activeMachine, sendSensorData]);

  // ─── Scenario Injection ──────────────────────────────────────────────────────
  const handleScenario = useCallback((scenario) => {
    const overrides = {
      bearingFailure: { vibration: 0.92, temperature: 82, motorCurrent: 9.8 },
      overheating:    { temperature: 91 },
      pressureLeak:   { pressure: 15, humidity: 88 },
      reset:          { ...DEFAULT_SENSORS },
    };
    const patch = overrides[scenario];
    if (!patch) return;

    setSensorValues((prev) => {
      const updated = { ...prev, [activeMachine]: { ...prev[activeMachine], ...patch } };
      sendSensorData(activeMachine, updated[activeMachine]);
      return updated;
    });
  }, [activeMachine, sendSensorData]);

  // ─── Auto-Simulation ─────────────────────────────────────────────────────────
  const toggleAutoSim = useCallback((machineId) => {
    setIsAutoSim((prev) => {
      const next = { ...prev, [machineId]: !prev[machineId] };

      if (autoSimRefs.current[machineId]) {
        clearInterval(autoSimRefs.current[machineId]);
        delete autoSimRefs.current[machineId];
      }

      if (next[machineId]) {
        autoSimRefs.current[machineId] = setInterval(() => {
          setSensorValues((vals) => {
            const cur = vals[machineId];
            const drift = (v, d, min, max) => Math.min(max, Math.max(min, v + (Math.random() - 0.5) * d));
            const updated = {
              ...vals,
              [machineId]: {
                temperature:  drift(cur.temperature,  2,    20,  100),
                vibration:    drift(cur.vibration,    0.02, 0,   1.0),
                pressure:     drift(cur.pressure,     1,    0,   60),
                humidity:     drift(cur.humidity,     1,    0,   100),
                motorCurrent: drift(cur.motorCurrent, 0.1,  0,   12),
              },
            };
            sendSensorData(machineId, updated[machineId]);
            return updated;
          });
        }, AUTO_SIM_INTERVAL);
      }

      return next;
    });
  }, [sendSensorData]);

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => Object.values(autoSimRefs.current).forEach(clearInterval);
  }, []);

  // ─── Render ───────────────────────────────────────────────────────────────────
  const currentSensors = sensorValues[activeMachine];
  const currentHistory = sensorHistory[activeMachine];
  const currentAnalysis = aiAnalysis[activeMachine];
  const machineStatuses = Object.fromEntries(
    Object.keys(MACHINES).map((id) => [id, aiAnalysis[id]?.status || 'normal'])
  );

  return (
    <div className="app">
      <Header connected={connected} demoMode={demoMode} />


      <div className="app-body">
        <MachineSelector
          machines={MACHINES}
          activeMachine={activeMachine}
          onSelect={setActiveMachine}
          statuses={machineStatuses}
        />

        <div className="main-grid">
          {/* Left column: controls + AI panel */}
          <div className="left-col">
            <SensorControlPanel
              sensors={currentSensors}
              machineId={activeMachine}
              machineName={MACHINES[activeMachine].name}
              isAutoSim={isAutoSim[activeMachine]}
              onSensorChange={handleSensorChange}
              onScenario={handleScenario}
              onToggleAutoSim={() => toggleAutoSim(activeMachine)}
            />
            <AIAgentPanel analysis={currentAnalysis} machineId={activeMachine} />
          </div>

          {/* Right column: charts + S4 + log */}
          <div className="right-col">
            <SensorChart history={currentHistory} sensors={currentSensors} />
            <S4HanaPanel notifications={notifications} workOrders={workOrders} />
            <EventLogPanel events={eventLog} />
          </div>
        </div>
      </div>
      <footer className="app-footer">
        <span>Demo by <strong>Cláudia Carabineiro Rosalino</strong> · Solution Advisor @ SAP</span>
      </footer>
    </div>
  );
}
