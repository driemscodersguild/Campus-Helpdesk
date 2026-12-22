// Active categories joined with their department (docs/06 §3.1).
const { query } = require('../config/db');

const listActive = async () => {
  const { rows } = await query(
    `SELECT c.id, c.name,
            c.department_id AS "departmentId",
            d.name AS "departmentName",
            c.default_priority AS "defaultPriority"
       FROM ticket_categories c
       JOIN departments d ON d.id = c.department_id
      ORDER BY c.name`
  );
  return rows;
};

// Single category + destination department for routing (docs/03 §2.2).
const findById = async (id) => {
  const { rows } = await query(
    `SELECT c.id, c.name, c.department_id, c.default_priority,
            d.name AS department_name, d.email AS department_email
       FROM ticket_categories c
       JOIN departments d ON d.id = c.department_id
      WHERE c.id = $1`,
    [id]
  );
  return rows[0] || null;
};

module.exports = { listActive, findById };
