import React from 'react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';

const SENSOR_DEFS = [
  { key: 'temperature',  label: 'Temperature',   unit: '°C',  domain: [20, 100], warnAt: 75,  critAt: 85,  inverse: false, color: '#FF6B35' },
  { key: 'vibration',    label: 'Vibration',     unit: 'g',   domain: [0, 1.0],  warnAt: 0.7, critAt: 0.85,inverse: false, color: '#A78BFA' },
  { key: 'pressure',     label: 'Pressure',      unit: ' PSI',domain: [0, 60],   warnAt: 30,  critAt: 20,  inverse: true,  color: '#38BDF8' },
  { key: 'humidity',     label: 'Humidity',      unit: '%',   domain: [0, 100],  warnAt: 75,  critAt: 85,  inverse: false, color: '#34D399' },
  { key: 'motorCurrent', label: 'Motor Current', unit: ' A',  domain: [0, 12],   warnAt: 8.5, critAt: 9.5, inverse: false, color: '#FBBF24' },
];

function getSensorStatus(value, def) {
  if (def.inverse) {
    if (value <= def.critAt) return 'critical';
    if (value <= def.warnAt) return 'warning';
    return 'normal';
  }
  if (value >= def.critAt) return 'critical';
  if (value >= def.warnAt) return 'warning';
  return 'normal';
}

const STATUS_COLORS = { normal: '#36a41d', warning: '#e07b00', critical: '#e02020' };

function MiniChart({ def, history, currentValue }) {
  const values  = history[def.key] || [];
  const data    = values.map((v, i) => ({ i, v }));
  const status  = getSensorStatus(currentValue, def);
  const color   = STATUS_COLORS[status];
  const display = def.key === 'vibration'
    ? (currentValue || 0).toFixed(2)
    : def.key === 'motorCurrent' ? (currentValue || 0).toFixed(1)
    : (currentValue || 0).toFixed(1);

  return (
    <div className="card chart-card">
      <div className="card-body">
        <div className="chart-title">
          <span>{def.label}</span>
          <span className="chart-current" style={{ color }}>{display}{def.unit}</span>
        </div>
        <ResponsiveContainer width="100%" height={70}>
          <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`grad-${def.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis dataKey="i" hide />
            <YAxis domain={def.domain} hide />
            <Tooltip
              contentStyle={{ background: '#1a1d24', border: '1px solid #2d3340', borderRadius: 6, fontSize: 11 }}
              labelStyle={{ display: 'none' }}
              formatter={(v) => [`${Number(v).toFixed(2)}${def.unit}`, def.label]}
            />
            {/* Warning reference line */}
            <ReferenceLine
              y={def.warnAt}
              stroke="#e07b00"
              strokeDasharray="3 3"
              strokeWidth={1}
              strokeOpacity={0.5}
            />
            {/* Critical reference line */}
            <ReferenceLine
              y={def.critAt}
              stroke="#e02020"
              strokeDasharray="3 3"
              strokeWidth={1}
              strokeOpacity={0.5}
            />
            <Area
              type="monotone"
              dataKey="v"
              stroke={color}
              strokeWidth={1.5}
              fill={`url(#grad-${def.key})`}
              isAnimationActive={false}
              dot={false}
              activeDot={{ r: 3, fill: color }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function SensorChart({ history, sensors }) {
  return (
    <div className="card">
      <div className="card-header">
        <span className="card-title">📈 Real-Time Sensor Charts <span style={{ fontSize: '10px', color: '#505a6b', fontWeight: 400 }}>(last 20 readings)</span></span>
      </div>
      <div className="card-body">
        <div className="charts-grid">
          {SENSOR_DEFS.map((def) => (
            <MiniChart
              key={def.key}
              def={def}
              history={history}
              currentValue={sensors?.[def.key] || 0}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
