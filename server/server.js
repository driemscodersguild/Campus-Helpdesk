require('dotenv').config();

const app = require('./src/app');
const db = require('./src/config/db');
const { PORT } = require('./src/config/constants');
const slaWatcher = require('./src/cron/slaWatcher.job');

const server = app.listen(PORT, () => {
  console.log(`[server] Campus Helpdesk API listening on port ${PORT}`);
  slaWatcher.start(); // catch-up sweep + every-30-min schedule (docs/03 §2.3)
});

async function shutdown(signal) {
  console.log(`\n[server] Received ${signal}. Closing gracefully...`);
  slaWatcher.stop(); // stop the cron before the pool goes away
  server.close(async () => {
    await db.pool.end();
    console.log('[server] Database pool closed. Bye.');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[server] Unhandled rejection:', reason);
});
