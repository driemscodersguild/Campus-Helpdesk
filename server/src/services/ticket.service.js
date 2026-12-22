// Ticket creation: 5/day rate limit → auto-routing → unique code → insert (docs/06 §4.1).
const ticketRepo = require('../repositories/ticket.repo');
const userRepo = require('../repositories/user.repo');
const notificationRepo = require('../repositories/notification.repo');
const departmentRepo = require('../repositories/department.repo');
const emailService = require('./email.service');
const { uploadImage } = require('../config/cloudinary');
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

async function create(studentId, input, file) {
  const usedToday = await ticketRepo.countCreatedAfter(studentId, startOfToday());
  if (usedToday >= DAILY_TICKET_LIMIT) {
    const err = new Error(`Daily ticket limit reached (${DAILY_TICKET_LIMIT} tickets/day)`);
    err.status = 429;
    err.code = 'DAILY_LIMIT_REACHED';
    throw err;
  }

  const routing = await routeTicket(input.categoryId);

  // Photo first: a failed upload aborts before any DB row exists (no orphan
  // ticket). A failed ticket insert can leave an unused Cloudinary asset —
  // harmless and rare (unique-code retry path).
  let photoUrl = null;
  if (file) {
    try {
      const uploaded = await uploadImage(file.buffer);
      photoUrl = uploaded.secure_url;
    } catch (uploadErr) {
      console.error('[photo] cloudinary upload failed:', uploadErr);
      const err = new Error('Photo upload failed — please try again');
      err.status = 502;
      err.code = 'PHOTO_UPLOAD_FAILED';
      err.expose = true;
      throw err;
    }
  }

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
        photoUrl,
        priority: routing.priority,
        categoryId: input.categoryId,
        departmentId: routing.departmentId,
        studentId,
        isEscalated: routing.isEscalated
      });
      // In-app alert to dept staff + HOD (docs/02 §4, docs/03 LLD pattern).
      // eslint-disable-next-line no-await-in-loop
      await notificationRepo.insertForDept(routing.departmentId, {
        ticketId: ticket.id,
        title: 'New Ticket in Your Department',
        message: `New ticket ${ticket.ticket_code} "${ticket.title}" routed to ${routing.departmentName}.`,
        type: 'INFO'
      });

      // docs/02 §6: confirmation email to student + queue assignment to dept.
      // Fire-and-forget — never blocks or fails the response.
      // eslint-disable-next-line no-await-in-loop
      const student = await userRepo.findById(studentId);
      emailService.ticketCreated(student.email, student.full_name, ticket, routing.departmentName);
      if (routing.departmentEmail) {
        emailService.ticketAssigned(routing.departmentEmail, ticket, routing.departmentName);
      }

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

// ── Deterministic state machine (docs/03 §2.1, minus the LLD's ESCALATED
// pseudo-state — the DB enum has `is_escalated` instead; CLOSED reopens per
// docs/06 §4.5 + docs/10 even though the LLD marks it terminal).
const ALLOWED_TRANSITIONS = {
  OPEN: { allowedRoles: ['staff', 'hod'], nextStates: ['ASSIGNED', 'IN_PROGRESS'] },
  ASSIGNED: { allowedRoles: ['staff', 'hod'], nextStates: ['IN_PROGRESS', 'OPEN'] },
  IN_PROGRESS: { allowedRoles: ['staff', 'hod'], nextStates: ['RESOLVED', 'ASSIGNED'] },
  RESOLVED: { allowedRoles: ['student', 'hod'], nextStates: ['CLOSED', 'REOPENED'] },
  REOPENED: { allowedRoles: ['staff', 'hod'], nextStates: ['IN_PROGRESS', 'ASSIGNED'] },
  CLOSED: { allowedRoles: ['student', 'hod'], nextStates: ['REOPENED'] }
};

function validateTransition(currentStatus, targetStatus, userRole) {
  const rules = ALLOWED_TRANSITIONS[currentStatus];
  if (!rules) {
    const err = new Error(`Invalid current status: ${currentStatus}`);
    err.status = 409;
    err.code = 'INVALID_STATUS';
    throw err;
  }
  if (!rules.nextStates.includes(targetStatus)) {
    const err = new Error(`Illegal state transition from ${currentStatus} to ${targetStatus}`);
    err.status = 409;
    err.code = 'ILLEGAL_TRANSITION';
    throw err;
  }
  if (!rules.allowedRoles.includes(userRole)) {
    const err = new Error(`Role ${userRole} is not authorized to move this ticket to ${targetStatus}`);
    err.status = 403;
    err.code = 'TRANSITION_FORBIDDEN';
    throw err;
  }
}

