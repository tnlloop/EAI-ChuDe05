const config = require('../config');
const logRepository = require('../repositories/log.repository');

function record({
  registrationId = null,
  action,
  target = null,
  method = 'POST',
  url = '/events',
  httpStatus = null,
  durationMs = 0,
  error = null,
  details = undefined,
}) {
  const entry = {
    time: new Date().toISOString(),
    registrationId,
    service: config.serviceName,
    action,
    target,
    method,
    url,
    httpStatus,
    durationMs,
    error,
  };
  if (details !== undefined) {
    entry.details = details;
  }

  logRepository.append(entry);

  const targetLabel = target ? ` -> ${target} (${url})` : '';
  const statusLabel = httpStatus !== null ? ` [${httpStatus}]` : '';
  const errLabel = error ? ` ERROR=${error}` : '';
  console.log(
    `[HUB][${entry.time}] ${action}${targetLabel} reg=${registrationId || '-'}${statusLabel} (${durationMs}ms)${errLabel}`
  );

  return entry;
}

function query(filter) {
  return logRepository.query(filter);
}

function clear() {
  logRepository.clear();
}

module.exports = { record, query, clear };
