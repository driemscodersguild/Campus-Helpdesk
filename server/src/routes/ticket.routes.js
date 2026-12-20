// POST /tickets (student only) — docs/06 §4.1. Read endpoints land in the next PR.
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const authenticate = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');
const { ticketCreateSchema } = require('../utils/validation.schemas');
const ticketController = require('../controllers/ticket.controller');

router.post(
  '/',
  authenticate,
  requireRole('student'),
  validate(ticketCreateSchema),
  ticketController.create
);

module.exports = router;
