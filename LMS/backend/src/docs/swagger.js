const config = require('../config');

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema, examples) => ({ 'application/json': { schema, ...(examples ? { examples } : {}) } });

const errorExample = (registrationId, code, message) => ({
  success: false,
  service: 'lms',
  registrationId,
  error: { code, message },
});

const enrollmentExample = {
  enrollmentId: 'ENR-0001',
  registrationId: 'REG-20261202-0001',
  studentId: 'SV001',
  courseId: 'IT101',
  courseName: 'Nhap mon CNTT',
  status: 'ENROLLED',
  receivedAt: '2026-12-02T14:50:01.120Z',
};

const logExample = {
  time: '2026-12-02T14:50:01.120Z',
  registrationId: 'REG-20261202-0001',
  service: 'lms',
  action: 'SAVED',
  target: null,
  method: 'POST',
  url: '/enrollments',
  httpStatus: 201,
  durationMs: 3,
  error: null,
};

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'LMS Service API',
    version: '1.0.0',
    description:
      'Dịch vụ **LMS** (giả lập) trong dự án EAI - Chủ đề 05: So sánh Point-to-Point và Hub-and-Spoke.\n\n' +
      'LMS chỉ **nhận** dữ liệu (không gọi dịch vụ nào khác), được gọi bởi `p2p.js` (Academic) hoặc Integration Hub.\n\n' +
      'Dữ liệu lưu trong `data/enrollments.json`, log lưu trong `data/logs.json`.',
  },
  servers: [{ url: `http://localhost:${config.port}`, description: 'Local' }],
  tags: [
    { name: 'Enrollments', description: 'Ghi nhận sinh viên tham gia lớp' },
    { name: 'System', description: 'Health check và log theo registrationId' },
  ],
  paths: {
    '/enrollments': {
      post: {
        tags: ['Enrollments'],
        summary: 'Ghi nhận sinh viên tham gia lớp',
        description:
          'Kiểm tra dữ liệu, lưu bản ghi vào `enrollments.json` và trả `enrollmentId`.\n\n' +
          '- `400 MISSING_FIELD`: thiếu/rỗng một trong `registrationId`, `studentId`, `courseId`, `courseName`.\n' +
          '- `409 DUPLICATE`: `registrationId` đã được ghi nhận (chống ghi trùng khi gửi lại).',
        requestBody: {
          required: true,
          content: json(ref('EnrollmentRequest'), {
            valid: {
              summary: 'Dữ liệu hợp lệ',
              value: {
                registrationId: 'REG-20261202-0001',
                studentId: 'SV001',
                courseId: 'IT101',
                courseName: 'Nhap mon CNTT',
              },
            },
            missingField: {
              summary: 'Thiếu courseId (-> 400)',
              value: { registrationId: 'REG-20261202-0002', studentId: 'SV001', courseName: 'Nhap mon CNTT' },
            },
          }),
        },
        responses: {
          201: {
            description: 'Tạo bản ghi thành công',
            content: json(ref('EnrollmentCreated'), {
              created: {
                value: {
                  success: true,
                  service: 'lms',
                  registrationId: 'REG-20261202-0001',
                  message: 'Enrollment recorded',
                  data: enrollmentExample,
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
                  'Missing or invalid required field(s): courseId'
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
                  'registrationId REG-20261202-0001 already exists in LMS'
                ),
              },
            }),
          },
        },
      },
      get: {
        tags: ['Enrollments'],
        summary: 'Xem danh sách đã ghi nhận',
        parameters: [
          { name: 'registrationId', in: 'query', schema: { type: 'string' }, example: 'REG-20261202-0001' },
          { name: 'studentId', in: 'query', schema: { type: 'string' }, example: 'SV001' },
          { name: 'courseId', in: 'query', schema: { type: 'string' }, example: 'IT101' },
        ],
        responses: {
          200: {
            description: 'Danh sách bản ghi',
            content: json(ref('EnrollmentList'), {
              list: { value: { success: true, service: 'lms', count: 1, items: [enrollmentExample] } },
            }),
          },
        },
      },
      delete: {
        tags: ['Enrollments'],
        summary: 'Xoá toàn bộ bản ghi (reset demo)',
        responses: {
          200: {
            description: 'Đã xoá',
            content: json(ref('GenericOk'), {
              deleted: {
                value: { success: true, service: 'lms', message: 'All enrollments deleted', data: { deleted: 3 } },
              },
            }),
          },
        },
      },
    },
    '/enrollments/{id}': {
      get: {
        tags: ['Enrollments'],
        summary: 'Xem 1 bản ghi theo enrollmentId hoặc registrationId',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            examples: {
              byEnrollmentId: { value: 'ENR-0001' },
              byRegistrationId: { value: 'REG-20261202-0001' },
            },
          },
        ],
        responses: {
          200: {
            description: 'Tìm thấy',
            content: json(ref('EnrollmentCreated'), {
              found: {
                value: {
                  success: true,
                  service: 'lms',
                  registrationId: 'REG-20261202-0001',
                  message: 'Enrollment found',
                  data: enrollmentExample,
                },
              },
            }),
          },
          404: {
            description: 'Không tìm thấy',
            content: json(ref('ErrorResponse'), {
              notFound: { value: errorExample(null, 'NOT_FOUND', 'Enrollment or registrationId "ENR-9999" not found') },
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
                  service: 'lms',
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
                  service: 'lms',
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
              cleared: { value: { success: true, service: 'lms', message: 'Logs cleared', data: { cleared: true } } },
            }),
          },
        },
      },
    },
  },
  components: {
    schemas: {
      EnrollmentRequest: {
        type: 'object',
        required: ['registrationId', 'studentId', 'courseId', 'courseName'],
        properties: {
          registrationId: { type: 'string', example: 'REG-20261202-0001', description: 'Mã đăng ký do Academic sinh' },
          studentId: { type: 'string', example: 'SV001' },
          courseId: { type: 'string', example: 'IT101' },
          courseName: { type: 'string', example: 'Nhap mon CNTT' },
        },
      },
      Enrollment: {
        type: 'object',
        properties: {
          enrollmentId: { type: 'string', example: 'ENR-0001' },
          registrationId: { type: 'string', example: 'REG-20261202-0001' },
          studentId: { type: 'string', example: 'SV001' },
          courseId: { type: 'string', example: 'IT101' },
          courseName: { type: 'string', example: 'Nhap mon CNTT' },
          status: { type: 'string', enum: ['ENROLLED'], example: 'ENROLLED' },
          receivedAt: { type: 'string', format: 'date-time', example: '2026-12-02T14:50:01.120Z' },
        },
      },
      EnrollmentCreated: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'lms' },
          registrationId: { type: 'string', example: 'REG-20261202-0001' },
          message: { type: 'string', example: 'Enrollment recorded' },
          data: ref('Enrollment'),
        },
      },
      EnrollmentList: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'lms' },
          count: { type: 'integer', example: 1 },
          items: { type: 'array', items: ref('Enrollment') },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          service: { type: 'string', example: 'lms' },
          registrationId: { type: 'string', nullable: true, example: 'REG-20261202-0001' },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'MISSING_FIELD' },
              message: { type: 'string', example: 'Missing or invalid required field(s): courseId' },
            },
          },
        },
      },
      GenericOk: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'lms' },
          message: { type: 'string' },
          data: { type: 'object' },
        },
      },
      Health: {
        type: 'object',
        properties: {
          service: { type: 'string', example: 'lms' },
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
          service: { type: 'string', example: 'lms' },
          action: { type: 'string', enum: ['RECEIVED', 'SAVED', 'REJECTED', 'ERROR'] },
          target: { type: 'string', nullable: true },
          method: { type: 'string', example: 'POST' },
          url: { type: 'string', example: '/enrollments' },
          httpStatus: { type: 'integer', nullable: true, example: 201 },
          durationMs: { type: 'integer', nullable: true, example: 3 },
          error: { type: 'string', nullable: true, example: null },
        },
      },
      LogList: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'lms' },
          registrationId: { type: 'string', nullable: true },
          count: { type: 'integer', example: 2 },
          logs: { type: 'array', items: ref('LogEntry') },
        },
      },
    },
  },
};
