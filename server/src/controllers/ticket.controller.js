// Ticket handlers — docs/06 §4 (create/list/detail/comments/reopen) + §5.2 (status).
const { success } = require('../utils/response.util');
const ticketService = require('../services/ticket.service');

exports.create = async (req, res, next) => {
  try {
    const { ticket, departmentName } = await ticketService.create(req.user.id, req.body, req.file);
    return success(
      res,
      {
        ticketId: ticket.id,
        ticketCode: ticket.ticket_code,
        title: ticket.title,
        status: ticket.status,
        priority: ticket.priority,
        departmentName,
        room: ticket.room,
        photoUrl: ticket.photo_url || null,
        createdAt: ticket.created_at
      },
      `Ticket created and dispatched to ${departmentName} queue.`,
      201
    );
  } catch (err) {
    return next(err);
  }
};

exports.list = async (req, res, next) => {
  try {
    const { status, page, limit } = req.query;
    const { tickets, total } = await ticketService.listOwn(req.user.id, { status, page, limit });
    return success(res, {
      tickets,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    }, 'Tickets fetched');
  } catch (err) {
    return next(err);
  }
};

exports.detail = async (req, res, next) => {
  try {
    const { ticket, comments } = await ticketService.detail(req.user, Number(req.params.id));
    return success(res, {
      id: ticket.id,
      ticketCode: ticket.ticket_code,
      title: ticket.title,
      description: ticket.description,
      room: ticket.room,
      photoUrl: ticket.photo_url || null,
      status: ticket.status,
      priority: ticket.priority,
      isEscalated: ticket.is_escalated,
      reopenCount: ticket.reopen_count,
      department: { id: ticket.department_id, name: ticket.department_name },
      student: { id: ticket.student_id, fullName: ticket.student_name },
      assignedStaff: ticket.assigned_staff_id
        ? { id: ticket.assigned_staff_id, fullName: ticket.assigned_staff_name }
        : null,
      createdAt: ticket.created_at,
      updatedAt: ticket.updated_at,
      comments: comments.map((c) => ({
        id: c.id,
        authorName: c.author_name,
        authorRole: c.author_role,
        comment: c.comment,
        isInternal: c.is_internal,
        createdAt: c.created_at
      }))
    }, 'Ticket detail fetched');
  } catch (err) {
    return next(err);
  }
};

exports.updateStatus = async (req, res, next) => {
  try {
    const data = await ticketService.updateStatus(req.user, Number(req.params.id), req.body);
    return success(res, data, `Status updated to ${data.status}`);
  } catch (err) {
    return next(err);
  }
};

exports.addComment = async (req, res, next) => {
  try {
    const data = await ticketService.addComment(req.user, Number(req.params.id), req.body.comment);
    return success(res, data, 'Comment added', 201);
  } catch (err) {
    return next(err);
  }
};

exports.reopen = async (req, res, next) => {
  try {
    const data = await ticketService.reopen(req.user, Number(req.params.id), req.body.reason);
    return success(res, data, 'Ticket reopened. Assigned technician and HOD have been alerted.');
  } catch (err) {
    return next(err);
  }
};
