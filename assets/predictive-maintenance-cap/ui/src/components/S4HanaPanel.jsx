import React from 'react';

function formatTime(ts) {
  if (!ts) return '—';
  try { return new Date(ts).toLocaleTimeString(); } catch { return ts; }
}

const MACHINE_LABELS = {
  machine1: 'CNC-1',
  machine2: 'Press-2',
  machine3: 'Robot-3',
};

export default function S4HanaPanel({ notifications, workOrders }) {
  return (
    <div className="card s4-panel">
      <div className="card-header">
        <span className="card-title">🏢 SAP S/4HANA Plant Maintenance</span>
        <span style={{ fontSize: '11px', color: '#505a6b' }}>
          {notifications.length} notifications · {workOrders.length} work orders
        </span>
      </div>
      <div className="card-body">
        <div className="s4-grid">
          {/* Maintenance Notifications */}
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#8892a4', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
              Maintenance Notifications
            </div>
            <div className="s4-table-wrap">
              {notifications.length === 0 ? (
                <div className="s4-empty">No notifications yet.<br />Trigger an anomaly scenario to create one.</div>
              ) : (
                <table className="s4-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Machine</th>
                      <th>Issue</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notifications.slice(0, 10).map((n, idx) => (
                      <tr key={n.notificationId || idx} className={idx === 0 ? 'new-row' : ''}>
                        <td><span className="id-chip">{n.notificationId}</span></td>
                        <td>{MACHINE_LABELS[n.machineId] || n.machineId}</td>
                        <td style={{ fontSize: '11px' }}>{(n.issueType || '').replace(/_/g, ' ')}</td>
                        <td>
                          <span style={{ color: '#36a41d', fontSize: '10px', fontWeight: 600 }}>OPEN</span>
                        </td>
                        <td style={{ color: '#8892a4' }}>{formatTime(n.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Work Orders */}
          <div>
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#8892a4', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
              Maintenance Work Orders
            </div>
            <div className="s4-table-wrap">
              {workOrders.length === 0 ? (
                <div className="s4-empty">No work orders yet.<br />Work orders auto-created after notifications.</div>
              ) : (
                <table className="s4-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Machine</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {workOrders.slice(0, 10).map((w, idx) => (
                      <tr key={w.workOrderId || idx} className={idx === 0 ? 'new-row' : ''}>
                        <td><span className="id-chip">{w.workOrderId}</span></td>
                        <td>{MACHINE_LABELS[w.machineId] || w.machineId}</td>
                        <td>
                          <span className={w.status === 'critical' ? 'priority-high' : 'priority-medium'}>
                            {w.status === 'critical' ? 'HIGH' : 'MEDIUM'}
                          </span>
                        </td>
                        <td>
                          <span style={{ color: '#0070F2', fontSize: '10px', fontWeight: 600 }}>CREATED</span>
                        </td>
                        <td style={{ color: '#8892a4' }}>{formatTime(w.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
