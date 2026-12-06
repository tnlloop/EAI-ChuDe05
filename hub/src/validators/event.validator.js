const AppError = require('../utils/AppError');

const REQUIRED_STRINGS = ['registrationId', 'studentId', 'courseId', 'courseName'];

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

/**
 * Kiem tra du lieu dau vao POST /events tai Integration Hub.
 * Dam bao du du lieu de dinh tuyen toi LMS, Finance va Notification.
 */
function validateEventPayload(payload) {
  const body = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
  const missing = REQUIRED_STRINGS.filter((field) => !isNonEmptyString(body[field]));

  if (missing.length > 0) {
    throw new AppError(
      400,
      'MISSING_FIELD',
      `Missing or invalid required field(s): ${missing.join(', ')}`,
      { fields: missing }
    );
  }

  const fee = Number(body.fee);
  if (typeof body.fee !== 'number' || !Number.isFinite(fee) || fee <= 0) {
    throw new AppError(400, 'INVALID_FEE', 'fee must be a number > 0', {
      received: body.fee === undefined ? null : body.fee,
    });
  }

  const eventType = isNonEmptyString(body.eventType)
    ? body.eventType.trim()
    : 'REGISTRATION_CREATED';

  return {
    registrationId: body.registrationId.trim(),
    studentId: body.studentId.trim(),
    courseId: body.courseId.trim(),
    courseName: body.courseName.trim(),
    fee,
    eventType,
  };
}

module.exports = { validateEventPayload, REQUIRED_STRINGS };
