// RBAC guard factory (docs/10 §5.1 step 1): requireRole('staff', 'hod') → 403 otherwise.
const { failure } = require('../utils/response.util');

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return failure(res, 403, 'FORBIDDEN', `Requires role: ${roles.join(' or ')}`);
    }
    return next();
  };
}

module.exports = requireRole;
