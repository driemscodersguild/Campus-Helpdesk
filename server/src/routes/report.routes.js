// Monthly report routes (docs/06 §6.2, docs/10 Step 4) — HOD only.
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const authenticate = require('../middlewares/auth.middleware');
const requireRole = require('../middlewares/role.middleware');
const { reportQuerySchema } = require('../utils/validation.schemas');
const reportController = require('../controllers/report.controller');

router.get(
  '/monthly',
  authenticate,
  requireRole('hod'),
  validate(reportQuerySchema, 'query'),
  reportController.monthly
);
router.get(
  '/monthly/csv',
  authenticate,
  requireRole('hod'),
  validate(reportQuerySchema, 'query'),
  reportController.monthlyCsv
);

module.exports = router;
