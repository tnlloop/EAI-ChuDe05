const AppError = require('../utils/AppError');
const notificationRepository = require('../repositories/notification.repository');
const logService = require('./log.service');
const { validateCreate } = require('../validators/notification.validator');


const MESSAGE_TEMPLATES = {
  REGISTRATION_CREATED: (d) => `Bạn đã đăng ký học phần ${d.courseName} thành công.`,
  REGISTRATION_CANCELLED: (d) => `Bạn đã huỷ đăng ký học phần ${d.courseName}.`,
  FEE_DUE: (d) => `Học phần ${d.courseName} có khoản học phí cần đóng.`,
};

function buildMessage(data) {
  const template = MESSAGE_TEMPLATES[data.eventType];
  return template ? template(data) : `Thông báo ${data.eventType} cho học phần ${data.courseName}.`;
}

// tạo thông báo giả lập
function create(payload) {
  const startedAt = Date.now();
  const registrationId =
    payload && typeof payload.registrationId === 'string' && payload.registrationId.trim()
      ? payload.registrationId.trim()
      : null;

  logService.record({ registrationId, action: 'RECEIVED', method: 'POST', url: '/notifications' });

  try {
    const data = validateCreate(payload);

    if (notificationRepository.findByRegistrationId(data.registrationId)) {
      throw new AppError(409, 'DUPLICATE', `registrationId ${data.registrationId} already exists in Notification`);
    }

    const notification = notificationRepository.create({ ...data, message: buildMessage(data) });
    logService.record({
      registrationId: notification.registrationId,
      action: 'SAVED',
      method: 'POST',
      url: '/notifications',
      httpStatus: 201,
      durationMs: Date.now() - startedAt,
    });
    return notification;
  } catch (err) {
    err.registrationId = registrationId;
    logService.record({
      registrationId,
      action: err instanceof AppError ? 'REJECTED' : 'ERROR',
      method: 'POST',
      url: '/notifications',
      httpStatus: err.status || 500,
      durationMs: Date.now() - startedAt,
      error: err.code || err.message,
    });
    throw err;
  }
}

function list(filter) {
  return notificationRepository.findAll(filter);
}

function getByIdOrRegistration(id) {
  const notification = notificationRepository.findByIdOrRegistration(id);
  if (!notification) throw new AppError(404, 'NOT_FOUND', `Notification or registrationId "${id}" not found`);
  return notification;
}

function clearAll() {
  return notificationRepository.clear();
}

module.exports = { create, list, getByIdOrRegistration, clearAll };
