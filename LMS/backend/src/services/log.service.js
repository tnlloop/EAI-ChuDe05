const config = require('../config');
const logRepository = require('../repositories/log.repository');

/**
 * Log theo registrationId, dùng chung khuôn với toàn nhóm:
 * { time, registrationId, service, action, target, url, httpStatus, durationMs, error }
 * action: RECEIVED | SAVED | REJECTED | ERROR
 */
function record({
  registrationId = null,
  action,
  method = null,
  url = null,
  httpStatus = null,
  durationMs = null,
  error = null,
}) {
  const entry = {
    time: new Date().toISOString(),
    registrationId,
    service: config.serviceName,
    action,
    target: null,
    method,
    url,
    httpStatus,
    durationMs,
    error,
  };
  logRepository.add(entry);
  console.log(`[LOG] ${action} reg=${registrationId ?? '-'} ${httpStatus ?? ''} ${error ?? ''}`.trim());
  return entry;
}

function query({ registrationId } = {}) {
  return logRepository.find({ registrationId });
}

function clear() {
  logRepository.clear();
}

module.exports = { record, query, clear };
