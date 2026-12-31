// Email templates + dispatch (docs/02 §6 blueprint, docs/10 Step 5 tasks 2/3).
// dispatch() is fire-and-forget: a dead SMTP server logs the failure and moves
// on — the API response never waits on it and never fails because of it.
const { sendMail } = require('../config/mailer');

const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:5173';

// Structured error label for SK regression debugging
const ERROR_LABELS = {
  TICKET_CREATED: 'ticket-created',
  TICKET_ASSIGNED: 'ticket-assigned',
  STATUS_CHANGED: 'status-changed',
  TICKET_REOPENED: 'ticket-reopened',
  SLA_BREACH: 'sla-breach',
};

const dispatch = (label, mail) => {
  const errorLabel = ERROR_LABELS[label] || label;
  sendMail(mail).catch((err) => {
    console.error(`[email] ${errorLabel} failed:`, {
      message: err.message,
      code: err.code,
      command: err.command,
      response: err.response,
    });
  });
};

const footer = (ticket) =>
  `\n\nDepartment: ${ticket.department_name || 'see ticket'}\nRoom: ${ticket.room}\nView ticket: ${FRONTEND}/tickets/${ticket.id}\n\n- DRIEMS Campus Helpdesk`;

// docs/02 §6 row 1: Ticket Created -> student confirmation.
const ticketCreated = (to, name, ticket, deptName) =>
  dispatch('ticket-created', {
    to,
    subject: `[DRIEMS Helpdesk] Ticket Logged: #${ticket.ticket_code} - ${ticket.title}`,
    text: `Hi ${name},\n\nYour ticket has been logged and routed to ${deptName} queue. Expected resolution window: 48 hours.${footer({ ...ticket, department_name: deptName })}`
  });

// docs/10 Step 5 template "assignment -> staff": new ticket lands in the
// department queue (sent to the department address from docs/05).
const ticketAssigned = (to, ticket, deptName) =>
  dispatch('ticket-assigned', {
    to,
    subject: `[DRIEMS Helpdesk] New Ticket Assigned: #${ticket.ticket_code} - ${ticket.title}`,
    text: `A new ticket has been assigned to ${deptName}.\n\nPriority: ${ticket.priority}${footer({ ...ticket, department_name: deptName })}`
  });

// docs/02 §6 row 2: Status Changed -> student (every transition).
const statusChanged = (to, name, ticket, status, actorName) =>
  dispatch('status-changed', {
    to,
    subject: `[DRIEMS Helpdesk] Update on Ticket #${ticket.ticket_code}: ${status}`,
    text: `Hi ${name},\n\nYour ticket ${ticket.ticket_code} is now ${status} (updated by ${actorName}).\n\nCurrent status: ${status}${footer(ticket)}`
  });

// docs/02 §6 row 3: Ticket Reopened -> Staff & HOD.
const ticketReopened = (recipients, ticket, studentName) =>
  dispatch('ticket-reopened', {
    to: recipients.join(', '),
    subject: `[ALERT] Ticket #${ticket.ticket_code} Reopened by Student`,
    text: `Ticket ${ticket.ticket_code} "${ticket.title}" was reopened by ${studentName}.\n\nPlease review the reopen reason and resume work.${footer(ticket)}`
  });

// docs/02 §6 row 4: 48-Hour SLA Breach -> HOD & Dept Lead (wired to the cron
// job in the SLA-watcher PR).
const slaBreach = (recipients, ticket, hoursPending) =>
  dispatch('sla-breach', {
    to: recipients.join(', '),
    subject: `[OVERDUE ESCALATION] Ticket #${ticket.ticket_code} pending for >48h`,
    text: `Ticket ${ticket.ticket_code} "${ticket.title}" has been pending for ${hoursPending} hours.\n\nPriority: ${ticket.priority} | Status: ${ticket.status}${footer(ticket)}`
  });

module.exports = { ticketCreated, ticketAssigned, statusChanged, ticketReopened, slaBreach };
