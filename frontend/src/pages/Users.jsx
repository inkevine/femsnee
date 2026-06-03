/**
 * @file Users.jsx
 * @description Admin user management — list, invite inspectors, enable/disable accounts.
 *
 * RBAC:
 * - users.list: required to view page (else Navigate to /)
 * - users.manage: invite form + enable/disable buttons
 *
 * API: GET /users/users, PATCH status, POST inspectors/invite
 * Destructive actions use useConfirm() before PATCH.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext';
import { can } from '../utils/permissions';
import { EMAIL_HINT, validateInviteInspectorForm } from '../utils/validation';

const emptyInvite = { firstName: '', lastName: '', email: '', phone: '' };

const STATUS_LABELS = {
  active: 'Active',
  disabled: 'Disabled',
  invited: 'Invited',
};

const STATUS_BADGE = {
  active: 'badge-active',
  disabled: 'badge-inactive',
  invited: 'badge-invited',
};

/** Render account status badge from accountStatus or legacy isActive flag */
function accountStatusBadge(u) {
  const status = u.accountStatus || (u.isActive ? 'active' : 'disabled');
  return (
    <span className={`badge ${STATUS_BADGE[status] || 'badge-inactive'}`}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export default function Users() {
  const { user } = useAuth();
  const { confirm } = useConfirm();

  if (!can(user?.role, 'users', 'list')) {
    return <Navigate to="/" replace />;
  }

  const canManage = can(user?.role, 'users', 'manage');
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [actionId, setActionId] = useState(null);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState(emptyInvite);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [devPassword, setDevPassword] = useState('');

  const load = useCallback(() => {
    api.getUsers().then(setUsers).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const haystack = `${u.firstName} ${u.lastName} ${u.email} ${u.role} ${u.accountStatus || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [users, search]);

  /** Enable/disable user — confirm modal + PATCH /users/users/:id/status */
  const toggleStatus = async (u) => {
    if (!canManage) return;
    if (u.id === user?.id) {
      setError('You cannot disable your own account');
      return;
    }
    const nextActive = !u.isActive;
    const verb = nextActive ? 'enable' : 'disable';
    const ok = await confirm({
      title: `${verb.charAt(0).toUpperCase() + verb.slice(1)} user?`,
      message: nextActive
        ? `${u.firstName} ${u.lastName} will be able to sign in again.`
        : `${u.firstName} ${u.lastName} will not be able to sign in until re-enabled.`,
      confirmLabel: verb.charAt(0).toUpperCase() + verb.slice(1),
      cancelLabel: 'Cancel',
      variant: nextActive ? 'primary' : 'warning',
    });
    if (!ok) return;

    setActionId(u.id);
    setError('');
    setSuccess('');
    try {
      await api.setUserStatus(u.id, nextActive);
      load();
      setSuccess(`User ${verb}d successfully.`);
    } catch (e) {
      setError(e.message);
    } finally {
      setActionId(null);
    }
  };

  const handleInviteChange = (e) => {
    const { name, value } = e.target;
    setInviteForm({ ...inviteForm, [name]: name === 'email' ? value.toLowerCase() : value });
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setDevPassword('');

    const validationError = validateInviteInspectorForm(inviteForm);
    if (validationError) {
      setError(validationError);
      return;
    }

    setInviteLoading(true);
    try {
      const result = await api.inviteInspector({
        firstName: inviteForm.firstName.trim(),
        lastName: inviteForm.lastName.trim(),
        email: inviteForm.email.trim().toLowerCase(),
        phone: inviteForm.phone.trim() || null,
      });
      setSuccess(result.message || 'Inspector invited successfully.');
      if (result.devTemporaryPassword) setDevPassword(result.devTemporaryPassword);
      setInviteForm(emptyInvite);
      setShowInvite(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setInviteLoading(false);
    }
  };

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2>User Management</h2>
          <p>Invite inspectors, enable or disable accounts, and review roles</p>
        </div>
        {canManage && (
          <button type="button" className="btn btn-primary" onClick={() => setShowInvite((v) => !v)}>
            {showInvite ? 'Cancel invite' : '+ Invite inspector'}
          </button>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}
      {devPassword && (
        <div className="alert alert-success" style={{ fontSize: '0.85rem' }}>
          SMTP not configured — dev temporary password: <strong>{devPassword}</strong>
        </div>
      )}

      {showInvite && canManage && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Invite inspector</h3>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
            A temporary password will be emailed to the inspector. They sign in with their email as username and can change the password under Profile. Status shows as <strong>Invited</strong> until their first login.
          </p>
          <form onSubmit={handleInviteSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label>First name</label>
                <input name="firstName" value={inviteForm.firstName} onChange={handleInviteChange} required />
              </div>
              <div className="form-group">
                <label>Last name</label>
                <input name="lastName" value={inviteForm.lastName} onChange={handleInviteChange} required />
              </div>
            </div>
            <div className="form-group">
              <label>Email (username for login)</label>
              <input name="email" type="email" value={inviteForm.email} onChange={handleInviteChange} required />
              <small className="form-hint">{EMAIL_HINT}</small>
            </div>
            <div className="form-group">
              <label>Phone (optional)</label>
              <input name="phone" value={inviteForm.phone} onChange={handleInviteChange} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={inviteLoading}>
              {inviteLoading ? 'Sending invite...' : 'Send invitation email'}
            </button>
          </form>
        </div>
      )}

      <div className="card">
        <div className="toolbar-search">
          <input
            type="search"
            placeholder="Search by name, email, or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search users"
          />
          {search && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSearch('')}>
              Clear
            </button>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email (username)</th>
                <th>Role</th>
                <th>Status</th>
                {canManage && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 5 : 4} style={{ color: 'var(--color-muted)' }}>
                    {search ? 'No users match your search.' : 'No users found.'}
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td>{u.firstName} {u.lastName}</td>
                    <td>{u.email}</td>
                    <td style={{ textTransform: 'capitalize' }}>{u.role}</td>
                    <td>{accountStatusBadge(u)}</td>
                    {canManage && (
                      <td>
                        {u.id === user?.id ? (
                          <span style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>You</span>
                        ) : (
                          <button
                            type="button"
                            className={`btn btn-sm ${u.isActive ? 'btn-warning' : 'btn-primary'}`}
                            disabled={actionId === u.id}
                            onClick={() => toggleStatus(u)}
                          >
                            {actionId === u.id ? '...' : u.isActive ? 'Disable' : 'Enable'}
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
      </div>
    </>
  );
}
