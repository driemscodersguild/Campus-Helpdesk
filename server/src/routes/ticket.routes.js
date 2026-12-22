// Ticket routes — docs/06 §4/§5 (create, list, detail, status, comments, reopen).
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const authenticate = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');
const { uploadPhoto } = require('../middlewares/upload.middleware');
const {
  ticketCreateSchema,
  ticketListQuerySchema,
  statusUpdateSchema,
  commentSchema,
  reopenSchema,
  idParamSchema
} = require('../utils/validation.schemas');
const ticketController = require('../controllers/ticket.controller');

router.post(
  '/',
  authenticate,
  requireRole('student'),
  uploadPhoto, // multipart photo (optional) — JSON bodies pass through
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
router.patch(
  '/:id/status',
  authenticate,
  requireRole('staff', 'hod'),
  validate(idParamSchema, 'params'),
  validate(statusUpdateSchema),
  ticketController.updateStatus
);
router.post(
  '/:id/comments',
  authenticate,
  validate(idParamSchema, 'params'),
  validate(commentSchema),
  ticketController.addComment
);
router.post(
  '/:id/reopen',
  authenticate,
  requireRole('student'),
  validate(idParamSchema, 'params'),
  validate(reopenSchema),
  ticketController.reopen
);

module.exports = router;
