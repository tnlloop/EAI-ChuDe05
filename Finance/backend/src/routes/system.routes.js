const router = require('express').Router();
const healthController = require('../controllers/health.controller');
const logController = require('../controllers/log.controller');

router.get('/', healthController.info);
router.get('/health', healthController.health);
router.get('/logs', logController.getLogs);
router.delete('/logs', logController.clearLogs);

module.exports = router;
