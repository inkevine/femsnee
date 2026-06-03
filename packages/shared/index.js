/**
 * @file index.js
 * @description @fems/shared — Cross-cutting utilities for all FEMS microservices.
 *
 * Provides:
 * - MySQL connection pool (getPool) and root .env loading (loadEnv)
 * - Standard JSON success/error response helpers
 * - JWT sign/verify and Express auth middleware (authenticate, authorize, authorizePermission)
 * - Global errorHandler and express-validator validateRequest bridge
 * - Re-export of validators module for route chains
 *
 * Typical service setup:
 *   loadEnv();
 *   app.use(authenticate); // per-route
 *   app.use(authorizePermission('extinguishers', 'create')); // RBAC
 *   app.use(errorHandler); // last
 */

const mysql = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const path = require('path');

/** Singleton pool — one per Node process per service */
let pool = null;

/**
 * Load root .env from monorepo root (../../.env relative to this package).
 * Call once at service entry before reading process.env.
 */
function loadEnv() {
  require('dotenv').config({
    path: path.resolve(__dirname, '../../.env'),
  });
}

/**
 * Lazy MySQL pool — shared config across microservices (DB_HOST, DB_NAME, etc.).
 * @returns {import('mysql2/promise').Pool}
 */
function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306', 10),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'fems_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }
  return pool;
}

/** Typed application error with HTTP status and optional validation errors array */
class AppError extends Error {
  constructor(message, statusCode = 400, errors = null) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

/** Standard success envelope: { success: true, data } */
function success(res, data, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data });
}

/** Standard error envelope: { success: false, message, errors? } */
function error(res, message, statusCode = 400, errors = null) {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
}

/** Wrap async route handlers — forwards errors to error middleware */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

/** Short-lived access token — payload typically { id, email, role } */
function signAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET || 'fems-jwt-secret-change-in-production', {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });
}

/** Refresh token — 7 day expiry, separate secret */
function signRefreshToken(payload) {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET || 'fems-refresh-secret-change-in-production', {
    expiresIn: '7d',
  });
}

/** Returns decoded payload or null if invalid/expired */
function verifyAccessToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET || 'fems-jwt-secret-change-in-production');
  } catch {
    return null;
  }
}

function verifyRefreshToken(token) {
  return jwt.verify(
    token,
    process.env.JWT_REFRESH_SECRET || 'fems-refresh-secret-change-in-production'
  );
}

/**
 * Express middleware — requires Authorization: Bearer <accessToken>.
 * Sets req.user to JWT payload; 401 if missing or invalid.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return error(res, 'Authentication required', 401);
  }
  const decoded = verifyAccessToken(authHeader.split(' ')[1]);
  if (!decoded) return error(res, 'Invalid or expired token', 401);
  req.user = decoded;
  next();
}

/**
 * Role-name RBAC — allow only listed roles (legacy; prefer authorizePermission).
 * @param {...string} allowedRoles
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return error(res, 'Insufficient permissions', 403);
    }
    next();
  };
}

/**
 * Permission-based RBAC using packages/shared/permissions.js matrix.
 * @param {string} resource — e.g. 'inspections'
 * @param {string} action — e.g. 'complete'
 */
function authorizePermission(resource, action) {
  const { hasPermission } = require('./permissions');
  return (req, res, next) => {
    if (!req.user || !hasPermission(req.user.role, resource, action)) {
      return error(res, 'Insufficient permissions for this action', 403);
    }
    next();
  };
}

/** Global Express error handler — mount last on each service */
function errorHandler(err, req, res, _next) {
  const service = req.app?.locals?.serviceName || 'service';
  if (err instanceof AppError) {
    return error(res, err.message, err.statusCode, err.errors);
  }
  console.error(`[${service}]`, err);
  const isDev = process.env.NODE_ENV !== 'production';
  const message =
    isDev && err?.message ? err.message : 'Internal server error';
  return error(res, message, 500);
}

/**
 * express-validator result checker — run after validation chains on routes.
 * Returns 400 with joined .msg strings when validation fails.
 */
function validateRequest(req, res, next) {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const arr = errors.array();
    const message = arr.map((e) => e.msg).filter(Boolean).join('. ') || 'Validation failed';
    return error(res, message, 400, arr);
  }
  next();
}

module.exports = {
  loadEnv,
  getPool,
  AppError,
  success,
  error,
  asyncHandler,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  authenticate,
  authorize,
  authorizePermission,
  errorHandler,
  validateRequest,
  // Re-export validation chains — import from '@fems/shared/validators' in services
  validators: require('./validators'),
};
