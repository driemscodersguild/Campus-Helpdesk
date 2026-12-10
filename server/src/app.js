const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const errorHandler = require('./middlewares/errorHandler.middleware');
const { success } = require('./utils/response.util');
const { FRONTEND_URL } = require('./config/constants');

const app = express();

app.use(helmet());
app.use(cors({ origin: FRONTEND_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));

// Liveness probe
app.get('/health', (req, res) =>
  success(res, { status: 'UP' }, 'Campus Helpdesk API is healthy')
);

// Route modules are mounted in later PRs:
// app.use('/api/v1/auth', require('./routes/auth.routes'));
// app.use('/api/v1/tickets', require('./routes/ticket.routes'));
// app.use('/api/v1/staff', require('./routes/staff.routes'));
// app.use('/api/v1/admin', require('./routes/admin.routes'));

// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'ROUTE_NOT_FOUND', message: `Cannot ${req.method} ${req.originalUrl}`, details: [] }
  });
});

app.use(errorHandler);

module.exports = app;
