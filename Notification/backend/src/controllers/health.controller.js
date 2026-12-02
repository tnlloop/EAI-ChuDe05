const config = require('../config');

/** GET /health */
function health(req, res) {
  return res.status(200).json({
    service: config.serviceName,
    status: 'UP',
    port: config.port,
    uptimeSeconds: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
}

/** GET / — thông tin dịch vụ */
function info(req, res) {
  return res.status(200).json({
    service: config.serviceName,
    description: config.description,
    status: 'UP',
    docs: `http://localhost:${config.port}/api-docs`,
    health: `http://localhost:${config.port}/health`,
  });
}

module.exports = { health, info };
