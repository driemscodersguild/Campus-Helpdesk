// GET /admin/reports/monthly (JSON) + /monthly/csv download (docs/06 §6.2,
// docs/10 Step 4 tasks 1 & 3). HOD-only enforced in the route.
const reportRepo = require('../repositories/report.repo');
const { csvRow } = require('../utils/csvExporter.util');

// [start, end) window; month 12 rolls into next January.
const periodBounds = (year, month) => {
  const pad = (n) => String(n).padStart(2, '0');
  const start = `${year}-${pad(month)}-01T00:00:00.000Z`;
  const end = month === 12
    ? `${year + 1}-01-01T00:00:00.000Z`
    : `${year}-${pad(month + 1)}-01T00:00:00.000Z`;
  return { start, end };
};

exports.monthly = async (req, res, next) => {
  try {
    const { year, month } = req.query;
    const { start, end } = periodBounds(year, month);
    const [summary, departments] = await Promise.all([
      reportRepo.monthlySummary(start, end),
      reportRepo.monthlyByDepartment(start, end)
    ]);

    const breachPct = summary.total > 0
      ? Number(((summary.sla_breached / summary.total) * 100).toFixed(1))
      : 0;

    return res.status(200).json({
      success: true,
      message: 'Monthly report fetched',
      data: {
        period: { year, month },
        summary: {
          total: summary.total,
          counts: {
            OPEN: summary.open,
            ASSIGNED: summary.assigned,
            IN_PROGRESS: summary.in_progress,
            RESOLVED: summary.resolved,
            CLOSED: summary.closed,
            REOPENED: summary.reopened
          },
          avgResolutionHours: summary.avg_resolution_hours === null ? null : Number(summary.avg_resolution_hours),
          slaBreached: summary.sla_breached,
          slaBreachPct: breachPct
        },
        departments: departments.map((d) => ({
          departmentName: d.department_name,
          total: d.total,
          resolved: d.resolved,
          avgResolutionHours: d.avg_resolution_hours === null ? null : Number(d.avg_resolution_hours),
          slaBreached: d.sla_breached
        }))
      }
    });
  } catch (err) {
    return next(err);
  }
};

exports.monthlyCsv = async (req, res, next) => {
  try {
    const { year, month } = req.query;
    const { start, end } = periodBounds(year, month);
    const rows = await reportRepo.monthlyTickets(start, end);
    const pad = (n) => String(n).padStart(2, '0');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="DRIEMS_Helpdesk_Report_${year}_${pad(month)}.csv"`
    );

    // Stream row-by-row — never one giant string (docs/10 Step 4 task 2).
    res.write(csvRow(['Ticket Code', 'Created At', 'Department', 'Status', 'Resolution Hours', 'SLA Breach']));
    rows.forEach((t) => {
      res.write(csvRow([
        t.ticket_code,
        t.created_at.toISOString(),
        t.department_name,
        t.status,
        t.resolution_hours,
        t.sla_breach ? 'YES' : 'NO'
      ]));
    });
    return res.end();
  } catch (err) {
    return next(err);
  }
};
