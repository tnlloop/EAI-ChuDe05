const AppError = require('../utils/AppError');

const REQUIRED_STRINGS = ['registrationId', 'studentId', 'courseId'];

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

function validateCreate(payload) {
  const body = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};

  const missing = REQUIRED_STRINGS.filter((f) => !isNonEmptyString(body[f]));
  if (missing.length) {
    throw new AppError(400, 'MISSING_FIELD', `Missing or invalid required field(s): ${missing.join(', ')}`, {
      fields: missing,
    });
  }

  const { fee } = body;
  if (typeof fee !== 'number' || !Number.isFinite(fee) || fee <= 0) {
    throw new AppError(400, 'INVALID_FEE', 'fee must be a number > 0', { received: fee === undefined ? null : fee });
  }

  return {
    registrationId: body.registrationId.trim(),
    studentId: body.studentId.trim(),
    courseId: body.courseId.trim(),
    amount: fee,
  };
}

module.exports = { validateCreate, REQUIRED_STRINGS };
