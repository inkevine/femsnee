/**
 * @file Profile.jsx
 * @description Signed-in user profile and password change (all roles).
 *
 * - GET/PUT /api/users/profile for name and phone; email/role read-only.
 * - PUT /api/users/change-password with current + new password.
 * - refreshProfile() syncs AuthContext after profile save.
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import PasswordInput from '../components/PasswordInput';
import { PASSWORD_HINT, validatePassword } from '../utils/validation';

export default function Profile() {
  const { user, refreshProfile } = useAuth();
  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    role: '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api.getProfile();
        if (!cancelled) {
          setProfile({
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            phone: data.phone || '',
            email: data.email || '',
            role: data.role || '',
          });
        }
      } catch {
        if (!cancelled && user) {
          setProfile({
            firstName: user.firstName || '',
            lastName: user.lastName || '',
            phone: user.phone || '',
            email: user.email || '',
            role: user.role || '',
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setLoadingProfile(true);
    try {
      await api.updateProfile({
        firstName: profile.firstName,
        lastName: profile.lastName,
        phone: profile.phone || null,
      });
      await refreshProfile();
      setProfileMsg({ type: 'success', text: 'Profile updated successfully' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message });
    } finally {
      setLoadingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });

    const pwdError = validatePassword(passwordForm.newPassword);
    if (pwdError) {
      setPasswordMsg({ type: 'error', text: pwdError });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match' });
      return;
    }

    setLoadingPassword(true);
    try {
      await api.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordMsg({ type: 'success', text: 'Password changed successfully' });
    } catch (err) {
      setPasswordMsg({ type: 'error', text: err.message });
    } finally {
      setLoadingPassword(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <h2>Profile</h2>
        <p>Manage your account information and password</p>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Account details</h3>
        {profileMsg.text && (
          <div className={`alert alert-${profileMsg.type === 'error' ? 'error' : 'success'}`}>
            {profileMsg.text}
          </div>
        )}
        <form onSubmit={handleProfileSubmit}>
          <div className="form-group">
            <label>First Name</label>
            <input
              value={profile.firstName}
              onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Last Name</label>
            <input
              value={profile.lastName}
              onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              placeholder="Optional"
            />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input value={profile.email} readOnly />
          </div>
          <div className="form-group">
            <label>Role</label>
            <input value={profile.role} readOnly style={{ textTransform: 'capitalize' }} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loadingProfile}>
            {loadingProfile ? 'Saving...' : 'Save profile'}
          </button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Change password</h3>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
          Inspectors invited by an admin should change their temporary password here after first login.
        </p>
        {passwordMsg.text && (
          <div className={`alert alert-${passwordMsg.type === 'error' ? 'error' : 'success'}`}>
            {passwordMsg.text}
          </div>
        )}
        <form onSubmit={handlePasswordSubmit}>
          <div className="form-group">
            <label>Current password</label>
            <PasswordInput
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              required
              autoComplete="current-password"
            />
          </div>
          <div className="form-group">
            <label>New password</label>
            <PasswordInput
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              required
              minLength={8}
              maxLength={20}
              autoComplete="new-password"
            />
            <small className="form-hint">{PASSWORD_HINT}</small>
          </div>
          <div className="form-group">
            <label>Confirm new password</label>
            <PasswordInput
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              required
              maxLength={20}
              autoComplete="new-password"
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loadingPassword}>
            {loadingPassword ? 'Updating...' : 'Update password'}
          </button>
        </form>
      </div>
    </>
  );
}
