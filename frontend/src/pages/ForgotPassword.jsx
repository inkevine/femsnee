/**
 * @file ForgotPassword.jsx
 * @description Request password reset — POST /api/users/forgot-password.
 *
 * Does not reveal whether email exists (generic success message). When SMTP is not
 * configured, API may return resetToken in dev for local testing.
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { EMAIL_HINT, validateEmail } from '../utils/validation';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setResetToken('');
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    setLoading(true);
    try {
      const data = await api.forgotPassword(email.trim().toLowerCase());
      setMessage(data.message || 'If the email exists, a reset link has been sent');
      if (data.resetToken) setResetToken(data.resetToken);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Forgot password</h1>
        <p className="subtitle">We will send reset instructions if the email is registered</p>
        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}
        {resetToken && (
          <div className="alert alert-success" style={{ fontSize: '0.85rem' }}>
            SMTP not configured — dev reset token: <strong>{resetToken}</strong>
            <br />
            <Link to={`/reset-password?token=${resetToken}`}>Use this link to reset</Link>
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value.toLowerCase())}
              required
            />
            <small className="form-hint">{EMAIL_HINT}</small>
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Sending...' : 'Send reset instructions'}
          </button>
        </form>
        <p style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.9rem' }}>
          <Link to="/login">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
