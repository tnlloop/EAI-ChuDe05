const AppError = require('../utils/AppError');
const { fail } = require('../utils/response');

module.exports = function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Internal server error';
  let details;

  if (err instanceof AppError) {
    ({ status, code, message, details } = err);
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'Request body is not valid JSON';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request body is too large';
  } else {
    // Lỗi không lường trước: ghi ra console, không lộ chi tiết cho client, không làm sập tiến trình
    console.error('[ERROR]', err);
  }

  return fail(res, { status, registrationId: err.registrationId, code, message, details });
};
