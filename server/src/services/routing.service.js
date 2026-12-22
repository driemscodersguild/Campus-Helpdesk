// Category → department auto-routing + urgent/safety escalation (docs/03 §2.2, docs/02 §4).
const categoryRepo = require('../repositories/category.repo');

// A ticket is "safety critical" if the category or its destination department
// matches these keywords → immediate CRITICAL priority + HOD escalation flag.
const SAFETY_KEYWORDS = ['safety', 'fire', 'emergency'];

async function routeTicket(categoryId) {
  const category = await categoryRepo.findById(categoryId);
  if (!category) {
    const err = new Error('Invalid ticket category specified');
    err.status = 400;
    err.code = 'INVALID_CATEGORY';
    throw err;
  }

  const haystack = `${category.name} ${category.department_name}`.toLowerCase();
  const isSafety = SAFETY_KEYWORDS.some((kw) => haystack.includes(kw));

  return {
    departmentId: category.department_id,
    departmentName: category.department_name,
    departmentEmail: category.department_email,
    priority: isSafety ? 'CRITICAL' : category.default_priority || 'MEDIUM',
    isEscalated: isSafety // instantly flag for HOD intervention
  };
}

module.exports = { routeTicket };
