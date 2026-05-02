import React, { useRef, useEffect } from 'react';

function formatTime(ts) {
  if (!ts) return '';
  try { return new Date(ts).toLocaleTimeString(); } catch { return ts; }
}

const MACHINE_LABELS = {
  machine1: 'CNC-1',
  machine2: 'Press-2',
  machine3: 'Robot-3',
};

const TYPE_ICONS = {
  ANOMALY_DETECTED:    '⚠️',
  MAINTENANCE_CREATED: '📋',
  S4_ERROR:            '❌',
  SENSOR_UPDATE:       '📡',
};

export default function EventLogPanel({ events }) {
  const scrollRef = useRef(null);

  // Auto-scroll on new events
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [events.length]);

  return (
    <div className="card event-log-panel">
      <div className="card-header">
        <span className="card-title">📋 Event Log</span>
        <span style={{ fontSize: '11px', color: '#505a6b' }}>{events.length} events</span>
      </div>
      <div className="card-body" style={{ padding: '8px 16px' }}>
        {events.length === 0 ? (
          <div className="event-empty">No events yet. Start the simulation to see the event chain.</div>
        ) : (
          <div className="event-log-scroll" ref={scrollRef}>
            {events.map((e, idx) => (
              <div key={idx} className="event-entry">
                <span className="event-time">{formatTime(e.timestamp)}</span>
                <span className={`event-type-badge ${e.type}`}>
                  {TYPE_ICONS[e.type] || ''} {(e.type || '').replace(/_/g, ' ')}
                </span>
                {e.machineId && (
                  <span className="event-machine">{MACHINE_LABELS[e.machineId] || e.machineId}</span>
                )}
                <span className="event-message">{e.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
