/**
 * notification-service — Express application factory
 */

const express = require('express');
const cors = require('cors');
const { errorHandler } = require('../../../packages/shared');
const notificationRoutes = require('./routes/notification.routes');
const healthRoutes = require('./routes/health.routes');

const app = express();
app.locals.serviceName = 'notification-service';

app.use(cors());
app.use(express.json());
app.use('/health', healthRoutes);
app.use('/', notificationRoutes);
app.use(errorHandler);

module.exports = app;
