const router = require('express').Router();
const controller = require('../controllers/enrollment.controller');

router.post('/enrollments', controller.create);
router.get('/enrollments', controller.getAll);
router.get('/enrollments/:id', controller.getOne);
router.delete('/enrollments', controller.clearAll);

module.exports = router;
