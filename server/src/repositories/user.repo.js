// Parameterized SQL for users (docs/10 §5.1 step 2).
const { query } = require('../config/db');

const findByEmail = async (email) => {
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
};

const findById = async (id) => {
  const { rows } = await query(
    `SELECT u.id, u.full_name, u.email, u.role, u.department_id,
            d.name AS department_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
      WHERE u.id = $1`,
    [id]
  );
  return rows[0] || null;
};

// Email fan-out helper for alerts (e.g. all HODs on reopen/SLA breach).
const findEmailsByRole = async (role) => {
  const { rows } = await query('SELECT email FROM users WHERE role = $1', [role]);
  return rows.map((r) => r.email);
};

module.exports = { findByEmail, findById, findEmailsByRole };
