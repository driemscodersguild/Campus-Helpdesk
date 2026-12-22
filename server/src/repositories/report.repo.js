// Monthly report queries (docs/10 Step 4, docs/06 §6.2).
// Range is passed as two timestamptz bounds: [start, end).
const { query } = require('../config/db');

// KPI row: counts by status, avg resolution hours (resolved only), SLA breach
// count = resolved slower than 48h + still-unresolved older than 48h (docs/03
// SLA window; is_escalated is not usable yet — the cron lands in Step 5).
const monthlySummary = async (start, end) => {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'OPEN')::int AS open,
            COUNT(*) FILTER (WHERE status = 'ASSIGNED')::int AS assigned,
            COUNT(*) FILTER (WHERE status = 'IN_PROGRESS')::int AS in_progress,
            COUNT(*) FILTER (WHERE status = 'RESOLVED')::int AS resolved,
            COUNT(*) FILTER (WHERE status = 'CLOSED')::int AS closed,
            COUNT(*) FILTER (WHERE status = 'REOPENED')::int AS reopened,
            ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600)::numeric, 1)
              AS avg_resolution_hours,
            COUNT(*) FILTER (
              WHERE COALESCE(resolved_at, NOW()) - created_at > INTERVAL '48 hours'
            )::int AS sla_breached
       FROM tickets
      WHERE created_at >= $1 AND created_at < $2`,
    [start, end]
  );
  return rows[0];
};

// Per-department breakdown for the same window (docs/10 Step 4 task 1).
const monthlyByDepartment = async (start, end) => {
  const { rows } = await query(
    `SELECT d.name AS department_name,
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE t.resolved_at IS NOT NULL)::int AS resolved,
            ROUND(AVG(EXTRACT(EPOCH FROM (t.resolved_at - t.created_at)) / 3600)::numeric, 1)
              AS avg_resolution_hours,
            COUNT(*) FILTER (
              WHERE COALESCE(t.resolved_at, NOW()) - t.created_at > INTERVAL '48 hours'
            )::int AS sla_breached
       FROM tickets t
       JOIN departments d ON d.id = t.department_id
      WHERE t.created_at >= $1 AND t.created_at < $2
      GROUP BY d.name
      ORDER BY d.name`,
    [start, end]
  );
  return rows;
};

// Row source for the CSV export (docs/06 §6.2: codes, dates, departments,
// resolution durations, SLA breach markers).
const monthlyTickets = async (start, end) => {
  const { rows } = await query(
    `SELECT t.ticket_code, t.created_at, d.name AS department_name, t.status,
            CASE WHEN t.resolved_at IS NOT NULL
                 THEN ROUND(EXTRACT(EPOCH FROM (t.resolved_at - t.created_at)) / 3600, 1)
            END AS resolution_hours,
            (COALESCE(t.resolved_at, NOW()) - t.created_at > INTERVAL '48 hours') AS sla_breach
       FROM tickets t
       JOIN departments d ON d.id = t.department_id
      WHERE t.created_at >= $1 AND t.created_at < $2
      ORDER BY t.created_at ASC`,
    [start, end]
  );
  return rows;
};

module.exports = { monthlySummary, monthlyByDepartment, monthlyTickets };
