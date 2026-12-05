const { fail } = require('../utils/response');

function notFound(req, res) {
  return fail(res, {
    status: 404,
    code: 'NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

module.exports = notFound;
