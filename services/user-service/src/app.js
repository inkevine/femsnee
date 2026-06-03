/**
 * user-service — Express application factory
 *
 * Purpose:
 *   JSON API for identity lifecycle beyond JWT issuance (handled by auth-service).
 *
 * Who calls it:
 *   - Gateway-mounted routes at /api/users (maps to this service root)
 *
 * RBAC:
 *   Enforced per-route via authorizePermission('users', ...) in user.routes.js
 */

const express = require('express');
const cors = require('cors');
const { errorHandler } = require('../../../packages/shared');
const userRoutes = require('./routes/user.routes');
const healthRoutes = require('./routes/health.routes');

const app = express();
app.locals.serviceName = 'user-service';

app.use(cors());
app.use(express.json());
app.use('/health', healthRoutes);
app.use('/', userRoutes);
app.use(errorHandler);

module.exports = app;