// Shared access gate for detail/comments/status: owner student, dept staff, HOD.
async function getAccessibleTicket(user, id) {
  const ticket = await ticketRepo.findById(id);
  if (!ticket) {
    const err = new Error('Ticket not found');
    err.status = 404;
    err.code = 'TICKET_NOT_FOUND';
    throw err;
  }

  let allowed = false;
  let me = null;
  if (user.role === 'hod') {
    allowed = true;
  } else if (user.role === 'student') {
    allowed = ticket.student_id === user.id;
  } else if (user.role === 'staff') {
    me = await userRepo.findById(user.id);
    allowed = !!me && me.department_id === ticket.department_id;
  }

  if (!allowed) {
    const err = new Error('You do not have access to this ticket');
    err.status = 403;
    err.code = 'TICKET_ACCESS_DENIED';
    throw err;
  }
  return { ticket, me };
}

// Staff claim + status move with optional technician note (docs/06 §5.2).
async function updateStatus(user, id, { status: target, comment }) {
  const { ticket, me } = await getAccessibleTicket(user, id);
  validateTransition(ticket.status, target, user.role);

  const patch = {};
  if (me && !ticket.assigned_staff_id) patch.assignedStaffId = user.id; // first touch = claim

  const updated = await ticketRepo.updateStatus(id, target, patch);
  if (comment) {
    await ticketRepo.insertComment({ ticketId: id, authorId: user.id, comment });
  }

  // Status-change alert to the owning student (docs/06 §5.2; email is Step 5).
  const actor = me || (await userRepo.findById(user.id));
  await notificationRepo.insert({
    userId: ticket.student_id,
    ticketId: id,
    title: 'Ticket Status Updated',
    message: `Your ticket ${ticket.ticket_code} has been marked ${target} by ${actor.full_name}.`,
    type: 'STATUS_CHANGE'
  });

  // docs/02 §6 row 2: status-change email to student (fire-and-forget).
  const owner = await userRepo.findById(ticket.student_id);
  emailService.statusChanged(owner.email, owner.full_name, ticket, target, actor.full_name);

  return {
    ticketId: updated.id,
    status: updated.status,
    resolvedAt: updated.resolved_at || null
  };
}

// Append a comment (owner/staff/HOD may all write; internal filtering on read).
async function addComment(user, id, text) {
  const { ticket } = await getAccessibleTicket(user, id);
  const row = await ticketRepo.insertComment({ ticketId: ticket.id, authorId: user.id, comment: text });
  const author = await userRepo.findById(user.id);
  return {
    id: row.id,
    authorName: author.full_name,
    authorRole: user.role,
    comment: row.comment,
    isInternal: row.is_internal,
    createdAt: row.created_at
  };
}

// Student owner reopens a RESOLVED/CLOSED ticket (docs/06 §4.5, docs/10).
async function reopen(user, id, reason) {
  const ticket = await ticketRepo.findById(id);
  if (!ticket) {
    const err = new Error('Ticket not found');
    err.status = 404;
    err.code = 'TICKET_NOT_FOUND';
    throw err;
  }
  if (ticket.student_id !== user.id) {
    const err = new Error('Only the ticket owner can reopen this ticket');
    err.status = 403;
    err.code = 'TICKET_ACCESS_DENIED';
    throw err;
  }
  validateTransition(ticket.status, 'REOPENED', user.role);

  const updated = await ticketRepo.reopen(id);
  await ticketRepo.insertComment({
    ticketId: id,
    authorId: user.id,
    comment: `Reopen reason: ${reason}`
  });

  // Alert the assigned technician + HOD (docs/06 §4.5).
  const student = await userRepo.findById(user.id);
  await notificationRepo.insertForDept(ticket.department_id, {
    ticketId: id,
    title: 'Ticket Reopened',
    message: `Ticket ${ticket.ticket_code} was reopened by ${student.full_name}.`,
    type: 'STATUS_CHANGE'
  });

  // docs/02 §6 row 3: reopen alert email to Staff & HOD (fire-and-forget).
  const dept = await departmentRepo.findById(ticket.department_id);
  const hodEmails = await userRepo.findEmailsByRole('hod');
  emailService.ticketReopened(
    [dept && dept.email, ...hodEmails].filter(Boolean),
    ticket,
    student.full_name
  );

  return { ticketId: updated.id, status: updated.status, reopenCount: updated.reopen_count };
}

// Detail with comments; internal notes filtered out for students (docs/06 §4.3).
async function detail(user, id) {
  const { ticket } = await getAccessibleTicket(user, id);
  let comments = await ticketRepo.listComments(ticket.id);
  if (user.role === 'student') comments = comments.filter((c) => !c.is_internal);
  return { ticket, comments };
}

module.exports = { create, listOwn, detail, updateStatus, addComment, reopen };
