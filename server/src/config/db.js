const { Pool } = require('pg');
const { DATABASE_URL, NODE_ENV } = require('./constants');

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env and configure it.');
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

pool.on('error', (err) => {
  console.error('[db] Unexpected pool error:', err.message);
});

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  // Dedicated client for transactions / SELECT ... FOR UPDATE
  getClient: () => pool.connect()
};
