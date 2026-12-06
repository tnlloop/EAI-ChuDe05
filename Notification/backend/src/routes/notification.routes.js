const router = require('express').Router();
const controller = require('../controllers/notification.controller');

router.post('/notifications', controller.create);
router.get('/notifications', controller.getAll);
router.get('/notifications/:id', controller.getOne);
router.delete('/notifications', controller.clearAll);

module.exports = router;
