import React from 'react';

const SENSOR_CONFIG = [
  { key: 'temperature',  label: 'Temperature',   unit: '°C',  min: 20,  max: 100,  step: 0.5,  warnAt: 75,  critAt: 85,  inverse: false },
  { key: 'vibration',    label: 'Vibration',     unit: 'g',   min: 0,   max: 1.0,  step: 0.01, warnAt: 0.7, critAt: 0.85,inverse: false },
  { key: 'pressure',     label: 'Pressure',      unit: ' PSI',min: 0,   max: 60,   step: 0.5,  warnAt: 30,  critAt: 20,  inverse: true  },
  { key: 'humidity',     label: 'Humidity',      unit: '%',   min: 0,   max: 100,  step: 0.5,  warnAt: 75,  critAt: 85,  inverse: false },
  { key: 'motorCurrent', label: 'Motor Current', unit: ' A',  min: 0,   max: 12,   step: 0.1,  warnAt: 8.5, critAt: 9.5, inverse: false },
];

function getSensorStatus(key, value, config) {
  const { warnAt, critAt, inverse } = config;
  if (!inverse) {
    if (value >= critAt) return 'critical';
    if (value >= warnAt) return 'warning';
    return 'normal';
  } else {
    if (value <= critAt) return 'critical';
    if (value <= warnAt) return 'warning';
    return 'normal';
  }
}

export default function SensorControlPanel({
  sensors, machineId, machineName, isAutoSim,
  onSensorChange, onScenario, onToggleAutoSim,
}) {
  return (
    <div className="card sensor-control-panel">
      <div className="card-header">
        <span className="card-title">🎛 Sensor Controls — {machineName}</span>
      </div>
      <div className="card-body">
        {/* Auto-sim toggle */}
        <div className="autosim-row">
          <button
            className={`toggle-btn ${isAutoSim ? 'active' : ''}`}
            onClick={onToggleAutoSim}
          >
            {isAutoSim ? '⏸ Stop Auto-Sim' : '▶ Auto-Simulate'}
          </button>
          {isAutoSim && (
            <span style={{ fontSize: '11px', color: '#36a41d' }}>● Simulating live sensor drift…</span>
          )}
        </div>

        {/* Sensor sliders */}
        <div className="sensor-rows">
          {SENSOR_CONFIG.map((cfg) => {
            const value = sensors[cfg.key] ?? 0;
            const status = getSensorStatus(cfg.key, value, cfg);
            const displayVal = cfg.key === 'vibration'
              ? value.toFixed(2)
              : cfg.step < 1 ? value.toFixed(1) : Math.round(value);

            return (
              <div key={cfg.key} className="sensor-row">
                <div className="sensor-label-row">
                  <span className="sensor-name">{cfg.label}</span>
                  <span className={`sensor-value ${status}`}>
                    {displayVal}{cfg.unit}
                  </span>
                </div>
                <input
                  type="range"
                  className={`sensor-slider ${status}`}
                  min={cfg.min}
                  max={cfg.max}
                  step={cfg.step}
                  value={value}
                  onChange={(e) => onSensorChange(cfg.key, parseFloat(e.target.value))}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#505a6b', marginTop: '1px' }}>
                  <span>{cfg.min}{cfg.unit}</span>
                  <span>{cfg.max}{cfg.unit}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Scenario buttons */}
        <div style={{ fontSize: '11px', color: '#8892a4', marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Inject Scenario</div>
        <div className="scenario-buttons">
          <button className="scenario-btn bearing"  onClick={() => onScenario('bearingFailure')}>⚡ Bearing Failure</button>
          <button className="scenario-btn overheat" onClick={() => onScenario('overheating')}>🌡 Overheating</button>
          <button className="scenario-btn pressure" onClick={() => onScenario('pressureLeak')}>💨 Pressure Leak</button>
          <button className="scenario-btn reset"    onClick={() => onScenario('reset')}>↺ Reset Normal</button>
        </div>
      </div>
    </div>
  );
}
