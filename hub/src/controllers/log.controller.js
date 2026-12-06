const config = require('../config');
const logService = require('../services/log.service');
const { ok } = require('../utils/response');

function getLogs(req, res) {
  const registrationId = req.query.registrationId
    ? String(req.query.registrationId).trim()
    : undefined;
  const logs = logService.query({ registrationId });

  return res.status(200).json({
    success: true,
    service: config.serviceName,
    registrationId: registrationId ?? null,
    count: logs.length,
    logs,
  });
}

function clearLogs(req, res) {
  logService.clear();
  return ok(res, { message: 'Logs cleared', data: { cleared: true } });
}

module.exports = { getLogs, clearLogs };
