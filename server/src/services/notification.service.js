// Notification center (docs/06 §7.1/§7.2).
const notificationRepo = require('../repositories/notification.repo');

async function list(user, { unreadOnly, limit } = {}) {
  const [unreadCount, rows] = await Promise.all([
    notificationRepo.countUnread(user.id),
    notificationRepo.listForUser(user.id, { unreadOnly, limit })
  ]);
  return {
    unreadCount,
    notifications: rows.map((n) => ({
      id: n.id,
      ticketId: n.ticket_id,
      title: n.title,
      message: n.message,
      type: n.type,
      isRead: n.is_read,
      createdAt: n.created_at
    }))
  };
}

async function markRead(user, id) {
  const row = await notificationRepo.markRead(user.id, id);
  if (!row) {
    const err = new Error('Notification not found');
    err.status = 404;
    err.code = 'NOTIFICATION_NOT_FOUND';
    throw err;
  }
  return { id: row.id, isRead: true };
}

module.exports = { list, markRead };
