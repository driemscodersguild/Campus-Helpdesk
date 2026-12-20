// GET /categories (public or authenticated) — docs/06 §3.1.
const router = require('express').Router();
const categoryController = require('../controllers/category.controller');

router.get('/', categoryController.list);

module.exports = router;
