import React from 'react';

export default function Header({ connected, demoMode }) {
  return (
    <header className="shell-bar">
      {/* Left: SAP logo + app name */}
      <div className="shell-bar-logo">
        <div className="sap-logo-box">
          <img
            src="https://uxwing.com/wp-content/themes/uxwing/download/brands-and-social-media/sap-icon.png"
            alt="SAP"
            style={{ width: 32, height: 32, display: 'block', objectFit: 'contain' }}
          />
        </div>
        <div className="shell-bar-separator" />
        <div className="shell-bar-app-name">
          <span className="shell-bar-title">Predictive Maintenance AI</span>
          <span className="shell-bar-subtitle">SAP S/4HANA · Event-Driven · Multi-Sensor</span>
        </div>
      </div>

      {/* Right: status badges */}
      <div className="shell-bar-actions">
        {demoMode && <span className="sap-badge sap-badge-info">Demo Mode</span>}
        <span className={`sap-badge ${connected ? 'sap-badge-positive' : 'sap-badge-negative'}`}>
          <span className={`conn-dot ${connected ? 'on' : 'off'}`} />
          {connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>
    </header>
  );
}
