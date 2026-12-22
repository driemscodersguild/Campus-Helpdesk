// Login brute-force protection (docs/08 §3.2): max 10 attempts per IP
// per 15-minute window on POST /auth/login. Runs before validation so
// junk payloads count too; failures leave via the standard envelope.
const { rateLimit } = require('express-rate-limit');
const { failure } = require('../utils/response.util');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true, // draft-6 RateLimit-* headers
  legacyHeaders: false,
  handler: (req, res) => // eslint-disable-line no-unused-vars
    failure(res, 429, 'RATE_LIMITED', 'Too many login attempts. Try again after 15 minutes.')
});

module.exports = { loginLimiter };
