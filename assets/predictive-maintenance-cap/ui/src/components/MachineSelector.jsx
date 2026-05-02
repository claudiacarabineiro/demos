import React from 'react';

const STATUS_COLORS = {
  normal:   '#36a41d',
  warning:  '#e07b00',
  critical: '#e02020',
};

const STATUS_LABELS = {
  normal:   'Normal',
  warning:  'Warning',
  critical: 'Critical',
};

export default function MachineSelector({ machines, activeMachine, onSelect, statuses }) {
  return (
    <div className="machine-selector">
      {Object.entries(machines).map(([id, { name, location }]) => {
        const status = statuses[id] || 'normal';
        return (
          <div
            key={id}
            className={`machine-tab ${activeMachine === id ? 'active' : ''}`}
            onClick={() => onSelect(id)}
          >
            <div className="tab-name">{name}</div>
            <div className="tab-location">{location}</div>
            <div className="tab-status">
              <span className="conn-dot" style={{ background: STATUS_COLORS[status], boxShadow: status !== 'normal' ? `0 0 5px ${STATUS_COLORS[status]}` : 'none' }} />
              <span style={{ color: STATUS_COLORS[status], fontWeight: 600, fontSize: '11px' }}>
                {STATUS_LABELS[status]}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
