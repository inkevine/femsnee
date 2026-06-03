/**
 * @file MiniCharts.jsx
 * @description Lightweight CSS-only charts for Dashboard and Reports (no chart library).
 *
 * Exports BarChart, PieChart, DonutStat, and formatLabel() for human-readable keys.
 * Colors map extinguisher/inspection statuses to brand palette via STATUS_COLORS.
 */

/** Lightweight CSS charts — no chart library */

const STATUS_COLORS = {
  active: '#27ae60',
  inactive: '#95a5a6',
  expired: '#e74c3c',
  maintenance: '#3498db',
  pending: '#e67e22',
  completed: '#27ae60',
  overdue: '#c0392b',
  cancelled: '#7f8c8d',
};

const PIE_FALLBACK = ['#e67e22', '#27ae60', '#c0392b', '#3498db', '#9b59b6', '#1abc9c'];

/** snake_case API keys → Title Case labels for legends */
export function formatLabel(key) {
  return String(key).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getColor(key, index) {
  return STATUS_COLORS[key] || PIE_FALLBACK[index % PIE_FALLBACK.length];
}

/**
 * Horizontal bar chart — values normalized to max entry in data object.
 * @param {{ title?: string, data?: Record<string, number>, emptyMessage?: string }} props
 */
export function BarChart({ title, data, emptyMessage = 'No data' }) {
  const entries = Object.entries(data || {}).filter(([, v]) => Number(v) > 0);
  const max = Math.max(...entries.map(([, v]) => Number(v)), 1);

  if (!entries.length) {
    return (
      <div className="chart-card">
        {title && <h4 className="chart-title">{title}</h4>}
        <p className="chart-empty">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="chart-card">
      {title && <h4 className="chart-title">{title}</h4>}
      <div className="bar-chart">
        {entries.map(([key, value]) => {
          const pct = Math.round((Number(value) / max) * 100);
          const color = getColor(key, 0);
          return (
            <div key={key} className="bar-row">
              <span className="bar-label">{formatLabel(key)}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
              </div>
              <span className="bar-value">{value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Build conic-gradient stops for pie slices proportional to values */
function buildPieGradient(entries, total) {
  let deg = 0;
  return entries
    .map(([key, value], i) => {
      const slice = (Number(value) / total) * 360;
      const start = deg;
      deg += slice;
      return `${getColor(key, i)} ${start}deg ${deg}deg`;
    })
    .join(', ');
}

/**
 * Pie chart using CSS conic-gradient + legend list.
 * @param {{ title?: string, data?: Record<string, number>, emptyMessage?: string }} props
 */
export function PieChart({ title, data, emptyMessage = 'No data' }) {
  const entries = Object.entries(data || {}).filter(([, v]) => Number(v) > 0);
  const total = entries.reduce((sum, [, v]) => sum + Number(v), 0);

  if (!entries.length || total === 0) {
    return (
      <div className="chart-card">
        {title && <h4 className="chart-title">{title}</h4>}
        <p className="chart-empty">{emptyMessage}</p>
      </div>
    );
  }

  const gradient = buildPieGradient(entries, total);

  return (
    <div className="chart-card">
      {title && <h4 className="chart-title">{title}</h4>}
      <div className="pie-chart-layout">
        <div
          className="pie-chart"
          style={{ background: `conic-gradient(${gradient})` }}
          aria-hidden
        >
          <div className="pie-chart-center">
            <strong>{total}</strong>
            <span>total</span>
          </div>
        </div>
        <ul className="pie-legend">
          {entries.map(([key, value], i) => {
            const pct = Math.round((Number(value) / total) * 100);
            return (
              <li key={key} className="pie-legend-item">
                <span className="pie-swatch" style={{ background: getColor(key, i) }} />
                <span className="pie-legend-label">{formatLabel(key)}</span>
                <span className="pie-legend-value">
                  {value} <span className="pie-legend-pct">({pct}%)</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Single-metric donut used on dashboard stat highlights */
export function DonutStat({ label, value, total, color = '#e67e22' }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const deg = (pct / 100) * 360;

  return (
    <div className="donut-stat">
      <div
        className="donut-ring"
        style={{
          background: `conic-gradient(${color} 0deg ${deg}deg, #fdebd0 ${deg}deg 360deg)`,
        }}
      >
        <div className="donut-hole">
          <strong>{pct}%</strong>
        </div>
      </div>
      <p className="donut-label">{label}</p>
      <p className="donut-sub">{value} of {total}</p>
    </div>
  );
}
