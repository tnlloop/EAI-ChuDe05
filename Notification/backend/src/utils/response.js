const config = require('../config');

function ok(res, { status = 200, registrationId, message, data }) {
  const body = { success: true, service: config.serviceName };
  if (registrationId !== undefined) body.registrationId = registrationId;
  body.message = message;
  body.data = data;
  return res.status(status).json(body);
}

function list(res, { items }) {
  return res.status(200).json({
    success: true,
    service: config.serviceName,
    count: items.length,
    items,
  });
}

function fail(res, { status, registrationId, code, message, details }) {
  const error = { code, message };
  if (details !== undefined) error.details = details;
  return res.status(status).json({
    success: false,
    service: config.serviceName,
    registrationId: registrationId ?? null,
    error,
  });
}

module.exports = { ok, list, fail };
