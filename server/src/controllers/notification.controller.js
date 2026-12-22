// GET /notifications, PATCH /notifications/:id/read (docs/06 §7).
const { success } = require('../utils/response.util');
const notificationService = require('../services/notification.service');

exports.list = async (req, res, next) => {
  try {
    const data = await notificationService.list(req.user, req.query);
    return success(res, data, 'Notifications fetched');
  } catch (err) {
    return next(err);
  }
};

exports.markRead = async (req, res, next) => {
  try {
    await notificationService.markRead(req.user, Number(req.params.id));
    return success(res, null, 'Notification marked as read');
  } catch (err) {
    return next(err);
  }
};
