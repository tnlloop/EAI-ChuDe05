// Cấu hình riêng của ứng dụng Notification. Giao diện còn lại dùng chung và đọc từ file này.
import { courseName, courseOptions, studentName, studentOptions } from './sampleData.js';
import { formatDateTime, formatNumber, genRegistrationId, isToday } from './utils.js';

const EVENT_LABELS = {
  REGISTRATION_CREATED: 'Đăng ký học phần thành công',
  REGISTRATION_CANCELLED: 'Huỷ đăng ký học phần',
  FEE_DUE: 'Nhắc đóng học phí',
};
const eventOptions = Object.entries(EVENT_LABELS).map(([value, label]) => ({ value, label }));
const eventLabel = (type) => EVENT_LABELS[type] || type;

const config = {
  title: 'Notification',
  tagline: 'Thông báo cho sinh viên',
  apiBase: import.meta.env.VITE_API_URL || 'http://localhost:3004',
  theme: { accent: '#b45309' },

  resource: 'notifications',
  idField: 'notificationId',

  page: {
    title: 'Thông báo đã gửi',
    description: 'Thông báo gửi tới sinh viên khi đăng ký, huỷ đăng ký hoặc đến hạn đóng học phí. Đây là bản thử nghiệm: thông báo được lưu lại, chưa gửi tin nhắn hay email thật.',
    addLabel: 'Gửi thông báo',
    itemName: 'thông báo',
    emptyTitle: 'Chưa có thông báo nào',
    emptyText: 'Bấm "Gửi thông báo" để tạo thông báo cho một sinh viên.',
  },

  dialog: { title: 'Gửi thông báo cho sinh viên', submit: 'Gửi thông báo' },

  fields: [
    { name: 'studentId', label: 'Người nhận', type: 'select', placeholder: 'Chọn sinh viên', options: studentOptions },
    { name: 'eventType', label: 'Loại thông báo', type: 'select', placeholder: 'Chọn loại thông báo', options: eventOptions },
    { name: 'courseId', label: 'Học phần liên quan', type: 'select', placeholder: 'Chọn học phần', options: courseOptions },
  ],
  defaults: { studentId: '', eventType: 'REGISTRATION_CREATED', courseId: '' },

  validate: (v) => {
    const errors = {};
    if (!v.studentId) errors.studentId = 'Vui lòng chọn người nhận.';
    if (!v.eventType) errors.eventType = 'Vui lòng chọn loại thông báo.';
    if (!v.courseId) errors.courseId = 'Vui lòng chọn học phần.';
    return errors;
  },

  buildPayload: (v) => ({
    registrationId: genRegistrationId(),
    studentId: v.studentId,
    eventType: v.eventType,
    courseName: courseName(v.courseId),
  }),

  successMessage: (v) => `Đã gửi thông báo "${eventLabel(v.eventType)}" cho ${studentName(v.studentId)}.`,

  columns: [
    { label: 'Người nhận', value: (r) => studentName(r.studentId), strong: true },
    { label: 'Loại thông báo', value: (r) => eventLabel(r.eventType) },
    { label: 'Nội dung', value: (r) => r.message },
    { label: 'Trạng thái', value: () => 'Đã gửi', tone: () => 'ok' },
    { label: 'Thời gian', value: (r) => formatDateTime(r.createdAt), muted: true },
  ],

  filter: { allLabel: 'Tất cả loại thông báo', options: eventOptions, get: (r) => r.eventType },

  stats: (items) => [
    { label: 'Thông báo đã gửi', value: formatNumber(items.length) },
    { label: 'Sinh viên đã nhận', value: formatNumber(new Set(items.map((i) => i.studentId)).size) },
    { label: 'Gửi hôm nay', value: formatNumber(items.filter((i) => isToday(i.createdAt)).length) },
  ],
};

export default config;
