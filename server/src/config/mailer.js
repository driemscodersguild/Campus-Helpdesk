// Nodemailer transporter (docs/10 Step 5 task 1): Gmail SMTP, connection
// pooling enabled. Missing SMTP_* config degrades to a logged no-op — the API
// never fails because email is down (docs/10 task 3: fire-and-forget).
// SMTP_* stays in git-ignored .env (see .env.example).
const nodemailer = require('nodemailer');

const host = process.env.SMTP_HOST;
const port = Number(process.env.SMTP_PORT) || 587;
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;

// Configured as soon as a host exists; AUTH only when user+pass are both set
// (local test sinks and open relays need none).
const transporter = host
  ? nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      pool: true,
      maxConnections: 5,
      ...(user && pass ? { auth: { user, pass } } : {})
    })
  : null;

const isConfigured = () => Boolean(transporter);

const sendMail = async (options) => {
  if (!transporter) {
    console.warn('[email] SMTP not configured (SMTP_HOST empty) — skipping send');
    return { skipped: true };
  }
  return transporter.sendMail({
    from: user || 'DRIEMS Helpdesk <no-reply@driems.edu.in>',
    ...options
  });
};

module.exports = { isConfigured, sendMail };
