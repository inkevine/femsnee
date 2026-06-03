/**
 * inspection-service — Express application factory
 *
 * Mounts two route trees at /inspections and /maintenance (gateway adds prefixes).
 */

const express = require('express');
const cors = require('cors');
const { errorHandler } = require('../../../packages/shared');
const inspectionRoutes = require('./routes/inspection.routes');
const maintenanceRoutes = require('./routes/maintenance.routes');
const healthRoutes = require('./routes/health.routes');

const app = express();
app.locals.serviceName = 'inspection-service';

app.use(cors());
app.use(express.json());
app.use('/health', healthRoutes);
app.use('/inspections', inspectionRoutes);
app.use('/maintenance', maintenanceRoutes);
app.use(errorHandler);

module.exports = app;
