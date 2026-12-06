const AppError = require('../utils/AppError');
const { fail } = require('../utils/response');

function errorHandler(err, req, res, next) {
  if (err && err.type === 'entity.parse.failed') {
    return fail(res, {
      status: 400,
      code: 'INVALID_JSON',
      message: 'Request body contains invalid JSON',
    });
  }

  if (err instanceof AppError) {
    return fail(res, {
      status: err.status,
      registrationId: err.registrationId,
      code: err.code,
      message: err.message,
      details: err.details,
    });
  }

  console.error('[HUB][UNHANDLED_ERROR]', err);
  return fail(res, {
    status: 500,
    registrationId: err && err.registrationId,
    code: 'INTERNAL_ERROR',
    message: err && err.message ? err.message : 'Internal server error',
  });
}

module.exports = errorHandler;
