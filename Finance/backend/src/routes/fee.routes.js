const router = require('express').Router();
const controller = require('../controllers/fee.controller');

router.post('/fees', controller.create);
router.get('/fees', controller.getAll);
router.get('/fees/:id', controller.getOne);
router.delete('/fees', controller.clearAll);

module.exports = router;
