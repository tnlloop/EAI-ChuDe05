const feeService = require('../services/fee.service');
const { ok, list } = require('../utils/response');

/** POST /fees */
function create(req, res) {
  const fee = feeService.create(req.body);
  return ok(res, {
    status: 201,
    registrationId: fee.registrationId,
    message: 'Fee recorded',
    data: fee,
  });
}

/** GET /fees?registrationId=&studentId=&courseId= */
function getAll(req, res) {
  const { registrationId, studentId, courseId, status } = req.query;
  return list(res, { items: feeService.list({ registrationId, studentId, courseId, status }) });
}

/** GET /fees/:id */
function getOne(req, res) {
  const fee = feeService.getByIdOrRegistration(req.params.id);
  return ok(res, { registrationId: fee.registrationId, message: 'Fee found', data: fee });
}

/** DELETE /fees */
function clearAll(req, res) {
  const deleted = feeService.clearAll();
  return ok(res, { message: 'All fees deleted', data: { deleted } });
}

module.exports = { create, getAll, getOne, clearAll };
