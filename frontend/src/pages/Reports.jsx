/**
 * @file Reports.jsx
 * @description Admin-only reports hub — GET /api/reports/:type and CSV/PDF export.
 *
 * RBAC: Navigate away if !can(role, 'reports', 'view'); export buttons need reports.export.
 * ReportPreview renders typed layouts (inventory, inspections, compliance, maintenance).
 */

import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { can } from '../utils/permissions';
import ReportPreview from '../components/ReportPreview';

const REPORT_TYPES = [
  { id: 'inventory', label: 'Inventory Report' },
  { id: 'inspections', label: 'Inspection Report' },
  { id: 'compliance', label: 'Compliance Report' },
  { id: 'maintenance', label: 'Maintenance Report' },
];

export default function Reports() {
  const { user } = useAuth();

  if (!can(user?.role, 'reports', 'view')) {
    return <Navigate to="/" replace />;
  }

  const [activeReport, setActiveReport] = useState('inventory');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [period, setPeriod] = useState('');
  const [exportError, setExportError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        const result = await api.getReport(activeReport, period || undefined);
        setData(result);
      } catch (err) {
        setData(null);
        setLoadError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [activeReport, period]);

  const handleExport = async (format) => {
    setExportError('');
    try {
      await api.exportReport(activeReport, format);
    } catch (err) {
      setExportError(err.message);
    }
  };

  const activeLabel = REPORT_TYPES.find((r) => r.id === activeReport)?.label;

  return (
    <>
      <div className="page-header">
        <h2>Reports & Analytics</h2>
        <p>Readable summaries, charts, and tables — export to PDF or CSV when needed</p>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {REPORT_TYPES.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`btn ${activeReport === r.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveReport(r.id)}
          >
            {r.label}
          </button>
        ))}
      </div>

      {activeReport === 'inventory' && (
        <div style={{ marginBottom: '1rem' }}>
          <label className="form-group" style={{ marginBottom: 0 }}>
            <span style={{ marginRight: '0.5rem', fontWeight: 600 }}>Time period</span>
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="">All time summary</option>
              <option value="daily">Daily</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </label>
        </div>
      )}

      {can(user?.role, 'reports', 'export') && (
        <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleExport('csv')}>
            Export CSV
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleExport('pdf')}>
            Export PDF
          </button>
        </div>
      )}
      {exportError && <div className="alert alert-error">{exportError}</div>}

      <div className="card report-preview-card">
        <h3 style={{ marginBottom: '1.25rem', color: 'var(--navy)' }}>{activeLabel}</h3>
        {loading ? (
          <p>Loading report...</p>
        ) : loadError ? (
          <div className="alert alert-error">{loadError}</div>
        ) : (
          <ReportPreview type={activeReport} data={data} />
        )}
      </div>
    </>
  );
}
