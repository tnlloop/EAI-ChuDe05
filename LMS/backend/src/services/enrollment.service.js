const AppError = require('../utils/AppError');
const enrollmentRepository = require('../repositories/enrollment.repository');
const logService = require('./log.service');
const { validateCreate } = require('../validators/enrollment.validator');


function create(payload) {
  const startedAt = Date.now();
  const registrationId =
    payload && typeof payload.registrationId === 'string' && payload.registrationId.trim()
      ? payload.registrationId.trim()
      : null;

  logService.record({ registrationId, action: 'RECEIVED', method: 'POST', url: '/enrollments' });

  try {
    const data = validateCreate(payload);

    if (enrollmentRepository.findByRegistrationId(data.registrationId)) {
      throw new AppError(409, 'DUPLICATE', `registrationId ${data.registrationId} already exists in LMS`);
    }

    const enrollment = enrollmentRepository.create(data);
    logService.record({
      registrationId: enrollment.registrationId,
      action: 'SAVED',
      method: 'POST',
      url: '/enrollments',
      httpStatus: 201,
      durationMs: Date.now() - startedAt,
    });
    return enrollment;
  } catch (err) {
    err.registrationId = registrationId;
    logService.record({
      registrationId,
      action: err instanceof AppError ? 'REJECTED' : 'ERROR',
      method: 'POST',
      url: '/enrollments',
      httpStatus: err.status || 500,
      durationMs: Date.now() - startedAt,
      error: err.code || err.message,
    });
    throw err;
  }
}

function list(filter) {
  return enrollmentRepository.findAll(filter);
}

function getByIdOrRegistration(id) {
  const enrollment = enrollmentRepository.findByIdOrRegistration(id);
  if (!enrollment) throw new AppError(404, 'NOT_FOUND', `Enrollment or registrationId "${id}" not found`);
  return enrollment;
}

function clearAll() {
  return enrollmentRepository.clear();
}

module.exports = { create, list, getByIdOrRegistration, clearAll };
