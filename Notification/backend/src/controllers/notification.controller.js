const notificationService = require('../services/notification.service');
const { ok, list } = require('../utils/response');

/** POST /notifications */
function create(req, res) {
  const notification = notificationService.create(req.body);
  return ok(res, {
    status: 201,
    registrationId: notification.registrationId,
    message: 'Notification created (simulated)',
    data: notification,
  });
}

/** GET /notifications?registrationId=&studentId=&eventType= */
function getAll(req, res) {
  const { registrationId, studentId, eventType } = req.query;
  return list(res, { items: notificationService.list({ registrationId, studentId, eventType }) });
}

/** GET /notifications/:id  (notificationId hoặc registrationId) */
function getOne(req, res) {
  const notification = notificationService.getByIdOrRegistration(req.params.id);
  return ok(res, { registrationId: notification.registrationId, message: 'Notification found', data: notification });
}

/** DELETE /notifications */
function clearAll(req, res) {
  const deleted = notificationService.clearAll();
  return ok(res, { message: 'All notifications deleted', data: { deleted } });
}

module.exports = { create, getAll, getOne, clearAll };
