const enrollmentService = require('../services/enrollment.service');
const { ok, list } = require('../utils/response');

/** POST /enrollments */
function create(req, res) {
  const enrollment = enrollmentService.create(req.body);
  return ok(res, {
    status: 201,
    registrationId: enrollment.registrationId,
    message: 'Enrollment recorded',
    data: enrollment,
  });
}

/** GET /enrollments?registrationId=&studentId=&courseId= */
function getAll(req, res) {
  const { registrationId, studentId, courseId, status } = req.query;
  return list(res, { items: enrollmentService.list({ registrationId, studentId, courseId, status }) });
}

/** GET /enrollments/:id  (enrollmentId hoặc registrationId) */
function getOne(req, res) {
  const enrollment = enrollmentService.getByIdOrRegistration(req.params.id);
  return ok(res, { registrationId: enrollment.registrationId, message: 'Enrollment found', data: enrollment });
}

/** DELETE /enrollments — xoá toàn bộ bản ghi (reset demo) */
function clearAll(req, res) {
  const deleted = enrollmentService.clearAll();
  return ok(res, { message: 'All enrollments deleted', data: { deleted } });
}

module.exports = { create, getAll, getOne, clearAll };
