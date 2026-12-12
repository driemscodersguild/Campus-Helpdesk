// JWT sign/verify (docs/10 §5.1 step 1) — token carries only user ID + role (docs/06 §2.1).
const jwt = require('jsonwebtoken');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/constants');

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not set — copy server/.env.example to server/.env and fill it in');
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN
  });
}

// Throws TokenExpiredError / JsonWebTokenError on bad input.
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { signToken, verifyToken };
