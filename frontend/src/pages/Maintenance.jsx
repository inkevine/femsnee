/**
 * @file Maintenance.jsx
 * @description Maintenance log listing and create form (admin + inspector RBAC).
 *
 * - Route guard: Navigate to / if role lacks maintenance.list.
 * - GET /api/maintenance for table; POST /api/maintenance from modal form.
 * - create button gated by can(role, 'maintenance', 'create').
 */

import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { can } from '../utils/permissions';
import { Navigate } from 'react-router-dom';

export default function Maintenance() {
  const { user } = useAuth();
  const role = user?.role;

  if (!can(role, 'maintenance', 'list')) {
    return <Navigate to="/" replace />;
  }

  const [logs, setLogs] = useState([]);
  const [extinguishers, setExtinguishers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    extinguisherId: '',
    actionTaken: '',
    maintenanceDate: '',
    issuesIdentified: '',
    notes: '',
  });
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [maint, ext] = await Promise.all([
        api.getMaintenance(),
        api.getExtinguishers({ page: 1, limit: 100 }),
      ]);
      setLogs(Array.isArray(maint) ? maint : maint.items || []);
      setExtinguishers(ext.items || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.logMaintenance({
        extinguisherId: parseInt(form.extinguisherId, 10),
        actionTaken: form.actionTaken,
        maintenanceDate: form.maintenanceDate,
        issuesIdentified: form.issuesIdentified,
        notes: form.notes,
      });
      setShowForm(false);
      setForm({ extinguisherId: '', actionTaken: '', maintenanceDate: '', issuesIdentified: '', notes: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <h2>Maintenance</h2>
          <p>Record maintenance activities and issues</p>
        </div>
        {can(role, 'maintenance', 'create') && (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
            Log Maintenance
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Serial</th>
                <th>Action</th>
                <th>Date</th>
                <th>Inspector</th>
                <th>Issues</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((m) => (
                <tr key={m.id}>
                  <td>{m.serialNumber}</td>
                  <td>{m.actionTaken}</td>
                  <td>{m.maintenanceDate?.slice?.(0, 10) || m.maintenanceDate}</td>
                  <td>{m.inspectorName}</td>
                  <td>{m.issuesIdentified || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Log Maintenance</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Fire Extinguisher</label>
                <select value={form.extinguisherId} onChange={(e) => setForm({ ...form, extinguisherId: e.target.value })} required>
                  <option value="">Select...</option>
                  {extinguishers.map((e) => (
                    <option key={e.id} value={e.id}>{e.serialNumber}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Action Taken</label>
                <input value={form.actionTaken} onChange={(e) => setForm({ ...form, actionTaken: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Maintenance Date</label>
                <input type="date" value={form.maintenanceDate} onChange={(e) => setForm({ ...form, maintenanceDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Issues Identified</label>
                <textarea value={form.issuesIdentified} onChange={(e) => setForm({ ...form, issuesIdentified: e.target.value })} rows={2} />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
