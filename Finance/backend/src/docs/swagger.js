const config = require('../config');

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema, examples) => ({ 'application/json': { schema, ...(examples ? { examples } : {}) } });

const errorExample = (registrationId, code, message) => ({
  success: false,
  service: 'finance',
  registrationId,
  error: { code, message },
});

const feeExample = {
  feeId: 'FEE-0001',
  registrationId: 'REG-20261202-0001',
  studentId: 'SV001',
  courseId: 'IT101',
  amount: 3500000,
  currency: 'VND',
  status: 'PENDING',
  receivedAt: '2026-12-02T14:50:01.120Z',
};

const logExample = {
  time: '2026-12-02T14:50:01.120Z',
  registrationId: 'REG-20261202-0001',
  service: 'finance',
  action: 'SAVED',
  target: null,
  method: 'POST',
  url: '/fees',
  httpStatus: 201,
  durationMs: 3,
  error: null,
};

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Finance Service API',
    version: '1.0.0',
    description:
      'Dịch vụ **Finance** (giả lập) trong dự án EAI - Chủ đề 05: So sánh Point-to-Point và Hub-and-Spoke.\n\n' +
      'Finance chỉ **nhận** dữ liệu (không gọi dịch vụ nào khác), được gọi bởi `p2p.js` (Academic) hoặc Integration Hub. ' +
      'Đây là dịch vụ duy nhất có quy tắc nghiệp vụ riêng: `fee` phải là **số > 0**.\n\n' +
      'Dữ liệu lưu trong `data/fees.json`, log lưu trong `data/logs.json`.',
  },
  servers: [{ url: `http://localhost:${config.port}`, description: 'Local' }],
  tags: [
    { name: 'Fees', description: 'Ghi nhận khoản học phí phải đóng' },
    { name: 'System', description: 'Health check và log theo registrationId' },
  ],
  paths: {
    '/fees': {
      post: {
        tags: ['Fees'],
        summary: 'Ghi nhận khoản học phí',
        description:
          'Kiểm tra dữ liệu, tạo khoản phải đóng (`PENDING`, `VND`) và lưu vào `fees.json`.\n\n' +
          '- `400 MISSING_FIELD`: thiếu/rỗng `registrationId`, `studentId` hoặc `courseId`.\n' +
          '- `400 INVALID_FEE`: `fee` không phải số, âm, bằng 0, NaN hoặc là chuỗi.\n' +
          '- `409 DUPLICATE`: `registrationId` đã có khoản phí.',
        requestBody: {
          required: true,
          content: json(ref('FeeRequest'), {
            valid: {
              summary: 'Dữ liệu hợp lệ',
              value: { registrationId: 'REG-20261202-0001', studentId: 'SV001', courseId: 'IT101', fee: 3500000 },
            },
            negativeFee: {
              summary: 'fee âm (-> 400 INVALID_FEE)',
              value: { registrationId: 'REG-20261202-0002', studentId: 'SV001', courseId: 'IT101', fee: -100 },
            },
            stringFee: {
              summary: 'fee là chuỗi (-> 400 INVALID_FEE)',
              value: { registrationId: 'REG-20261202-0003', studentId: 'SV001', courseId: 'IT101', fee: '3500000' },
            },
          }),
        },
        responses: {
          201: {
            description: 'Tạo khoản phí thành công',
            content: json(ref('FeeCreated'), {
              created: {
                value: {
                  success: true,
                  service: 'finance',
                  registrationId: 'REG-20261202-0001',
                  message: 'Fee recorded',
                  data: feeExample,
                },
              },
            }),
          },
          400: {
            description: 'Thiếu trường bắt buộc hoặc fee không hợp lệ',
            content: json(ref('ErrorResponse'), {
              invalidFee: {
                summary: 'INVALID_FEE',
                value: errorExample('REG-20261202-0002', 'INVALID_FEE', 'fee must be a number > 0'),
              },
              missing: {
                summary: 'MISSING_FIELD',
                value: errorExample(null, 'MISSING_FIELD', 'Missing or invalid required field(s): registrationId'),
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
                  'registrationId REG-20261202-0001 already exists in Finance'
                ),
              },
            }),
          },
        },
      },
      get: {
        tags: ['Fees'],
        summary: 'Xem danh sách khoản phí đã ghi nhận',
        parameters: [
          { name: 'registrationId', in: 'query', schema: { type: 'string' }, example: 'REG-20261202-0001' },
          { name: 'studentId', in: 'query', schema: { type: 'string' }, example: 'SV001' },
          { name: 'courseId', in: 'query', schema: { type: 'string' }, example: 'IT101' },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING'] } },
        ],
        responses: {
          200: {
            description: 'Danh sách bản ghi',
            content: json(ref('FeeList'), {
              list: { value: { success: true, service: 'finance', count: 1, items: [feeExample] } },
            }),
          },
        },
      },
      delete: {
        tags: ['Fees'],
        summary: 'Xoá toàn bộ khoản phí (reset demo)',
        responses: {
          200: {
            description: 'Đã xoá',
            content: json(ref('GenericOk'), {
              deleted: {
                value: { success: true, service: 'finance', message: 'All fees deleted', data: { deleted: 3 } },
              },
            }),
          },
        },
      },
    },
    '/fees/{id}': {
      get: {
        tags: ['Fees'],
        summary: 'Xem 1 khoản phí theo feeId hoặc registrationId',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            examples: { byFeeId: { value: 'FEE-0001' }, byRegistrationId: { value: 'REG-20261202-0001' } },
          },
        ],
        responses: {
          200: {
            description: 'Tìm thấy',
            content: json(ref('FeeCreated'), {
              found: {
                value: {
                  success: true,
                  service: 'finance',
                  registrationId: 'REG-20261202-0001',
                  message: 'Fee found',
                  data: feeExample,
                },
              },
            }),
          },
          404: {
            description: 'Không tìm thấy',
            content: json(ref('ErrorResponse'), {
              notFound: { value: errorExample(null, 'NOT_FOUND', 'Fee or registrationId "FEE-9999" not found') },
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
                  service: 'finance',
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
                  service: 'finance',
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
                value: { success: true, service: 'finance', message: 'Logs cleared', data: { cleared: true } },
              },
            }),
          },
        },
      },
    },
  },
  components: {
    schemas: {
      FeeRequest: {
        type: 'object',
        required: ['registrationId', 'studentId', 'courseId', 'fee'],
        properties: {
          registrationId: { type: 'string', example: 'REG-20261202-0001', description: 'Mã đăng ký do Academic sinh' },
          studentId: { type: 'string', example: 'SV001' },
          courseId: { type: 'string', example: 'IT101' },
          fee: { type: 'number', exclusiveMinimum: true, minimum: 0, example: 3500000, description: 'Học phí (VND), số > 0' },
        },
      },
      Fee: {
        type: 'object',
        properties: {
          feeId: { type: 'string', example: 'FEE-0001' },
          registrationId: { type: 'string', example: 'REG-20261202-0001' },
          studentId: { type: 'string', example: 'SV001' },
          courseId: { type: 'string', example: 'IT101' },
          amount: { type: 'number', example: 3500000 },
          currency: { type: 'string', example: 'VND' },
          status: { type: 'string', enum: ['PENDING'], example: 'PENDING' },
          receivedAt: { type: 'string', format: 'date-time', example: '2026-12-02T14:50:01.120Z' },
        },
      },
      FeeCreated: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'finance' },
          registrationId: { type: 'string', example: 'REG-20261202-0001' },
          message: { type: 'string', example: 'Fee recorded' },
          data: ref('Fee'),
        },
      },
      FeeList: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'finance' },
          count: { type: 'integer', example: 1 },
          items: { type: 'array', items: ref('Fee') },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          service: { type: 'string', example: 'finance' },
          registrationId: { type: 'string', nullable: true, example: 'REG-20261202-0001' },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', enum: ['MISSING_FIELD', 'INVALID_FEE', 'DUPLICATE', 'NOT_FOUND', 'INVALID_JSON'] },
              message: { type: 'string', example: 'fee must be a number > 0' },
            },
          },
        },
      },
      GenericOk: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'finance' },
          message: { type: 'string' },
          data: { type: 'object' },
        },
      },
      Health: {
        type: 'object',
        properties: {
          service: { type: 'string', example: 'finance' },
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
          service: { type: 'string', example: 'finance' },
          action: { type: 'string', enum: ['RECEIVED', 'SAVED', 'REJECTED', 'ERROR'] },
          target: { type: 'string', nullable: true },
          method: { type: 'string', example: 'POST' },
          url: { type: 'string', example: '/fees' },
          httpStatus: { type: 'integer', nullable: true, example: 201 },
          durationMs: { type: 'integer', nullable: true, example: 3 },
          error: { type: 'string', nullable: true, example: null },
        },
      },
      LogList: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          service: { type: 'string', example: 'finance' },
          registrationId: { type: 'string', nullable: true },
          count: { type: 'integer', example: 2 },
          logs: { type: 'array', items: ref('LogEntry') },
        },
      },
    },
  },
};
