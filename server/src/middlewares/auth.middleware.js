// Bearer token guard (docs/10 §5.1 step 1): verify JWT, attach req.user, 401 otherwise.
const { verifyToken } = require('../utils/token.util');
const { failure } = require('../utils/response.util');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return failure(res, 401, 'UNAUTHORIZED', 'Missing or malformed Authorization header');
  }

  try {
    const payload = verifyToken(token);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError' ? 'Token expired, please log in again' : 'Invalid token';
    return failure(res, 401, 'UNAUTHORIZED', message);
  }
}

module.exports = authenticate;
