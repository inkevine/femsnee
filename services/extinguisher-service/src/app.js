/**
 * extinguisher-service — Express application factory
 *
 * RBAC: authorizePermission('extinguishers', ...) on all inventory routes.
 */

const express = require('express');
const cors = require('cors');
const { errorHandler } = require('../../../packages/shared');
const extinguisherRoutes = require('./routes/extinguisher.routes');
const healthRoutes = require('./routes/health.routes');

const app = express();
app.locals.serviceName = 'extinguisher-service';

app.use(cors());
app.use(express.json());
app.use('/health', healthRoutes);
app.use('/', extinguisherRoutes);
app.use(errorHandler);

module.exports = app;
