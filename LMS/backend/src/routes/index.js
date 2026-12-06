const router = require('express').Router();

// API nghiệp vụ của LMS
router.use(require('./enrollment.routes'));

module.exports = router;
