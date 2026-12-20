// Ticket creation: 5/day rate limit → auto-routing → unique code → insert (docs/06 §4.1).
const ticketRepo = require('../repositories/ticket.repo');
const { routeTicket } = require('./routing.service');
const { DAILY_TICKET_LIMIT } = require('../config/constants');

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const generateCode = async () => {
  const year = new Date().getFullYear();
  let seq = (await ticketRepo.countAll()) + 1;
  for (let i = 0; i < 20; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const code = `TKT-${year}-${String(seq).padStart(4, '0')}`;
    // eslint-disable-next-line no-await-in-loop
    if (!(await ticketRepo.ticketCodeExists(code))) return code;
    seq += 1;
  }
  const err = new Error('Could not allocate a unique ticket code');
  err.status = 503;
  err.code = 'TICKET_CODE_UNAVAILABLE';
  throw err;
};

async function create(studentId, input) {
  const usedToday = await ticketRepo.countCreatedAfter(studentId, startOfToday());
  if (usedToday >= DAILY_TICKET_LIMIT) {
    const err = new Error(`Daily ticket limit reached (${DAILY_TICKET_LIMIT} tickets/day)`);
    err.status = 429;
    err.code = 'DAILY_LIMIT_REACHED';
    throw err;
  }

  const routing = await routeTicket(input.categoryId);

  // Retry covers the rare race where two creates pick the same code.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      // eslint-disable-next-line no-await-in-loop
      const ticket = await ticketRepo.insert({
        // eslint-disable-next-line no-await-in-loop
        ticketCode: await generateCode(),
        title: input.title,
        description: input.description,
        room: input.room,
        priority: routing.priority,
        categoryId: input.categoryId,
        departmentId: routing.departmentId,
        studentId,
        isEscalated: routing.isEscalated
      });
      return { ticket, departmentName: routing.departmentName };
    } catch (err) {
      if (err.code !== '23505') throw err; // not a unique-violation → real error
    }
  }
  const err = new Error('Could not allocate a unique ticket code');
  err.status = 503;
  err.code = 'TICKET_CODE_UNAVAILABLE';
  throw err;
}

module.exports = { create };
