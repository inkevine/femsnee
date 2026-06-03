/**
 * @file permissions.js
 * @description Server-side RBAC matrix for TZW LTD FEMS microservices.
 *
 * This module is the source of truth for which roles may perform which actions.
 * Backend routes use authorizePermission(resource, action) from index.js; the frontend
 * mirrors the same matrix in frontend/src/utils/permissions.js via can().
 *
 * Roles:
 * - admin: full user management, extinguisher CRUD, reports, settings
 * - inspector: inspections (complete), maintenance; read extinguishers; no user admin or reports
 * - user: view extinguishers, schedule inspections, view own inspection history
 *
 * @module @fems/shared/permissions
 */

/**
 * Permission map: resource → action → allowed role names.
 * Adding a new action requires updating both this file and the frontend mirror.
 */
const PERMISSIONS = {
  users: {
    list: ['admin'],
    manage: ['admin'],
  },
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
  reports: {
    view: ['admin'],
    export: ['admin'],
  },
  settings: {
    manage: ['admin'],
  },
};

/**
 * Check whether a role may perform an action on a resource.
 * Used by authorizePermission middleware after JWT authenticate().
 *
 * @param {string} role — Decoded JWT role (admin | inspector | user)
 * @param {string} resource — e.g. 'extinguishers', 'reports'
 * @param {string} action — e.g. 'create', 'view'
 * @returns {boolean}
 */
function hasPermission(role, resource, action) {
  const allowed = PERMISSIONS[resource]?.[action];
  return Array.isArray(allowed) && allowed.includes(role);
}

module.exports = { PERMISSIONS, hasPermission };
