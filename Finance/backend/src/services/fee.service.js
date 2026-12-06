const AppError = require('../utils/AppError');
const feeRepository = require('../repositories/fee.repository');
const logService = require('./log.service');
const { validateCreate } = require('../validators/fee.validator');


function create(payload) {
  const startedAt = Date.now();
  const registrationId =
    payload && typeof payload.registrationId === 'string' && payload.registrationId.trim()
      ? payload.registrationId.trim()
      : null;

  logService.record({ registrationId, action: 'RECEIVED', method: 'POST', url: '/fees' });

  try {
    const data = validateCreate(payload);

    if (feeRepository.findByRegistrationId(data.registrationId)) {
      throw new AppError(409, 'DUPLICATE', `registrationId ${data.registrationId} already exists in Finance`);
    }

    const fee = feeRepository.create(data);
    logService.record({
      registrationId: fee.registrationId,
      action: 'SAVED',
      method: 'POST',
      url: '/fees',
      httpStatus: 201,
      durationMs: Date.now() - startedAt,
    });
    return fee;
  } catch (err) {
    err.registrationId = registrationId;
    logService.record({
      registrationId,
      action: err instanceof AppError ? 'REJECTED' : 'ERROR',
      method: 'POST',
      url: '/fees',
      httpStatus: err.status || 500,
      durationMs: Date.now() - startedAt,
      error: err.code || err.message,
    });
    throw err;
  }
}

function list(filter) {
  return feeRepository.findAll(filter);
}

function getByIdOrRegistration(id) {
  const fee = feeRepository.findByIdOrRegistration(id);
  if (!fee) throw new AppError(404, 'NOT_FOUND', `Fee or registrationId "${id}" not found`);
  return fee;
}

function clearAll() {
  return feeRepository.clear();
}

module.exports = { create, list, getByIdOrRegistration, clearAll };
