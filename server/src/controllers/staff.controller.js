// GET /staff/tickets — department queue (docs/06 §5.1).
const { success } = require('../utils/response.util');
const ticketRepo = require('../repositories/ticket.repo');
const userRepo = require('../repositories/user.repo');
const departmentRepo = require('../repositories/department.repo');

exports.queue = async (req, res, next) => {
  try {
    const { status, priority, assignedToMe, departmentId } = req.query;
    let scopeDeptId = null;
    let departmentName = 'All Departments';

    if (req.user.role === 'staff') {
      // Staff are always locked to their own department (docs/08 RBAC).
      const me = await userRepo.findById(req.user.id);
      scopeDeptId = me.department_id;
      departmentName = me.department_name || 'Unknown Department';
    } else if (departmentId) {
      // HOD may scope to one department.
      const dept = await departmentRepo.findById(departmentId);
      if (!dept) {
        const err = new Error('Department not found');
        err.status = 404;
        err.code = 'DEPARTMENT_NOT_FOUND';
        throw err;
      }
      scopeDeptId = dept.id;
      departmentName = dept.name;
    }

    const rows = await ticketRepo.listByDepartment(scopeDeptId, {
      status,
      priority,
      assignedToMe,
      userId: req.user.id
    });

    return success(
      res,
      {
        departmentName,
        tickets: rows.map((t) => ({
          id: t.id,
          ticketCode: t.ticket_code,
          title: t.title,
          room: t.room,
          status: t.status,
          priority: t.priority,
          isEscalated: t.is_escalated,
          hoursOpen: Number(t.hours_open),
          studentName: t.student_name,
          createdAt: t.created_at
        }))
      },
      'Department queue fetched'
    );
  } catch (err) {
    return next(err);
  }
};
