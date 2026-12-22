const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const errorHandler = require('./middlewares/errorHandler.middleware');
const { success } = require('./utils/response.util');
const { FRONTEND_URL, API_PREFIX } = require('./config/constants');

const app = express();

app.use(helmet());
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Liveness probe
app.get('/health', (req, res) =>
  success(res, { status: 'UP' }, 'Campus Helpdesk API is healthy')
);

// API routes (docs/06 base URL: /api/v1)
app.use(`${API_PREFIX}/auth`, require('./routes/auth.routes'));
app.use(`${API_PREFIX}/categories`, require('./routes/category.routes'));
app.use(`${API_PREFIX}/tickets`, require('./routes/ticket.routes'));
app.use(`${API_PREFIX}/staff/tickets`, require('./routes/staff.routes'));
app.use(`${API_PREFIX}/notifications`, require('./routes/notification.routes'));
app.use(`${API_PREFIX}/admin/tickets`, require('./routes/admin.routes'));
app.use(`${API_PREFIX}/admin/reports`, require('./routes/report.routes'));

// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'ROUTE_NOT_FOUND', message: `Cannot ${req.method} ${req.originalUrl}`, details: [] }
  });
});

app.use(errorHandler);

module.exports = app;
