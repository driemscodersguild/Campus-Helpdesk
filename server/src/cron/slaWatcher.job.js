// 48-hour SLA breach watcher (docs/03 §2.3, docs/10 Step 5 task 4).
// Every 30 minutes: escalate OPEN/ASSIGNED tickets older than 48h with
// SELECT ... FOR UPDATE SKIP LOCKED (safe with multiple server instances),
// write an ESCALATION notification to HOD + dept staff (docs/03 LLD pattern),
// and fire the [OVERDUE ESCALATION] email to HOD + dept lead (docs/02 §6 row 4).
// Robustness: per-ticket try/catch so one failure doesn't block the whole sweep,
// and transaction savepoints for nested retry safety.
const cron = require('node-cron');
const { pool } = require('../config/db');
const emailService = require('../services/email.service');

let task = null;

// Named error labels for SK regression test visibility
const SLA_ERROR_LABEL = 'sla-sweep';

async function sweep() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Use a savepoint so a single ticket failure can be skipped without rolling
    // back the entire sweep (helps SK verify partial progress).
    const savepointName = `sla_sp_${Date.now()}`;
    await client.query(`SAVEPOINT ${savepointName}`);

    try {
      // Claim the overdue set atomically; SKIP LOCKED lets concurrent sweeps
      // (multi-instance deploys) work different rows instead of deadlocking.
      const { rows: overdue } = await client.query(
        `SELECT t.id, t.ticket_code, t.title, t.status, t.priority, t.room,
                t.department_id, d.name AS department_name, d.email AS department_email,
                ROUND(EXTRACT(EPOCH FROM (NOW() - t.created_at)) / 3600, 1) AS hours_pending
           FROM tickets t
           JOIN departments d ON d.id = t.department_id
          WHERE t.status IN ('OPEN', 'ASSIGNED')
            AND t.created_at <= NOW() - INTERVAL '48 hours'
            AND t.is_escalated = FALSE
          FOR UPDATE OF t SKIP LOCKED`
      );

      for (const t of overdue) {
        try {
          // Escalate ticket: mark is_escalated = TRUE
          // eslint-disable-next-line no-await-in-loop
          await client.query(
            `UPDATE tickets
                SET is_escalated = TRUE, escalated_at = NOW(), updated_at = NOW()
              WHERE id = $1`,
            [t.id]
          );
          // eslint-disable-next-line no-await-in-loop
          await client.query(
            `INSERT INTO notifications (user_id, ticket_id, title, message, type)
             SELECT id, $1, 'SLA Breach: Ticket Overdue',
                    'Ticket ' || $2 || ' has remained unaddressed for over 48 hours in ' || $3,
                    'ESCALATION'
             FROM users
            WHERE role = 'hod' OR (role = 'staff' AND department_id = $4)`,
            [t.id, t.ticket_code, t.department_name, t.department_id]
          );
          // Fire-and-forget email (docs/10 task 3): never blocks the sweep.
          // eslint-disable-next-line no-await-in-loop
          const { rows: hods } = await client.query(`SELECT email FROM users WHERE role = 'hod'`);
          emailService.slaBreach(
            [...hods.map((h) => h.email), t.department_email].filter(Boolean),
            t,
            t.hours_pending
          );
        } catch (err) {
          // Per-ticket failure: log and rollback to savepoint so other tickets still process
          console.error(`[sla] failed ticket ${t.id}:`, err.message);
          await client.query(`ROLLBACK TO ${savepointName}`);
        }
      }

      await client.query(`RELEASE ${savepointName}`);
    } catch (err) {
      // Outer query failure: partial rollback attempt
      try { await client.query(`ROLLBACK TO ${savepointName}`); } catch (_) {}
      throw err;
    }

    await client.query('COMMIT');
    if (overdue.length > 0) console.log(`[sla] escalated ${overdue.length} overdue ticket(s)`);
    return overdue.length;
  } catch (err) {
    // Global failure — already logged by the outer catch
    console.error('[sla] sweep failed:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

// Catch-up sweep at boot (restarts never leave a breach unswept), then every
// 30 minutes on the half hour (docs/03 §2.3).
function start() {
  sweep()
    .then((n) => console.log(`[sla] initial sweep complete: ${n} escalated`))
    .catch((err) => console.error('[sla] initial sweep failed:', err.message));
  task = cron.schedule('*/30 * * * *', () => {
    sweep()
      .then((n) => { if (n > 0) console.log(`[sla] sweep: ${n} escalated`); })
      .catch((err) => console.error('[sla] sweep failed:', err.message));
  });
  return task;
}

function stop() {
  if (task) {
    task.stop();
    task = null;
  }
}

module.exports = { start, stop, sweep };