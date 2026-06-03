/**
 * reporting-service — Express application factory
 *
 * Read-heavy service: aggregates MySQL across shared schema tables.
 */

const express = require('express');
const cors = require('cors');
const { errorHandler } = require('../../../packages/shared');
const reportRoutes = require('./routes/report.routes');
const healthRoutes = require('./routes/health.routes');

const app = express();
app.locals.serviceName = 'reporting-service';

app.use(cors());
app.use(express.json());
app.use('/health', healthRoutes);
app.use('/', reportRoutes);
app.use(errorHandler);

module.exports = app;
