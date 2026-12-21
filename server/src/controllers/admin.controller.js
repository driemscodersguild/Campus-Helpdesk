// GET /admin/tickets — HOD dashboard (docs/06 §6.1).
const { success } = require('../utils/response.util');
const ticketRepo = require('../repositories/ticket.repo');
const departmentRepo = require('../repositories/department.repo');

const mapTicket = (t) => ({
  id: t.id,
  ticketCode: t.ticket_code,
  title: t.title,
  room: t.room,
  status: t.status,
  priority: t.priority,
  departmentName: t.department_name,
  studentName: t.student_name,
  hoursOpen: Number(t.hours_open ?? t.hours_pending ?? 0),
  isEscalated: t.is_escalated,
  createdAt: t.created_at
});

exports.dashboard = async (req, res, next) => {
  try {
    const { departmentId, status, isOverdue } = req.query;
    let scopeDeptId = null;

    if (departmentId) {
      const dept = await departmentRepo.findById(departmentId);
      if (!dept) {
        const err = new Error('Department not found');
        err.status = 404;
        err.code = 'DEPARTMENT_NOT_FOUND';
        throw err;
      }
      scopeDeptId = dept.id;
    }

    // summary + overdue ignore list filters (KPI/alert panels are scope-wide).
    const [summary, overdue, rows] = await Promise.all([
      ticketRepo.adminSummary(scopeDeptId),
      ticketRepo.listOverdue(scopeDeptId),
      ticketRepo.listCampusWide(scopeDeptId, { status, isOverdue })
    ]);

    return success(
      res,
      {
        summary: {
          totalOpen: summary.total_open,
          totalAssigned: summary.total_assigned,
          totalInProgress: summary.total_in_progress,
          totalResolved: summary.total_resolved,
          totalOverdue: summary.total_overdue
        },
        overdueTickets: overdue.map((t) => ({
          id: t.id,
          ticketCode: t.ticket_code,
          title: t.title,
          departmentName: t.department_name,
          room: t.room,
          status: t.status,
          hoursPending: Number(t.hours_pending),
          isEscalated: t.is_escalated
        })),
        tickets: rows.map(mapTicket)
      },
      'Admin dashboard fetched'
    );
  } catch (err) {
    return next(err);
  }
};
