// POST /auth/login (public), GET /auth/me (protected) — docs/06 §2.
const router = require('express').Router();
const validate = require('../middlewares/validate.middleware');
const authenticate = require('../middlewares/auth.middleware');
const { loginSchema } = require('../utils/validation.schemas');
const authController = require('../controllers/auth.controller');

router.post('/login', validate(loginSchema), authController.login);
router.get('/me', authenticate, authController.me);

module.exports = router;
