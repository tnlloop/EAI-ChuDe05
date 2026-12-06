const express = require('express');
const systemRoutes = require('./system.routes');
const hubRoutes = require('./hub.routes');

const router = express.Router();

router.use('/', systemRoutes);
router.use('/', hubRoutes);

module.exports = router;
