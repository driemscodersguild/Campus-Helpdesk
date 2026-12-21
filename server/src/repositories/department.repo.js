// Departments lookup (docs/05).
const { query } = require('../config/db');

const findById = async (id) => {
  const { rows } = await query('SELECT id, name, email FROM departments WHERE id = $1', [id]);
  return rows[0] || null;
};

module.exports = { findById };
