const AppError = require('../utils/AppError');

const REQUIRED_FIELDS = ['registrationId', 'studentId', 'courseId', 'courseName'];

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

/**
 * Kiểm tra dữ liệu POST /enrollments.
 * - 4 trường đều bắt buộc, là chuỗi không rỗng -> sai thì 400 MISSING_FIELD.
 * LMS KHÔNG kiểm tra studentId có tồn tại ở Academic (mỗi ứng dụng độc lập).
 * Trả về object đã trim, chỉ giữ các trường hợp lệ.
 */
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
    courseId: body.courseId.trim(),
    courseName: body.courseName.trim(),
  };
}

module.exports = { validateCreate, REQUIRED_FIELDS };
