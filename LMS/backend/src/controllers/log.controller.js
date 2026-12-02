const logService = require('../services/log.service');
const config = require('../config');
const { ok } = require('../utils/response');

/** GET /logs?registrationId=... */
function getLogs(req, res) {
  const registrationId = req.query.registrationId ? String(req.query.registrationId).trim() : undefined;
  const logs = logService.query({ registrationId });
  // Khuôn theo tài liệu: { registrationId, logs } (kèm success/service/count cho thống nhất)
  return res.status(200).json({
    success: true,
    service: config.serviceName,
    registrationId: registrationId ?? null,
    count: logs.length,
    logs,
  });
}

/** DELETE /logs */
function clearLogs(req, res) {
  logService.clear();
  return ok(res, { message: 'Logs cleared', data: { cleared: true } });
}

module.exports = { getLogs, clearLogs };
