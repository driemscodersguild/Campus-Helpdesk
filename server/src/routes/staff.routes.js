// GET /staff/tickets (staff, hod) — docs/06 §5.1.
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const authenticate = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');
const { staffQueueQuerySchema } = require('../utils/validation.schemas');
const staffController = require('../controllers/staff.controller');

router.get(
  '/',
  authenticate,
  requireRole('staff', 'hod'),
  validate(staffQueueQuerySchema, 'query'),
  staffController.queue
);

module.exports = router;
