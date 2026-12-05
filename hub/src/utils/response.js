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

function fail(res, { status, registrationId, code, message, details, data }) {
  const error = { code, message };
  if (details !== undefined) error.details = details;
  const body = {
    success: false,
    service: config.serviceName,
    registrationId: registrationId ?? null,
    error,
  };
  if (data !== undefined) body.data = data;
  return res.status(status).json(body);
}

module.exports = { ok, list, fail };
