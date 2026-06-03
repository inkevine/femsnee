/**
 * @file Extinguishers.jsx
 * @description Fire extinguisher inventory — paginated list, filters, CRUD, detail modal.
 *
 * RBAC (can()):
 * - create/update/delete: admin only
 * - list/view: admin, inspector, user (read-only UI for non-admin)
 *
 * API: GET /extinguishers (query: page, limit, search, status, type),
 * GET /:id/detail, POST, PUT, DELETE. Delete uses useConfirm() variant danger.
 */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext';
import { can } from '../utils/permissions';

/** Allowed extinguisher agent types in forms and filters */
const TYPES = ['Water', 'CO2', 'Foam', 'Dry Chemical'];
const SIZES = ['1.5 lb', '5 lb', '9 lb', '12 lb'];
const STATUSES = ['active', 'inactive', 'expired', 'maintenance'];

/** Default values for create/edit modal form state */
const emptyForm = {
  serialNumber: '',
  location: '',
  type: 'Dry Chemical',
  size: '5 lb',
  installationDate: '',
  expiryDate: '',
  status: 'active',
  notes: '',
};

/** Main extinguisher inventory page — all authenticated roles with differing actions */
export default function Extinguishers() {
  const { user } = useAuth();
  const { confirm } = useConfirm();
  const role = user?.role;

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({ search: '', status: '', type: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');

  /** Paginated list — refetches when page or filters change */
  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getExtinguishers({
        page,
        limit: 10,
        search: filters.search,
        status: filters.status,
        type: filters.type,
      });
      setItems(data.items || []);
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    load();
  }, [load]);

  /** Detail modal includes recent inspections and maintenance (RBAC-gated maintenance section) */
  const openDetail = async (id) => {
    try {
      const data = await api.getExtinguisherDetail(id);
      setDetail(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const openCreate = () => {
    setForm(emptyForm);
    setModal('create');
  };

  const openEdit = (item) => {
    setForm({
      serialNumber: item.serialNumber,
      location: item.location,
      type: item.type,
      size: item.size,
      installationDate: item.installationDate?.slice?.(0, 10) || item.installationDate,
      expiryDate: item.expiryDate?.slice?.(0, 10) || item.expiryDate,
      status: item.status,
      notes: item.notes || '',
      id: item.id,
    });
    setModal('edit');
  };

  /** Create POST or update PUT — serial number immutable on edit (stripped from body) */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (modal === 'create') {
        await api.createExtinguisher(form);
      } else {
        const { id, serialNumber, ...updateData } = form;
        await api.updateExtinguisher(id, updateData);
      }
      setModal(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  /** Permanent delete — admin only; confirm modal before DELETE */
  const handleDelete = async (item) => {
    const ok = await confirm({
      title: 'Delete extinguisher?',
      message: `This will permanently remove ${item.serialNumber} from the inventory. This action cannot be undone.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await api.deleteExtinguisher(item.id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const statusBadge = (status) => {
    const cls =
      status === 'active' ? 'badge-active' : status === 'expired' ? 'badge-expired' : 'badge-maintenance';
    return <span className={`badge ${cls}`}>{status}</span>;
  };

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Fire Extinguishers</h2>
          <p>
            {can(role, 'extinguishers', 'create')
              ? 'Manage inventory with search and filters'
              : 'View extinguisher status and details'}
          </p>
        </div>
        {can(role, 'extinguishers', 'create') && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            + Add Extinguisher
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ marginBottom: 0, flex: '1 1 200px' }}>
            <label>Search</label>
            <input
              placeholder="Serial or location..."
              value={filters.search}
              onChange={(e) => {
                setFilters({ ...filters, search: e.target.value });
                setPage(1);
              }}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Status</label>
            <select
              value={filters.status}
              onChange={(e) => {
                setFilters({ ...filters, status: e.target.value });
                setPage(1);
              }}
            >
              <option value="">All</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Type</label>
            <select
              value={filters.type}
              onChange={(e) => {
                setFilters({ ...filters, type: e.target.value });
                setPage(1);
              }}
            >
              <option value="">All</option>
              {TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => load()}>
            Apply
          </button>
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
                    <th>Type</th>
                    <th>Size</th>
                    <th>Expiry</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', color: 'var(--color-muted)' }}>
                        No extinguishers found
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.serialNumber}</strong></td>
                        <td>{item.location}</td>
                        <td>{item.type}</td>
                        <td>{item.size}</td>
                        <td>{item.expiryDate?.slice?.(0, 10) || item.expiryDate}</td>
                        <td>{statusBadge(item.status)}</td>
                        <td>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDetail(item.id)}>
                            View
                          </button>
                          {can(role, 'extinguishers', 'update') && (
                            <button type="button" className="btn btn-secondary btn-sm" style={{ marginLeft: '0.5rem' }} onClick={() => openEdit(item)}>
                              Edit
                            </button>
                          )}
                          {can(role, 'extinguishers', 'delete') && (
                            <button type="button" className="btn btn-danger btn-sm" style={{ marginLeft: '0.5rem' }} onClick={() => handleDelete(item)}>
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
                {pagination.total} total · Page {pagination.page} of {pagination.totalPages}
              </span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </button>
                <button type="button" className="btn btn-secondary btn-sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {detail && (
        <div className="modal-overlay" onClick={() => setDetail(null)}>
          <div className="modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <h3>{detail.serialNumber} — Detail</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.9rem', marginBottom: '1rem' }}>
              <div><strong>Location:</strong> {detail.location}</div>
              <div><strong>Type:</strong> {detail.type}</div>
              <div><strong>Size:</strong> {detail.size}</div>
              <div><strong>Status:</strong> {detail.status}</div>
              <div><strong>Installed:</strong> {detail.installationDate?.slice?.(0, 10)}</div>
              <div><strong>Expires:</strong> {detail.expiryDate?.slice?.(0, 10)}</div>
            </div>
            {detail.notes && <p style={{ marginBottom: '1rem' }}><strong>Notes:</strong> {detail.notes}</p>}
            <h4 style={{ marginBottom: '0.5rem' }}>Recent Inspections</h4>
            {detail.recentInspections?.length ? (
              <ul style={{ fontSize: '0.85rem', marginBottom: '1rem', paddingLeft: '1.25rem' }}>
                {detail.recentInspections.map((i) => (
                  <li key={i.id}>{i.inspectionDate?.slice?.(0, 10)} — {i.status} ({i.result || 'pending'})</li>
                ))}
              </ul>
            ) : (
              <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem' }}>None</p>
            )}
            {can(role, 'maintenance', 'list') && (
              <>
                <h4 style={{ marginBottom: '0.5rem' }}>Recent Maintenance</h4>
                {detail.recentMaintenance?.length ? (
                  <ul style={{ fontSize: '0.85rem', paddingLeft: '1.25rem' }}>
                    {detail.recentMaintenance.map((m) => (
                      <li key={m.id}>{m.maintenanceDate?.slice?.(0, 10)} — {m.actionTaken}</li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ color: 'var(--color-muted)', fontSize: '0.85rem' }}>None</p>
                )}
              </>
            )}
            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setDetail(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{modal === 'create' ? 'Register Extinguisher' : 'Edit Extinguisher'}</h3>
            <form onSubmit={handleSubmit}>
              {modal === 'create' && (
                <div className="form-group">
                  <label>Serial Number</label>
                  <input value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} required />
                </div>
              )}
              <div className="form-group">
                <label>Location</label>
                <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Size</label>
                <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}>
                  {SIZES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Installation Date</label>
                <input type="date" value={form.installationDate} onChange={(e) => setForm({ ...form, installationDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Expiry Date</label>
                <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
