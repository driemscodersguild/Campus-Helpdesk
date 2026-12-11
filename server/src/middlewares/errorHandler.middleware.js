const { failure } = require('../utils/response.util');
const { NODE_ENV } = require('../config/constants');

// Centralized error funnel — every error leaves as the standard envelope.
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const status = err.status || err.statusCode || 500;
  const code = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.expose || status < 500 ? err.message : 'Something went wrong on our side';

  if (status >= 500) {
    console.error('[error]', req.method, req.originalUrl, err);
  }

  failure(res, status, code, message, NODE_ENV === 'development' && status >= 500 ? [err.stack] : []);
}

module.exports = errorHandler;
