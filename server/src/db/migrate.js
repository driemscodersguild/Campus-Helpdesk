// Migration runner: applies schema.sql once, then seed.sql (idempotent).
// Usage: npm run migrate
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

async function run() {
  const client = await pool.connect();
  try {
    const { rows } = await client.query("SELECT to_regclass('public.departments') AS table_name");
    const schemaPath = path.join(__dirname, 'schema.sql');
    const seedPath = path.join(__dirname, 'seed.sql');

    if (rows[0].table_name) {
      console.log('[migrate] Schema already applied — skipping schema.sql');
    } else {
      console.log('[migrate] Applying schema.sql ...');
      await client.query(fs.readFileSync(schemaPath, 'utf8'));
      console.log('[migrate] Schema created.');
    }

    console.log('[migrate] Applying seed.sql (idempotent) ...');
    await client.query(fs.readFileSync(seedPath, 'utf8'));
    console.log('[migrate] Done. 5 departments, 15 categories, 5 users ready.');
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error('[migrate] FAILED:', err.message);
  process.exit(1);
});
