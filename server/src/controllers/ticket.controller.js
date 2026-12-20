// POST /tickets handler (docs/06 §4.1).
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
