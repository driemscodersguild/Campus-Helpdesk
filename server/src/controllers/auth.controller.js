// Auth handlers (docs/06 §2) — thin: validate → service → standard envelope.
const { success } = require('../utils/response.util');
const authService = require('../services/auth.service');

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const data = await authService.login(email, password);
    return success(res, data, 'Login successful');
  } catch (err) {
    return next(err);
  }
};

exports.me = async (req, res, next) => {
  try {
    const data = await authService.me(req.user.id);
    return success(res, data, 'Profile fetched');
  } catch (err) {
    return next(err);
  }
};
