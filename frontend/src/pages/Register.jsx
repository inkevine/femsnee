/**
 * @file Register.jsx
 * @description Self-service registration with email OTP verification (two-step wizard).
 *
 * Flow:
 * 1. details — validateRegistrationForm → AuthContext.sendRegistrationOtp → api POST send-otp
 * 2. verify — user enters 6-digit OTP → AuthContext.register → redirect to /login
 *
 * devOtp is shown when SMTP is not configured (development only).
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';
import { EMAIL_HINT, PASSWORD_HINT, validateRegistrationForm } from '../utils/validation';

export default function Register() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('details'); // details | verify
  const [error, setError] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const { sendRegistrationOtp, register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Enforce lowercase emails on the client (matches server validation)
    setForm({ ...form, [name]: name === 'email' ? value.toLowerCase() : value });
  };

  /** Step 1: request OTP email */
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setDevOtp('');

    const validationError = validateRegistrationForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const result = await sendRegistrationOtp(form);
      if (result?.devOtp) setDevOtp(result.devOtp);
      setStep('verify');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /** Step 2: submit OTP and create account */
  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');

    if (!otp || otp.length !== 6) {
      setError('Enter the 6-digit verification code');
      return;
    }

    setLoading(true);
    try {
      await register({ ...form, otp });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setOtp('');
    setLoading(true);
    try {
      const result = await sendRegistrationOtp(form);
      if (result?.devOtp) setDevOtp(result.devOtp);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Create account</h1>
        <p className="subtitle">
          {step === 'details'
            ? 'Register for fire safety management access'
            : 'Enter the verification code sent to your email'}
        </p>
        {error && <div className="alert alert-error">{error}</div>}
        {success && (
          <div className="alert alert-success">Registration successful! Redirecting to login...</div>
        )}

        {step === 'details' ? (
          <form onSubmit={handleSendOtp}>
            <div className="form-group">
              <label>First Name</label>
              <input name="firstName" value={form.firstName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input name="lastName" value={form.lastName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input name="email" type="email" value={form.email} onChange={handleChange} required />
            <small className="form-hint">{EMAIL_HINT}</small>
            </div>
            <div className="form-group">
              <label>Password</label>
              <PasswordInput
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={8}
                maxLength={20}
                autoComplete="new-password"
              />
              <small className="form-hint">{PASSWORD_HINT}</small>
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <PasswordInput
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                required
                autoComplete="new-password"
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Sending code...' : 'Send verification code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify}>
            <p style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
              Code sent to <strong>{form.email}</strong>
            </p>
            {devOtp && (
              <div className="alert alert-success" style={{ fontSize: '0.85rem' }}>
                SMTP not configured — dev code: <strong>{devOtp}</strong>
              </div>
            )}
            <div className="form-group">
              <label>Verification code</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                required
                autoComplete="one-time-code"
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Verifying...' : 'Complete registration'}
            </button>
            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setStep('details');
                  setOtp('');
                  setError('');
                }}
              >
                Back
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleResend} disabled={loading}>
                Resend code
              </button>
            </div>
          </form>
        )}

        <p style={{ marginTop: '1rem', textAlign: 'center', fontSize: '0.9rem' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
