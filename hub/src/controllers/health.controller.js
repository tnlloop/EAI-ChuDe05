const config = require('../config');

function health(req, res) {
  const enabledTargets = config.getEnabledTargets().map((t) => ({
    service: t.service,
    url: t.url,
  }));

  return res.status(200).json({
    service: config.serviceName,
    status: 'UP',
    port: config.port,
    notificationEnabled: config.isNotificationEnabled(),
    connectionCount: config.getConnectionCount(),
    enabledTargets,
    uptimeSeconds: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
}

function info(req, res) {
  return res.status(200).json({
    service: config.serviceName,
    description: config.description,
    status: 'UP',
    health: `http://localhost:${config.port}/health`,
    routes: `http://localhost:${config.port}/routes`,
    events: `http://localhost:${config.port}/events`,
    logs: `http://localhost:${config.port}/logs`,
  });
}

module.exports = { health, info };
