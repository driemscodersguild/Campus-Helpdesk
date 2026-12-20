// Ticket routes — docs/06 §4 (create, list, detail).
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const authenticate = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');
const {
  ticketCreateSchema,
  ticketListQuerySchema,
  idParamSchema
} = require('../utils/validation.schemas');
const ticketController = require('../controllers/ticket.controller');

router.post(
  '/',
  authenticate,
  requireRole('student'),
  validate(ticketCreateSchema),
  ticketController.create
);
router.get(
  '/',
  authenticate,
  requireRole('student'),
  validate(ticketListQuerySchema, 'query'),
  ticketController.list
);
router.get('/:id', authenticate, validate(idParamSchema, 'params'), ticketController.detail);

module.exports = router;
