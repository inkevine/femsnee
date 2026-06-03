/**
 * @file Layout.jsx
 * @description Authenticated app shell: sidebar navigation, user info, logout, notifications.
 *
 * - navItemsForRole() filters sidebar links by RBAC (mirrors packages/shared/permissions.js).
 * - Outlet renders nested route pages (Dashboard, Extinguishers, etc.).
 * - Logout uses useConfirm() then setFlash() + navigate to /login.
 * - NotificationBell polls GET /api/notifications in the top bar.
 */

import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext';
import { setFlash } from '../utils/flash';
import NotificationBell from './NotificationBell';
import { navItemsForRole } from '../utils/permissions';

export default function Layout() {
  const { user, logout } = useAuth();
  const { confirm } = useConfirm();
  const navigate = useNavigate();
  // Role-driven sidebar — inspectors never see Reports/Users links
  const navItems = navItemsForRole(user?.role);

  /** Sign out with confirmation modal; flash message shown on Login page */
  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Sign out?',
      message: 'You will need to sign in again to access the system.',
      confirmLabel: 'Sign out',
      cancelLabel: 'Stay signed in',
      variant: 'primary',
    });
    if (!ok) return;
    logout();
    setFlash('You have been signed out successfully.', 'success');
    navigate('/login');
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1> TZW LTD FEMS</h1>
          <span>Fire Extinguisher Management</span>
        </div>
        <nav>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div style={{ padding: '1.5rem', marginTop: 'auto', fontSize: '0.85rem', opacity: 0.8 }}>
          <div>{user?.firstName} {user?.lastName}</div>
          <div style={{ textTransform: 'capitalize' }}>{user?.role}</div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginTop: '0.75rem', width: '100%' }}
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </aside>
      <main className="main-content">
        <div className="main-topbar">
          <NotificationBell />
        </div>
        <Outlet />
      </main>
    </div>
  );
}
