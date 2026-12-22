// Notification persistence (docs/06 §7, docs/05 §2.6).
const { query } = require('../config/db');

const insert = async ({ userId, ticketId, title, message, type = 'INFO' }) => {
  const { rows } = await query(
    `INSERT INTO notifications (user_id, ticket_id, title, message, type)
     VALUES ($1, $2, $3, $4, $5::notification_type)
     RETURNING *`,
    [userId, ticketId || null, title, message, type]
  );
  return rows[0];
};

// Fan-out to every HOD plus the department's staff (docs/03 LLD pattern).
const insertForDept = async (departmentId, { ticketId, title, message, type = 'INFO' }) => {
  const { rows } = await query(
    `INSERT INTO notifications (user_id, ticket_id, title, message, type)
     SELECT id, $1, $2, $3, $4::notification_type
       FROM users
      WHERE role = 'hod' OR (role = 'staff' AND department_id = $5)
     RETURNING id`,
    [ticketId || null, title, message, type, departmentId]
  );
  return rows.length;
};

const countUnread = async (userId) => {
  const { rows } = await query(
    'SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [userId]
  );
  return rows[0].count;
};

const listForUser = async (userId, { unreadOnly, limit }) => {
  const { rows } = await query(
    `SELECT id, ticket_id, title, message, type, is_read, created_at
       FROM notifications
      WHERE user_id = $1
        ${unreadOnly === 'true' ? 'AND is_read = FALSE' : ''}
      ORDER BY created_at DESC
      LIMIT $2`,
    [userId, limit]
  );
  return rows;
};

// Owner-scoped read flag; returns null when the row isn't the caller's.
const markRead = async (userId, id) => {
  const { rows } = await query(
    `UPDATE notifications
        SET is_read = TRUE
      WHERE id = $1 AND user_id = $2
      RETURNING id`,
    [id, userId]
  );
  return rows[0] || null;
};

module.exports = { insert, insertForDept, countUnread, listForUser, markRead };
