/**
 * Lỗi nghiệp vụ có mã HTTP + mã lỗi thống nhất (MISSING_FIELD, DUPLICATE, ...).
 */
class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.registrationId = undefined; // service gắn vào để phản hồi lỗi vẫn có registrationId
  }
}

module.exports = AppError;
