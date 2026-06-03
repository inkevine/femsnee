/**
 * @file AuthContext.jsx
 * @description Global authentication state for the React SPA.
 *
 * Session model:
 * - On login, auth-service returns accessToken, refreshToken, and user object.
 * - Tokens and a trimmed user snapshot are stored in localStorage for page reload persistence.
 * - api.js attaches accessToken as Bearer on every request; backend authenticate() validates JWT.
 *
 * Registration is a two-step flow delegated to api: send OTP → verify OTP + create account.
 * refreshProfile() syncs role/name from GET /users/profile after profile edits.
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

/** React context — null default; useAuth() throws if provider missing */
const AuthContext = createContext(null);

/**
 * Provides auth state and actions to the component tree.
 * Wraps the entire app in main.jsx (inside ConfirmProvider).
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  /** True until initial localStorage hydration completes (PrivateRoute waits on this) */
  const [loading, setLoading] = useState(true);

  // Restore session from previous visit without calling the API (fast first paint)
  useEffect(() => {
    const stored = localStorage.getItem('user');
    const token = localStorage.getItem('accessToken');
    if (stored && token) {
      setUser(JSON.parse(stored));
    }
    setLoading(false);
  }, []);

  /**
   * Authenticate via POST /api/auth/login; persist tokens and user.
   * Email should already be lowercase (Login page enforces this).
   *
   * @param {string} email
   * @param {string} password
   * @returns {Promise<object>} user object from auth response
   */
  const login = async (email, password) => {
    const data = await api.login(email, password);
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  /** Clear all auth keys and reset in-memory user (Layout logout) */
  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setUser(null);
  };

  /** Step 1 of self-registration — POST /users/register/send-otp */
  const sendRegistrationOtp = async (formData) =>
    api.sendRegistrationOtp({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      password: formData.password,
    });

  /** Step 2 — POST /users/register with OTP; does not auto-login */
  const register = async (formData) => {
    await api.register({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      password: formData.password,
      otp: formData.otp,
    });
  };

  /**
   * Pull latest profile from API and update localStorage + state.
   * Used after Profile page save; silently keeps cached user on network failure.
   */
  const refreshProfile = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    try {
      const profile = await api.getProfile();
      const updated = {
        id: profile.id,
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        role: profile.role,
        phone: profile.phone,
      };
      localStorage.setItem('user', JSON.stringify(updated));
      setUser(updated);
    } catch {
      /* keep cached user */
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, login, logout, sendRegistrationOtp, register, refreshProfile, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook for consuming auth context in pages and Layout.
 *
 * @returns {{ user, login, logout, sendRegistrationOtp, register, refreshProfile, loading }}
 */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
