/**
 * @file permissions.js
 * @description Client-side RBAC — mirrors packages/shared/permissions.js for UI gating.
 *
 * The API still enforces permissions server-side; these checks only hide buttons and nav
 * items to avoid confusing users. Pages that must block direct URL access use Navigate
 * (e.g. Users, Reports, Maintenance).
 *
 * @see packages/shared/permissions.js for the canonical permission matrix
 */

/** Same structure as server PERMISSIONS — keep in sync when roles change */
const PERMISSIONS = {
  users: { list: ['admin'], manage: ['admin'] },
  extinguishers: {
    list: ['admin', 'inspector', 'user'],
    view: ['admin', 'inspector', 'user'],
    create: ['admin'],
    update: ['admin'],
    delete: ['admin'],
  },
  inspections: {
    schedule: ['user', 'admin'],
    list: ['admin', 'inspector', 'user'],
    complete: ['admin', 'inspector'],
  },
  maintenance: {
    list: ['admin', 'inspector'],
    create: ['admin', 'inspector'],
  },
  reports: { view: ['admin'], export: ['admin'] },
};

/**
 * Whether the given role may perform action on resource.
 *
 * @param {string} role — user.role from AuthContext
 * @param {string} resource — e.g. 'extinguishers'
 * @param {string} action — e.g. 'create'
 * @returns {boolean}
 */
export function can(role, resource, action) {
  return PERMISSIONS[resource]?.[action]?.includes(role) ?? false;
}

/**
 * Build sidebar navigation links based on role (used by Layout).
 * Dashboard and Extinguishers are always shown; other items are RBAC-filtered.
 *
 * @param {string} role
 * @returns {Array<{ to: string, label: string, end?: boolean }>}
 */
export function navItemsForRole(role) {
  const items = [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/extinguishers', label: 'Extinguishers' },
  ];
  if (can(role, 'inspections', 'list')) {
    items.push({ to: '/inspections', label: 'Inspections' });
  }
  if (can(role, 'maintenance', 'list')) {
    items.push({ to: '/maintenance', label: 'Maintenance' });
  }
  if (can(role, 'reports', 'view')) {
    items.push({ to: '/reports', label: 'Reports' });
  }
  if (can(role, 'users', 'list')) {
    items.push({ to: '/users', label: 'Users' });
  }
  items.push({ to: '/profile', label: 'Profile' });
  return items;
}
