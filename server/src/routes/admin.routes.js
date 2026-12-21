// GET /admin/tickets (hod only) — docs/06 §6.1.
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const authenticate = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');
const { adminQuerySchema } = require('../utils/validation.schemas');
const adminController = require('../controllers/admin.controller');

router.get(
  '/',
  authenticate,
  requireRole('hod'),
  validate(adminQuerySchema, 'query'),
  adminController.dashboard
);

module.exports = router;
