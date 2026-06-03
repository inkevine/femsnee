/**
 * @file Inspections.jsx
 * @description Inspection scheduling and completion workflow.
 *
 * RBAC:
 * - schedule: user, admin — schedule modal + extinguisher picker
 * - complete: admin, inspector — complete pending/overdue rows
 * - list: all three roles (server may scope rows by role)
 *
 * API: GET /inspections, POST schedule, PUT /:id/complete.
 * Scheduling triggers email + in-app notifications (see success message).
 */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { can } from '../utils/permissions';

export default function Inspections() {
  const { user } = useAuth();
  const role = user?.role;

  const [inspections, setInspections] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [extinguishers, setExtinguishers] = useState([]);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [showSchedule, setShowSchedule] = useState(false);
  const [showComplete, setShowComplete] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({
    extinguisherId: '',
    inspectionDate: '',
    inspectionTime: '09:00',
    assignedInspectorId: '',
  });
  const [inspectors, setInspectors] = useState([]);
  const [completeForm, setCompleteForm] = useState({ result: 'pass', findings: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);

  /** Paginated inspection list with optional status filter */
  const loadInspections = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getInspections({ page, limit: 10, status: statusFilter });
      setInspections(data.items || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  const loadExtinguishers = async () => {
    if (!can(role, 'inspections', 'schedule')) return;
    try {
      const data = await api.getExtinguishers({ page: 1, limit: 100 });
      setExtinguishers(data.items || []);
    } catch {
      /* ignore */
    }
  };

  /** Admin-only: populate assign-inspector dropdown from active inspectors */
  const loadInspectors = async () => {
    if (role !== 'admin') return;
    try {
      const users = await api.getUsers();
      setInspectors((users || []).filter((u) => u.role === 'inspector' && u.isActive));
    } catch {
      setInspectors([]);
    }
  };

  useEffect(() => {
    loadInspections();
  }, [loadInspections]);

  useEffect(() => {
    loadExtinguishers();
    loadInspectors();
  }, [role]);

  /** POST /inspections — optional assignedInspectorId notifies one inspector vs all */
  const handleSchedule = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const body = {
        extinguisherId: parseInt(scheduleForm.extinguisherId, 10),
        inspectionDate: scheduleForm.inspectionDate,
        inspectionTime: scheduleForm.inspectionTime,
      };
      if (scheduleForm.assignedInspectorId) {
        body.assignedInspectorId = parseInt(scheduleForm.assignedInspectorId, 10);
      }
      await api.scheduleInspection(body);
      setShowSchedule(false);
      setScheduleForm({
        extinguisherId: '',
        inspectionDate: '',
        inspectionTime: '09:00',
        assignedInspectorId: '',
      });
      setSuccess(
        'Inspection scheduled. Relevant personnel have been notified by email and in-app alerts.'
      );
      loadInspections();
    } catch (err) {
      setError(err.message);
    }
  };

  /** PUT /inspections/:id/complete — inspector/admin records pass/fail + findings */
  const handleComplete = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.completeInspection(showComplete, completeForm);
      setShowComplete(null);
      loadInspections();
    } catch (err) {
      setError(err.message);
    }
  };

  const subtitle =
    role === 'user'
      ? 'Your scheduled inspections and history'
      : role === 'inspector'
        ? 'Conduct inspections and log results'
        : 'All inspections across the system';

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div>
          <h2>Inspections</h2>
          <p>{subtitle}</p>
        </div>
        {can(role, 'inspections', 'schedule') && (
          <button type="button" className="btn btn-primary" onClick={() => setShowSchedule(true)}>
            Schedule Inspection
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="form-group" style={{ marginBottom: 0, maxWidth: 200 }}>
          <label>Filter by status</label>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p>Loading...</p>
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Serial</th>
                    <th>Location</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th>Result</th>
                    {can(role, 'inspections', 'complete') && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {inspections.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', color: 'var(--color-muted)' }}>
                        No inspections found
                      </td>
                    </tr>
                  ) : (
                    inspections.map((i) => (
                      <tr key={i.id}>
                        <td>{i.serialNumber}</td>
                        <td>{i.location}</td>
                        <td>{i.inspectionDate?.slice?.(0, 10) || i.inspectionDate}</td>
                        <td>{i.inspectionTime}</td>
                        <td>
                          <span className={`badge badge-${i.status === 'completed' ? 'active' : 'pending'}`}>
                            {i.status}
                          </span>
                        </td>
                        <td>{i.result || '—'}</td>
                        {can(role, 'inspections', 'complete') && (
                          <td>
                            {['pending', 'overdue'].includes(i.status) && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => setShowComplete(i.id)}
                              >
                                Complete
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                <button type="button" className="btn btn-secondary btn-sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {showSchedule && (
        <div className="modal-overlay" onClick={() => setShowSchedule(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Schedule Inspection</h3>
            <form onSubmit={handleSchedule}>
              <div className="form-group">
                <label>Fire Extinguisher</label>
                <select
                  value={scheduleForm.extinguisherId}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, extinguisherId: e.target.value })}
                  required
                >
                  <option value="">Select...</option>
                  {extinguishers.map((e) => (
                    <option key={e.id} value={e.id}>{e.serialNumber} — {e.location}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Inspection Date</label>
                <input type="date" value={scheduleForm.inspectionDate} onChange={(e) => setScheduleForm({ ...scheduleForm, inspectionDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Inspection Time</label>
                <input type="time" value={scheduleForm.inspectionTime} onChange={(e) => setScheduleForm({ ...scheduleForm, inspectionTime: e.target.value })} required />
              </div>
              {role === 'admin' && (
                <div className="form-group">
                  <label>Assign inspector (optional)</label>
                  <select
                    value={scheduleForm.assignedInspectorId}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, assignedInspectorId: e.target.value })}
                  >
                    <option value="">Notify all active inspectors</option>
                    {inspectors.map((insp) => (
                      <option key={insp.id} value={insp.id}>
                        {insp.firstName} {insp.lastName} ({insp.email})
                      </option>
                    ))}
                  </select>
                  <small className="form-hint">
                    If none selected, all inspectors receive the notification and email.
                  </small>
                </div>
              )}
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowSchedule(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showComplete && (
        <div className="modal-overlay" onClick={() => setShowComplete(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Complete Inspection</h3>
            <form onSubmit={handleComplete}>
              <div className="form-group">
                <label>Result</label>
                <select value={completeForm.result} onChange={(e) => setCompleteForm({ ...completeForm, result: e.target.value })}>
                  <option value="pass">Pass</option>
                  <option value="fail">Fail</option>
                </select>
              </div>
              <div className="form-group">
                <label>Findings</label>
                <textarea value={completeForm.findings} onChange={(e) => setCompleteForm({ ...completeForm, findings: e.target.value })} rows={3} />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowComplete(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Result</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
