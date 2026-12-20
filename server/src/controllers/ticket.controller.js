// POST /tickets (docs/06 §4.1), GET list/detail (docs/06 §4.2/§4.3).
const { success } = require('../utils/response.util');
const ticketService = require('../services/ticket.service');

exports.create = async (req, res, next) => {
  try {
    const { ticket, departmentName } = await ticketService.create(req.user.id, req.body);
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
