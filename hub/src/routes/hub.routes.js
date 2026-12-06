const express = require('express');
const hubController = require('../controllers/hub.controller');

const router = express.Router();

router.post('/events', hubController.postEvent);
router.get('/events', hubController.listEvents);
router.get('/events/:id', hubController.getEvent);
router.delete('/events', hubController.clearEvents);
router.get('/routes', hubController.getRoutes);

module.exports = router;
