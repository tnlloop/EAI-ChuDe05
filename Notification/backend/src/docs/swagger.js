const config = require('../config');

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema, examples) => ({ 'application/json': { schema, ...(examples ? { examples } : {}) } });

const errorExample = (registrationId, code, message) => ({
  success: false,
  service: 'notification',
  registrationId,
  error: { code, message },
});

const notificationExample = {
  notificationId: 'NTF-0001',
  registrationId: 'REG-20261202-0001',
  studentId: 'SV001',
  eventType: 'REGISTRATION_CREATED',
  courseName: 'Nhap mon CNTT',
  message: 'Ban da dang ky hoc phan Nhap mon CNTT thanh cong',
  channel: 'SIMULATED',
  createdAt: '2026-12-02T14:50:01.120Z',
};

const logExample = {
  time: '2026-12-02T14:50:01.120Z',
  registrationId: 'REG-20261202-0001',
  service: 'notification',
  action: 'SAVED',
  target: null,
  method: 'POST',
  url: '/notifications',
  httpStatus: 201,
  durationMs: 3,
  error: null,
};

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Notification Service API',
    version: '1.0.0',
    description:
      'Dịch vụ **Notification** (giả lập) trong dự án EAI - Chủ đề 05: So sánh Point-to-Point và Hub-and-Spoke.\n\n' +
      'Tạo thông báo **giả lập** (kênh `SIMULATED`), **không** gửi SMS/email thật. Dịch vụ chạy độc lập từ đầu; ' +
      'Ly (p2p.js) và Minh (Hub) bật tích hợp sau khi demo cơ bản chạy được.\n\n' +
      'Dữ liệu lưu trong `data/notifications.json`, log lưu trong `data/logs.json`.',
  },
  servers: [{ url: `http://localhost:${config.port}`, description: 'Local' }],
  tags: [
    { name: 'Notifications', description: 'Tạo và xem thông báo giả lập' },
    { name: 'System', description: 'Health check và log theo registrationId' },
  ],
  paths: {
    '/notifications': {
      post: {
        tags: ['Notifications'],
        summary: 'Tạo thông báo giả lập',
        description:
          'Kiểm tra dữ liệu, dựng nội dung thông báo theo `eventType`, lưu vào `notifications.json`.\n\n' +
          '- `400 MISSING_FIELD`: thiếu/rỗng một trong `registrationId`, `studentId`, `eventType`, `courseName`.\n' +
          '- `409 DUPLICATE`: `registrationId` đã có thông báo.\n\n' +
          'Mẫu nội dung có sẵn: `REGISTRATION_CREATED`, `REGISTRATION_CANCELLED`, `FEE_DUE`; sự kiện khác dùng mẫu chung.',
        requestBody: {
          required: true,
          content: json(ref('NotificationRequest'), {
            valid: {
              summary: 'Dữ liệu hợp lệ',
              value: {
                registrationId: 'REG-20261202-0001',
                studentId: 'SV001',
                eventType: 'REGISTRATION_CREATED',
                courseName: 'Nhap mon CNTT',
              },
            },
            missingField: {
              summary: 'Thiếu eventType (-> 400)',
              value: { registrationId: 'REG-20261202-0002', studentId: 'SV001', courseName: 'Nhap mon CNTT' },
            },
          }),
        },
        responses: {
          201: {
            description: 'Tạo thông báo thành công',
            content: json(ref('NotificationCreated'), {
              created: {
                value: {
                  success: true,
                  service: 'notification',
                  registrationId: 'REG-20261202-0001',
                  message: 'Notification created (simulated)',
                  data: notificationExample,
                },
              },
            }),
          },
          400: {
            description: 'Thiếu trường bắt buộc / sai kiểu',
            content: json(ref('ErrorResponse'), {
              missing: {
                value: errorExample(
                  'REG-20261202-0002',
                  'MISSING_FIELD',
                  'Missing or invalid required field(s): eventType'
                ),
              },
            }),
          },
          409: {
            description: 'registrationId đã tồn tại',
            content: json(ref('ErrorResponse'), {
              duplicate: {
                value: errorExample(
                  'REG-20261202-0001',
                  'DUPLICATE',
                  'registrationId REG-20261202-0001 already exists in Notification'
                ),
              },
            }),
          },
        },
      },
      get: {
        tags: ['Notifications'],
        summary: 'Xem danh sách thông báo đã tạo',
        parameters: [
          { name: 'registrationId', in: 'query', schema: { type: 'string' }, example: 'REG-20261202-0001' },
          { name: 'studentId', in: 'query', schema: { type: 'string' }, example: 'SV001' },
          { name: 'eventType', in: 'query', schema: { type: 'string' }, example: 'REGISTRATION_CREATED' },
        ],
        responses: {
          200: {
            description: 'Danh sách bản ghi',
            content: json(ref('NotificationList'), {
              list: { value: { success: true, service: 'notification', count: 1, items: [notificationExample] } },
            }),
          },
        },
      },
      delete: {
        tags: ['Notifications'],
        summary: 'Xoá toàn bộ thông báo (reset demo)',
        responses: {
          200: {
            description: 'Đã xoá',
            content: json(ref('GenericOk'), {
              deleted: {
                value: {
                  success: true,
                  service: 'notification',
                  message: 'All notifications deleted',
                  data: { deleted: 3 },
                },
              },
            }),
          },
        },
      },
    },
    '/notifications/{id}': {
      get: {
        tags: ['Notifications'],
        summary: 'Xem 1 thông báo theo notificationId hoặc registrationId',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            examples: { byNotificationId: { value: 'NTF-0001' }, byRegistrationId: { value: 'REG-20261202-0001' } },
          },
        ],
        responses: {
          200: {
            description: 'Tìm thấy',
            content: json(ref('NotificationCreated'), {
              found: {
                value: {
                  success: true,
                  service: 'notification',
                  registrationId: 'REG-20261202-0001',
                  message: 'Notification found',
                  data: notificationExample,
                },
              },
            }),
          },
          404: {
            description: 'Không tìm thấy',
            content: json(ref('ErrorResponse'), {
              notFound: {
                value: errorExample(null, 'NOT_FOUND', 'Notification or registrationId "NTF-9999" not found'),
              },
            }),
          },
        },
      },
    },
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Kiểm tra dịch vụ còn sống',
        responses: {
          200: {
            description: 'Dịch vụ đang chạy',
            content: json(ref('Health'), {
              up: {
                value: {
                  service: 'notification',
                  status: 'UP',
                  port: config.port,
                  uptimeSeconds: 120,
                  time: '2026-12-02T14:50:01.120Z',
                },
              },
            }),
          },
        },
      },
    },
    '/logs': {
      get: {
        tags: ['System'],
        summary: 'Xem log theo registrationId',
        description: 'Không truyền `registrationId` thì trả toàn bộ log (tối đa 1000 dòng gần nhất).',
        parameters: [
          { name: 'registrationId', in: 'query', schema: { type: 'string' }, example: 'REG-20261202-0001' },
        ],
        responses: {
          200: {
            description: 'Danh sách log',
            content: json(ref('LogList'), {
              logs: {
                value: {
                  success: true,
                  service: 'notification',
                  registrationId: 'REG-20261202-0001',
                  count: 2,
                  logs: [{ ...logExample, action: 'RECEIVED', httpStatus: null, durationMs: null }, logExample],
                },
              },
            }),
          },
        },
      },
      delete: {
        tags: ['System'],
        summary: 'Xoá toàn bộ log (reset demo)',
        responses: {
          200: {
            description: 'Đã xoá',
            content: json(ref('GenericOk'), {
              cleared: {
                value: { success: true, service: 'notification', message: 'Logs cleared', data: { cleared: true } },
              },
            }),
          },
        },
      },
    },
  },
  components: {
    schemas: {
      NotificationRequest: {
        type: 'object',
        required: ['registrationId', 'studentId', 'eventType', 'courseName'],
        properties: {
          registrationId: { type: 'string', example: 'REG-20261202-0001', description: 'Mã đăng ký do Academic sinh' },
          studentId: { type: 'string', example: 'SV001' },
          eventType: {
            type: 'string',
            example: 'REGISTRATION_CREATED',
            description: 'Loại sự kiện, ví dụ REGISTRATION_CREATED',
          },
          courseName: { type: 'string', example: 'Nhap mon CNTT', description: 'Dùng để dựng nội dung thông báo' },
        },
      },
      Notification: {
        type: 'object',
        properties: {
          notificationId: { type: 'string', example: 'NTF-0001' },
          registrationId: { type: 'string', example: 'REG-20261202-0001' },
          studentId: { type: 'string', example: 'SV001' },
          eventType: { type: 'string', example: 'REGISTRATION_CREATED' },
          courseName: { type: 'string', example: 'Nhap mon CNTT' },
          message: { type: 'string', example: 'Ban da dang ky hoc phan Nhap mon CNTT thanh cong' },
          channel: { type: 'string', enum: ['SIMULATED'], example: 'SIMULATED' },
          createdAt: { type: 'string', format: 'date-time', example: '2026-12-02T14:50:01.120Z' },
        },
      },
      NotificationCreated: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'notification' },
          registrationId: { type: 'string', example: 'REG-20261202-0001' },
          message: { type: 'string', example: 'Notification created (simulated)' },
          data: ref('Notification'),
        },
      },
      NotificationList: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'notification' },
          count: { type: 'integer', example: 1 },
          items: { type: 'array', items: ref('Notification') },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          service: { type: 'string', example: 'notification' },
          registrationId: { type: 'string', nullable: true, example: 'REG-20261202-0001' },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', enum: ['MISSING_FIELD', 'DUPLICATE', 'NOT_FOUND', 'INVALID_JSON'] },
              message: { type: 'string', example: 'Missing or invalid required field(s): eventType' },
            },
          },
        },
      },
      GenericOk: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'notification' },
          message: { type: 'string' },
          data: { type: 'object' },
        },
      },
      Health: {
        type: 'object',
        properties: {
          service: { type: 'string', example: 'notification' },
          status: { type: 'string', example: 'UP' },
          port: { type: 'integer', example: config.port },
          uptimeSeconds: { type: 'integer', example: 120 },
          time: { type: 'string', format: 'date-time' },
        },
      },
      LogEntry: {
        type: 'object',
        properties: {
          time: { type: 'string', format: 'date-time' },
          registrationId: { type: 'string', nullable: true },
          service: { type: 'string', example: 'notification' },
          action: { type: 'string', enum: ['RECEIVED', 'SAVED', 'REJECTED', 'ERROR'] },
          target: { type: 'string', nullable: true },
          method: { type: 'string', example: 'POST' },
          url: { type: 'string', example: '/notifications' },
          httpStatus: { type: 'integer', nullable: true, example: 201 },
          durationMs: { type: 'integer', nullable: true, example: 3 },
          error: { type: 'string', nullable: true, example: null },
        },
      },
      LogList: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'notification' },
          registrationId: { type: 'string', nullable: true },
          count: { type: 'integer', example: 2 },
          logs: { type: 'array', items: ref('LogEntry') },
        },
      },
    },
  },
};
