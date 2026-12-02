// Cấu hình riêng của ứng dụng LMS. Giao diện còn lại dùng chung và đọc từ file này.
import { courseName, courseOptions, studentName, studentOptions } from './sampleData.js';
import { formatDateTime, formatNumber, genRegistrationId } from './utils.js';

const config = {
  title: 'LMS',
  tagline: 'Quản lý lớp học',
  apiBase: import.meta.env.VITE_API_URL || 'http://localhost:3002',
  theme: { accent: '#2563eb' },

  resource: 'enrollments',
  idField: 'enrollmentId',

  page: {
    title: 'Danh sách ghi danh',
    description: 'Sinh viên đã được ghi nhận tham gia các lớp học phần.',
    addLabel: 'Thêm ghi danh',
    itemName: 'lượt ghi danh',
    emptyTitle: 'Chưa có ai được ghi danh',
    emptyText: 'Bấm "Thêm ghi danh" để đưa sinh viên vào một lớp học phần.',
  },

  dialog: { title: 'Thêm sinh viên vào lớp', submit: 'Ghi danh' },

  fields: [
    { name: 'studentId', label: 'Sinh viên', type: 'select', placeholder: 'Chọn sinh viên', options: studentOptions },
    { name: 'courseId', label: 'Học phần', type: 'select', placeholder: 'Chọn học phần', options: courseOptions },
  ],
  defaults: { studentId: '', courseId: '' },

  validate: (v, items) => {
    const errors = {};
    if (!v.studentId) errors.studentId = 'Vui lòng chọn sinh viên.';
    if (!v.courseId) errors.courseId = 'Vui lòng chọn học phần.';
    if (!errors.courseId && !errors.studentId && items.some((i) => i.studentId === v.studentId && i.courseId === v.courseId)) {
      errors.courseId = 'Sinh viên này đã được ghi danh vào học phần này.';
    }
    return errors;
  },

  buildPayload: (v) => ({
    registrationId: genRegistrationId(),
    studentId: v.studentId,
    courseId: v.courseId,
    courseName: courseName(v.courseId),
  }),

  successMessage: (v) => `Đã ghi danh ${studentName(v.studentId)} vào lớp ${courseName(v.courseId)}.`,

  columns: [
    { label: 'Sinh viên', value: (r) => studentName(r.studentId), strong: true },
    { label: 'Mã SV', value: (r) => r.studentId, muted: true },
    { label: 'Học phần', value: (r) => r.courseName },
    { label: 'Trạng thái', value: () => 'Đã ghi danh', tone: () => 'ok' },
    { label: 'Mã đăng ký', value: (r) => r.registrationId, muted: true },
    { label: 'Thời gian', value: (r) => formatDateTime(r.receivedAt), muted: true },
  ],

  filter: { allLabel: 'Tất cả học phần', options: courseOptions, get: (r) => r.courseId },

  stats: (items) => [
    { label: 'Lượt ghi danh', value: formatNumber(items.length) },
    { label: 'Sinh viên đang học', value: formatNumber(new Set(items.map((i) => i.studentId)).size) },
    { label: 'Học phần đang mở lớp', value: formatNumber(new Set(items.map((i) => i.courseId)).size) },
  ],
};

export default config;
