// Parameterized SQL for tickets + comments (docs/10 §5.1 step 2, tables in docs/05).
const { query } = require('../config/db');

const insert = async (t) => {
  const { rows } = await query(
    `INSERT INTO tickets (ticket_code, title, description, room, photo_url, status,
                          priority, category_id, department_id, student_id,
                          assigned_staff_id, is_escalated)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING *`,
    [
      t.ticketCode, t.title, t.description, t.room, t.photoUrl || null,
      t.status || 'OPEN', t.priority, t.categoryId, t.departmentId,
      t.studentId, t.assignedStaffId || null, t.isEscalated || false
    ]
  );
  return rows[0];
};

const ticketCodeExists = async (code) => {
  const { rows } = await query('SELECT 1 FROM tickets WHERE ticket_code = $1', [code]);
  return rows.length > 0;
};

const countAll = async () => {
  const { rows } = await query('SELECT COUNT(*)::int AS total FROM tickets');
  return rows[0].total;
};

const findById = async (id) => {
  const { rows } = await query(
    `SELECT t.*,
            d.name AS department_name,
            c.name AS category_name,
            s.full_name AS student_name,
            a.full_name AS assigned_staff_name
       FROM tickets t
       JOIN departments d ON d.id = t.department_id
       JOIN ticket_categories c ON c.id = t.category_id
       JOIN users s ON s.id = t.student_id
       LEFT JOIN users a ON a.id = t.assigned_staff_id
      WHERE t.id = $1`,
    [id]
  );
  return rows[0] || null;
};

// Student's own tickets with status filter + pagination (docs/06 §4.2).
const listByStudent = async (studentId, { status, limit, offset } = {}) => {
  const where = ['t.student_id = $1'];
  const params = [studentId];
  if (status) {
    params.push(status);
    where.push(`t.status = $${params.length}`);
  }
  params.push(limit, offset);
  const { rows } = await query(
    `SELECT t.id, t.ticket_code, t.title, t.room, t.status, t.priority,
            t.is_escalated, t.created_at, d.name AS department_name
       FROM tickets t
       JOIN departments d ON d.id = t.department_id
      WHERE ${where.join(' AND ')}
      ORDER BY t.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );
  return rows;
};

const countByStudent = async (studentId, status) => {
  const where = ['student_id = $1'];
  const params = [studentId];
  if (status) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  const { rows } = await query(
    `SELECT COUNT(*)::int AS total FROM tickets WHERE ${where.join(' AND ')}`,
    params
  );
  return rows[0].total;
};

// Daily rate-limit check: tickets created since a timestamp (docs/06 §4.1).
const countCreatedAfter = async (studentId, since) => {
  const { rows } = await query(
    'SELECT COUNT(*)::int AS total FROM tickets WHERE student_id = $1 AND created_at >= $2',
    [studentId, since]
  );
  return rows[0].total;
};

// Status/assignee transition write; resolved_at stamped on RESOLVED (docs/06 §5.2).
const updateStatus = async (id, status, patch = {}) => {
  const { rows } = await query(
    `UPDATE tickets
        SET status = $2::ticket_status,
            priority = COALESCE($3, priority),
            assigned_staff_id = COALESCE($4, assigned_staff_id),
            is_escalated = COALESCE($5, is_escalated),
            resolved_at = CASE WHEN $2::text = 'RESOLVED' THEN NOW() ELSE resolved_at END,
            updated_at = NOW()
      WHERE id = $1
      RETURNING *`,
    [id, status, patch.priority || null, patch.assignedStaffId || null, patch.isEscalated ?? null]
  );
  return rows[0] || null;
};

// Department queue for staff/HOD with filters (docs/06 §5.1).
// departmentId null (HOD, no filter) → campus-wide. hoursOpen = age until resolved (or now).
const listByDepartment = async (departmentId, { status, priority, assignedToMe, userId } = {}) => {
  const where = [];
  const params = [];
  if (departmentId) {
    params.push(departmentId);
    where.push(`t.department_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    where.push(`t.status = $${params.length}`);
  }
  if (priority) {
    params.push(priority);
    where.push(`t.priority = $${params.length}`);
  }
  if (assignedToMe === 'true') {
    params.push(userId);
    where.push(`t.assigned_staff_id = $${params.length}`);
  } else if (assignedToMe === 'false') {
    params.push(userId);
    where.push(`(t.assigned_staff_id IS NULL OR t.assigned_staff_id <> $${params.length})`);
  }
  const { rows } = await query(
    `SELECT t.id, t.ticket_code, t.title, t.room, t.status, t.priority,
            t.is_escalated, t.assigned_staff_id,
            ROUND(EXTRACT(EPOCH FROM (COALESCE(t.resolved_at, NOW()) - t.created_at)) / 3600, 1) AS hours_open,
            u.full_name AS student_name,
            t.created_at
       FROM tickets t
       JOIN users u ON u.id = t.student_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY t.created_at ASC`,
    params
  );
  return rows;
};

