/**
 * @file App.jsx
 * @description Top-level route configuration and authentication gate for the SPA.
 *
 * Route groups:
 * - Public: /login, /register, /forgot-password, /reset-password (no Layout, no token required).
 * - Private: nested under / with Layout + PrivateRoute (requires accessToken in localStorage).
 * - Fallback: unknown paths redirect to dashboard (/).
 *
 * PrivateRoute reads AuthContext; while loading it shows a placeholder; if unauthenticated,
 * redirects to /login with replace so back button does not return to protected pages.
 */

import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Extinguishers from './pages/Extinguishers';
import Inspections from './pages/Inspections';
import Reports from './pages/Reports';
import Maintenance from './pages/Maintenance';
import Users from './pages/Users';
import Profile from './pages/Profile';

/**
 * Route guard — wraps any element that requires a signed-in user.
 * Does not check RBAC per-page; individual pages use can() or Navigate for role checks.
 *
 * @param {{ children: React.ReactNode }} props
 */
function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  // Hydration: AuthProvider reads localStorage once on mount
  if (loading) return <div className="auth-page">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

/** Root router — maps URL paths to page components */
export default function App() {
  return (
    <Routes>
      {/* --- Authentication & onboarding (no sidebar) --- */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* --- Authenticated app shell: sidebar nav + Outlet for child pages --- */}
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="extinguishers" element={<Extinguishers />} />
        <Route path="inspections" element={<Inspections />} />
        <Route path="maintenance" element={<Maintenance />} />
        <Route path="reports" element={<Reports />} />
        <Route path="users" element={<Users />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      {/* Catch-all: send unknown URLs to home (PrivateRoute will bounce to login if needed) */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
