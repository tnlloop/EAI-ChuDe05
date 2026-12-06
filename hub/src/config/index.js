const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

function normalizeBaseUrl(url, fallback) {
  const raw = (url || fallback || '').trim();
  return raw.replace(/\/+$/, '');
}

function isNotificationEnabled() {
  return String(process.env.ENABLE_NOTIFICATION || 'false').toLowerCase() === 'true';
}

function getRoutes() {
  const lmsBase = normalizeBaseUrl(process.env.LMS_URL, 'http://localhost:3002');
  const financeBase = normalizeBaseUrl(process.env.FINANCE_URL, 'http://localhost:3003');
  const notificationBase = normalizeBaseUrl(process.env.NOTIFICATION_URL, 'http://localhost:3004');

  return [
    {
      service: 'lms',
      name: 'LMS',
      method: 'POST',
      url: `${lmsBase}/enrollments`,
      enabled: true,
      transformPayload: (event) => ({
        registrationId: event.registrationId,
        studentId: event.studentId,
        courseId: event.courseId,
        courseName: event.courseName,
      }),
    },
    {
      service: 'finance',
      name: 'Finance',
      method: 'POST',
      url: `${financeBase}/fees`,
      enabled: true,
      transformPayload: (event) => ({
        registrationId: event.registrationId,
        studentId: event.studentId,
        courseId: event.courseId,
        fee: event.fee,
      }),
    },
    {
      service: 'notification',
      name: 'Notification',
      method: 'POST',
      url: `${notificationBase}/notifications`,
      enabled: isNotificationEnabled(),
      transformPayload: (event) => ({
        registrationId: event.registrationId,
        studentId: event.studentId,
        eventType: event.eventType,
        courseName: event.courseName,
      }),
    },
  ];
}

function getEnabledTargets() {
  return getRoutes().filter((route) => route.enabled);
}

/**
 * So lien ket trong mo hinh Hub-and-Spoke:
 * - 1 lien ket tu Academic -> Hub
 * - N lien ket tu Hub -> cac dich vu dich dang bat
 * => Ban dau (LMS + Finance): 1 + 2 = 3 lien ket
 * => Mo rong (+ Notification): 1 + 3 = 4 lien ket
 */
function getConnectionCount() {
  return 1 + getEnabledTargets().length;
}

module.exports = {
  serviceName: 'hub',
  displayName: 'Integration Hub',
  description: 'Trung tam tiep nhan va dinh tuyen su kien dang ky hoc phan (POST /events)',
  port: Number(process.env.PORT) || 3005,
  dataDir: path.resolve(__dirname, '../..', process.env.DATA_DIR || 'data'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  targetTimeoutMs: Number(process.env.TARGET_TIMEOUT_MS) || 3000,
  isNotificationEnabled,
  getRoutes,
  getEnabledTargets,
  getConnectionCount,
};
