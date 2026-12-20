// Ticket creation: 5/day rate limit → auto-routing → unique code → insert (docs/06 §4.1).
const ticketRepo = require('../repositories/ticket.repo');
const userRepo = require('../repositories/user.repo');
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

// Own-ticket list with pagination (docs/06 §4.2).
async function listOwn(studentId, { status, page, limit } = {}) {
  const offset = (page - 1) * limit;
  const [rows, total] = await Promise.all([
    ticketRepo.listByStudent(studentId, { status, limit, offset }),
    ticketRepo.countByStudent(studentId, status)
  ]);
  const tickets = rows.map((t) => ({
    id: t.id,
    ticketCode: t.ticket_code,
    title: t.title,
    room: t.room,
    status: t.status,
    priority: t.priority,
    isEscalated: t.is_escalated,
    departmentName: t.department_name,
    createdAt: t.created_at
  }));
  return { tickets, total };
}

// Detail with access control: owner, same-department staff, or HOD (docs/06 §4.3).
async function detail(user, id) {
  const ticket = await ticketRepo.findById(id);
  if (!ticket) {
    const err = new Error('Ticket not found');
    err.status = 404;
    err.code = 'TICKET_NOT_FOUND';
    throw err;
  }

  let allowed = false;
  if (user.role === 'hod') {
    allowed = true;
  } else if (user.role === 'student') {
    allowed = ticket.student_id === user.id;
  } else if (user.role === 'staff') {
    const me = await userRepo.findById(user.id);
    allowed = !!me && me.department_id === ticket.department_id;
  }

  if (!allowed) {
    const err = new Error('You do not have access to this ticket');
    err.status = 403;
    err.code = 'TICKET_ACCESS_DENIED';
    throw err;
  }

  let comments = await ticketRepo.listComments(id);
  if (user.role === 'student') comments = comments.filter((c) => !c.is_internal);
  return { ticket, comments };
}

module.exports = { create, listOwn, detail };