// Admin dashboard aggregates (docs/06 §6.1). departmentId null = campus-wide.
// Summary is scoped by department only (KPI row ignores list filters).
const adminSummary = async (departmentId) => {
  const { rows } = await query(
    `SELECT COUNT(*) FILTER (WHERE status = 'OPEN')::int AS total_open,
            COUNT(*) FILTER (WHERE status = 'ASSIGNED')::int AS total_assigned,
            COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::int AS total_in_progress,
            COUNT(*) FILTER (WHERE status = 'RESOLVED')::int AS total_resolved,
            COUNT(*) FILTER (
              WHERE status IN ('OPEN', 'ASSIGNED')
                AND created_at <= NOW() - INTERVAL '48 hours'
            )::int AS total_overdue
       FROM tickets
      ${departmentId ? 'WHERE department_id = $1' : ''}`,
    departmentId ? [departmentId] : []
  );
  return rows[0];
};

// Overdue = >48h still OPEN/ASSIGNED (docs/06 §6.1, docs/03 LLD cron window).
const listOverdue = async (departmentId) => {
  const { rows } = await query(
    `SELECT t.id, t.ticket_code, t.title, t.room, t.status, t.is_escalated,
            d.name AS department_name,
            ROUND(EXTRACT(EPOCH FROM (NOW() - t.created_at)) / 3600, 1) AS hours_pending
       FROM tickets t
       JOIN departments d ON d.id = t.department_id
      WHERE t.status IN ('OPEN', 'ASSIGNED')
        AND t.created_at <= NOW() - INTERVAL '48 hours'
        ${departmentId ? 'AND t.department_id = $1' : ''}
      ORDER BY t.created_at ASC`,
    departmentId ? [departmentId] : []
  );
  return rows;
};

// Full ticket list with filters (departmentId, status, isOverdue) (docs/06 §6.1).
const listCampusWide = async (departmentId, { status, isOverdue } = {}) => {
  const where = [];
  const params = [];
  if (departmentId) {
    params.push(departmentId);
    where.push(`t.department_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    where.push(`t.status = $${params.length}`);
  }
  if (isOverdue === 'true') {
    where.push(`t.status IN ('OPEN', 'ASSIGNED') AND t.created_at <= NOW() - INTERVAL '48 hours'`);
  } else if (isOverdue === 'false') {
    where.push(`NOT (t.status IN ('OPEN', 'ASSIGNED') AND t.created_at <= NOW() - INTERVAL '48 hours')`);
  }
  const { rows } = await query(
    `SELECT t.id, t.ticket_code, t.title, t.room, t.status, t.priority,
            t.is_escalated, d.name AS department_name, u.full_name AS student_name,
            ROUND(EXTRACT(EPOCH FROM (COALESCE(t.resolved_at, NOW()) - t.created_at)) / 3600, 1) AS hours_open,
            t.created_at
       FROM tickets t
       JOIN departments d ON d.id = t.department_id
       JOIN users u ON u.id = t.student_id
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY t.created_at DESC`,
    params
  );
  return rows;
};

// Reopen: bump reopen_count + move to REOPENED (docs/06 §4.5).
const reopen = async (id) => {
  const { rows } = await query(
    `UPDATE tickets
        SET status = 'REOPENED',
            reopen_count = reopen_count + 1,
            updated_at = NOW()
      WHERE id = $1
      RETURNING *`,
    [id]
  );
  return rows[0] || null;
};

const insertComment = async (c) => {
  const { rows } = await query(
    `INSERT INTO ticket_comments (ticket_id, author_id, comment, is_internal)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [c.ticketId, c.authorId, c.comment, c.isInternal || false]
  );
  return rows[0];
};

const listComments = async (ticketId) => {
  const { rows } = await query(
    `SELECT cm.id, cm.comment, cm.is_internal, cm.created_at,
            u.full_name AS author_name, u.role AS author_role
       FROM ticket_comments cm
       JOIN users u ON u.id = cm.author_id
      WHERE cm.ticket_id = $1
      ORDER BY cm.created_at ASC`,
    [ticketId]
  );
  return rows;
};

module.exports = {
  insert,
  ticketCodeExists,
  countAll,
  findById,
  listByStudent,
  countByStudent,
  countCreatedAfter,
  listByDepartment,
  adminSummary,
  listOverdue,
  listCampusWide,
  updateStatus,
  reopen,
  insertComment,
  listComments
};
