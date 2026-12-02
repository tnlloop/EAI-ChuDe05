const router = require('express').Router();

// API nghiệp vụ của Finance
router.use(require('./fee.routes'));

module.exports = router;
