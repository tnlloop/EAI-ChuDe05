const AppError = require('../utils/AppError');

const REQUIRED_FIELDS = ['registrationId', 'studentId', 'eventType', 'courseName'];

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;


function validateCreate(payload) {
  const body = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
  const missing = REQUIRED_FIELDS.filter((f) => !isNonEmptyString(body[f]));

  if (missing.length) {
    throw new AppError(400, 'MISSING_FIELD', `Missing or invalid required field(s): ${missing.join(', ')}`, {
      fields: missing,
    });
  }

  return {
    registrationId: body.registrationId.trim(),
    studentId: body.studentId.trim(),
    eventType: body.eventType.trim(),
    courseName: body.courseName.trim(),
  };
}

module.exports = { validateCreate, REQUIRED_FIELDS };
