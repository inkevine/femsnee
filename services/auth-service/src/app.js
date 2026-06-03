/**
 * auth-service — Express application factory
 *
 * Purpose:
 *   JSON API for credential verification and JWT lifecycle. No user profile CRUD
 *   (that lives in user-service); only auth tables: users (read), refresh_tokens.
 *
 * Who calls it:
 *   - api-gateway → POST /login, /logout, /validate, /refresh
 *   - GET /health for gateway aggregated probes
 *
 * Middleware order:
 *   cors → json parser → routes → shared errorHandler (AppError → JSON)
 */

const express = require('express');
const cors = require('cors');
const { errorHandler } = require('../../../packages/shared');
const authRoutes = require('./routes/auth.routes');
const healthRoutes = require('./routes/health.routes');

const app = express();
app.locals.serviceName = 'auth-service';

app.use(cors());
app.use(express.json());

app.use('/health', healthRoutes);
// Auth routes mounted at service root; gateway strips /api/auth prefix
app.use('/', authRoutes);

app.use(errorHandler);

module.exports = app;
