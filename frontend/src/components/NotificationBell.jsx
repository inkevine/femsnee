/**
 * @file NotificationBell.jsx
 * @description In-app notification dropdown in the Layout top bar.
 *
 * API flow:
 * - GET /api/notifications on mount and every 60s (inspection schedules, etc.).
 * - PUT /api/notifications/:id/read when user clicks an unread item.
 *
 * UX: click-outside closes panel; badge shows unread count (capped at 9+);
 * footer link to /inspections when any notification has type === 'inspection'.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef(null);

  const unreadCount = items.filter((n) => !n.isRead).length;

  /** Fetch all notifications (read + unread) for the dropdown list */
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getNotifications();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    // Background refresh — keeps badge current without full page reload
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [load]);

  // Close panel when clicking outside the bell container
  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const markRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      /* keep UI usable */
    }
  };

  const formatWhen = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
  };

  return (
    <div className="notification-bell" ref={panelRef}>
      <button
        type="button"
        className="notification-bell-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {open && (
        <div className="notification-panel">
          <div className="notification-panel-header">
            <strong>Notifications</strong>
            <button type="button" className="btn btn-secondary btn-sm" onClick={load} disabled={loading}>
              Refresh
            </button>
          </div>
          <div className="notification-panel-body">
            {loading && items.length === 0 ? (
              <p className="notification-empty">Loading...</p>
            ) : items.length === 0 ? (
              <p className="notification-empty">No notifications yet.</p>
            ) : (
              items.slice(0, 20).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className={`notification-item ${n.isRead ? '' : 'notification-item-unread'}`}
                  onClick={() => {
                    if (!n.isRead) markRead(n.id);
                  }}
                >
                  <span className="notification-item-title">{n.title}</span>
                  <span className="notification-item-msg">{n.message}</span>
                  <span className="notification-item-time">{formatWhen(n.createdAt)}</span>
                </button>
              ))
            )}
          </div>
          {items.some((n) => n.type === 'inspection') && (
            <div className="notification-panel-footer">
              <Link to="/inspections" onClick={() => setOpen(false)}>
                View inspections
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
