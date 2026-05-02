import React from 'react';

const STATUS_LABELS = {
  normal:   '✅ NORMAL',
  warning:  '⚠️  WARNING',
  critical: '🔴 CRITICAL',
};

const CONFIDENCE_COLORS = {
  normal:   '#36a41d',
  warning:  '#e07b00',
  critical: '#e02020',
};

const ISSUE_ICONS = {
  BEARING_FAILURE: '⚙️',
  OVERHEATING:     '🌡',
  HIGH_TEMPERATURE:'🌡',
  PRESSURE_LEAK:   '💨',
  LOW_PRESSURE:    '💨',
};

function formatTime(ts) {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleTimeString();
  } catch {
    return ts;
  }
}

export default function AIAgentPanel({ analysis, machineId }) {
  if (!analysis) return null;

  const { status = 'normal', issueType, explanation, recommendedAction, confidence, timestamp } = analysis;
  const color  = CONFIDENCE_COLORS[status] || '#36a41d';
  const pct    = Math.round((confidence || 0) * 100);
  const icon   = issueType ? (ISSUE_ICONS[issueType] || '🤖') : '🤖';

  return (
    <div className="card ai-panel">
      <div className="card-header">
        <span className="card-title">🤖 AI Agent — Anomaly Detection</span>
        {analysis.llmEnriched && (
          <span style={{ fontSize: '10px', color: '#7CBFFF', background: 'rgba(0,112,242,0.12)', padding: '2px 7px', borderRadius: 4 }}>LLM Enhanced</span>
        )}
      </div>
      <div className="card-body">
        <div className="status-row">
          <span className={`status-badge ${status}`}>{STATUS_LABELS[status]}</span>
          {issueType && (
            <span className="issue-type">{icon} {issueType.replace(/_/g, ' ')}</span>
          )}
        </div>

        <div className="confidence-row">
          <span className="confidence-label">Confidence</span>
          <div className="confidence-bar-track">
            <div
              className="confidence-bar-fill"
              style={{ width: `${pct}%`, background: color }}
            />
          </div>
          <span className="confidence-pct" style={{ color }}>{pct}%</span>
        </div>

        <div className="explanation-box">
          <div className="explanation-text">{explanation || 'Awaiting sensor data…'}</div>
        </div>

        {recommendedAction && recommendedAction !== '—' && (
          <div className="action-row">
            <span className="action-icon">🔧</span>
            <span className="action-text">{recommendedAction}</span>
          </div>
        )}

        <div className="ai-timestamp">Last analysis: {formatTime(timestamp)}</div>
      </div>
    </div>
  );
}
