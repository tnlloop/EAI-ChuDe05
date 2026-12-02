const router = require('express').Router();

// API nghiệp vụ của Notification
router.use(require('./notification.routes'));

module.exports = router;
