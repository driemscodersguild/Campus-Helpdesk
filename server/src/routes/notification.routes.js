// Notification routes (docs/06 §7).
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const authenticate = require('../middlewares/auth.middleware');
const { notificationListQuerySchema, idParamSchema } = require('../utils/validation.schemas');
const notificationController = require('../controllers/notification.controller');

router.get('/', authenticate, validate(notificationListQuerySchema, 'query'), notificationController.list);
router.patch(
  '/:id/read',
  authenticate,
  validate(idParamSchema, 'params'),
  notificationController.markRead
);

module.exports = router;
