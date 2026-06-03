/**
 * @file Login.jsx
 * @description Public sign-in page — POST /api/auth/login via AuthContext.login().
 *
 * - Client validates email (lowercase-only) before API call.
 * - consumeFlash() shows success message after logout (sessionStorage flash).
 * - On success navigates to / (PrivateRoute + Dashboard).
 */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import { consumeFlash } from '../utils/flash';
import { EMAIL_HINT, validateEmail } from '../utils/validation';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [flash, setFlash] = useState(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const msg = consumeFlash();
    if (msg) setFlash(msg);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Welcome back</h1>
        <p className="subtitle">Sign in to TZW LTD Fire Extinguisher Management</p>
        {flash && <div className={`alert alert-${flash.type === 'error' ? 'error' : 'success'}`}>{flash.message}</div>}
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value.toLowerCase())}
              required
              placeholder="admin@tzw.ltd"
              autoComplete="email"
            />
            <small className="form-hint">{EMAIL_HINT}</small>
          </div>
          <div className="form-group">
            <label>Password</label>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        <p style={{ marginTop: '0.75rem', textAlign: 'center', fontSize: '0.9rem' }}>
          <Link to="/forgot-password">Forgot password?</Link>
        </p>
        <p style={{ marginTop: '0.5rem', textAlign: 'center', fontSize: '0.9rem' }}>
          No account? <Link to="/register">Register</Link>
        </p>
        {/* <p style={{ marginTop: '1rem', fontSize: '0.75rem', color: 'var(--color-muted)' }}>
          Demo: admin@tzw.ltd / Admin@123
        </p> */}
      </div>
    </div>
  );
}
