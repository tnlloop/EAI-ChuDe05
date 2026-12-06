const express = require('express');

/**
 * Tao mock server cho LMS, Finance, Notification voi cung validator & response format
 * cua dich vu that (LMS :3002, Finance :3003, Notification :3004) de kiem thu doc lap.
 */
function createMockTarget(serviceName) {
  const app = express();
  app.use(express.json());

  const records = [];

  app.get('/health', (req, res) => {
    res.status(200).json({ service: serviceName, status: 'UP' });
  });

  if (serviceName === 'lms') {
    app.get('/enrollments', (req, res) => {
      res.status(200).json({ success: true, service: 'lms', count: records.length, items: records });
    });

    app.post('/enrollments', (req, res) => {
      const b = req.body || {};
      const missing = ['registrationId', 'studentId', 'courseId', 'courseName'].filter(
        (f) => typeof b[f] !== 'string' || !b[f].trim()
      );
      if (missing.length) {
        return res.status(400).json({
          success: false,
          service: 'lms',
          registrationId: b.registrationId || null,
          error: { code: 'MISSING_FIELD', message: `Missing: ${missing.join(', ')}` },
        });
      }
      if (records.some((r) => r.registrationId === b.registrationId.trim())) {
        return res.status(409).json({
          success: false,
          service: 'lms',
          registrationId: b.registrationId.trim(),
          error: { code: 'DUPLICATE', message: 'Duplicate registrationId in LMS' },
        });
      }
      const item = {
        enrollmentId: `ENR-${String(records.length + 1).padStart(4, '0')}`,
        registrationId: b.registrationId.trim(),
        studentId: b.studentId.trim(),
        courseId: b.courseId.trim(),
        courseName: b.courseName.trim(),
        status: 'ENROLLED',
      };
      records.push(item);
      return res.status(201).json({
        success: true,
        service: 'lms',
        registrationId: item.registrationId,
        message: 'Enrollment created',
        data: item,
      });
    });
  }

  if (serviceName === 'finance') {
    app.get('/fees', (req, res) => {
      res.status(200).json({ success: true, service: 'finance', count: records.length, items: records });
    });

    app.post('/fees', (req, res) => {
      const b = req.body || {};
      const missing = ['registrationId', 'studentId', 'courseId'].filter(
        (f) => typeof b[f] !== 'string' || !b[f].trim()
      );
      if (missing.length) {
        return res.status(400).json({
          success: false,
          service: 'finance',
          registrationId: b.registrationId || null,
          error: { code: 'MISSING_FIELD', message: `Missing: ${missing.join(', ')}` },
        });
      }
      if (typeof b.fee !== 'number' || !Number.isFinite(b.fee) || b.fee <= 0) {
        return res.status(400).json({
          success: false,
          service: 'finance',
          registrationId: b.registrationId,
          error: { code: 'INVALID_FEE', message: 'fee must be a number > 0' },
        });
      }
      if (records.some((r) => r.registrationId === b.registrationId.trim())) {
        return res.status(409).json({
          success: false,
          service: 'finance',
          registrationId: b.registrationId.trim(),
          error: { code: 'DUPLICATE', message: 'Duplicate registrationId in Finance' },
        });
      }
      const item = {
        feeId: `FEE-${String(records.length + 1).padStart(4, '0')}`,
        registrationId: b.registrationId.trim(),
        studentId: b.studentId.trim(),
        courseId: b.courseId.trim(),
        amount: b.fee,
        status: 'PENDING',
      };
      records.push(item);
      return res.status(201).json({
        success: true,
        service: 'finance',
        registrationId: item.registrationId,
        message: 'Fee created',
        data: item,
      });
    });
  }

  if (serviceName === 'notification') {
    app.get('/notifications', (req, res) => {
      res.status(200).json({
        success: true,
        service: 'notification',
        count: records.length,
        items: records,
      });
    });

    app.post('/notifications', (req, res) => {
      const b = req.body || {};
      const missing = ['registrationId', 'studentId', 'eventType', 'courseName'].filter(
        (f) => typeof b[f] !== 'string' || !b[f].trim()
      );
      if (missing.length) {
        return res.status(400).json({
          success: false,
          service: 'notification',
          registrationId: b.registrationId || null,
          error: { code: 'MISSING_FIELD', message: `Missing: ${missing.join(', ')}` },
        });
      }
      if (records.some((r) => r.registrationId === b.registrationId.trim())) {
        return res.status(409).json({
          success: false,
          service: 'notification',
          registrationId: b.registrationId.trim(),
          error: { code: 'DUPLICATE', message: 'Duplicate registrationId in Notification' },
        });
      }
      const item = {
        notificationId: `NTF-${String(records.length + 1).padStart(4, '0')}`,
        registrationId: b.registrationId.trim(),
        studentId: b.studentId.trim(),
        eventType: b.eventType.trim(),
        courseName: b.courseName.trim(),
        message: `Bạn đã đăng ký học phần ${b.courseName.trim()} thành công.`,
      };
      records.push(item);
      return res.status(201).json({
        success: true,
        service: 'notification',
        registrationId: item.registrationId,
        message: 'Notification created',
        data: item,
      });
    });
  }

  return { app, records };
}

function listenAsync(app, port = 0) {
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      const addr = server.address();
      resolve({ server, port: addr.port, url: `http://localhost:${addr.port}` });
    });
  });
}

function closeAsync(server) {
  return new Promise((resolve) => {
    if (!server) return resolve();
    server.close(() => resolve());
  });
}

module.exports = { createMockTarget, listenAsync, closeAsync };
