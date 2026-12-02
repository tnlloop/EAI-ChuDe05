// Cấu hình riêng của ứng dụng Finance. Giao diện còn lại dùng chung và đọc từ file này.
import { courseFee, courseName, courseOptions, studentName, studentOptions } from './sampleData.js';
import { formatDateTime, formatMoney, formatNumber, genRegistrationId } from './utils.js';

const config = {
  title: 'Finance',
  tagline: 'Quản lý học phí',
  apiBase: import.meta.env.VITE_API_URL || 'http://localhost:3003',
  theme: { accent: '#0f766e' },

  resource: 'fees',
  idField: 'feeId',

  page: {
    title: 'Khoản học phí',
    description: 'Các khoản học phí sinh viên phải đóng cho từng học phần.',
    addLabel: 'Tạo khoản học phí',
    itemName: 'khoản học phí',
    emptyTitle: 'Chưa có khoản học phí nào',
    emptyText: 'Bấm "Tạo khoản học phí" để ghi nhận học phí cho sinh viên.',
  },

  dialog: { title: 'Tạo khoản học phí', submit: 'Tạo khoản phí' },

  fields: [
    { name: 'studentId', label: 'Sinh viên', type: 'select', placeholder: 'Chọn sinh viên', options: studentOptions },
    { name: 'courseId', label: 'Học phần', type: 'select', placeholder: 'Chọn học phần', options: courseOptions },
    {
      name: 'amount',
      label: 'Số tiền học phí',
      type: 'money',
      suffix: 'đ',
      placeholder: 'Ví dụ: 3.500.000',
      hint: (v) => (courseFee(v.courseId) ? `Học phí niêm yết của học phần: ${formatMoney(courseFee(v.courseId))}` : ''),
    },
  ],
  defaults: { studentId: '', courseId: '', amount: '' },

  // Chọn học phần thì tự điền học phí niêm yết (vẫn sửa được)
  onChange: (name, value) => (name === 'courseId' && courseFee(value) ? { amount: String(courseFee(value)) } : {}),

  validate: (v, items) => {
    const errors = {};
    if (!v.studentId) errors.studentId = 'Vui lòng chọn sinh viên.';
    if (!v.courseId) errors.courseId = 'Vui lòng chọn học phần.';
    if (!v.amount || Number(v.amount) <= 0) errors.amount = 'Vui lòng nhập số tiền lớn hơn 0.';
    if (!errors.studentId && !errors.courseId && items.some((i) => i.studentId === v.studentId && i.courseId === v.courseId)) {
      errors.courseId = 'Sinh viên này đã có khoản học phí cho học phần này.';
    }
    return errors;
  },

  buildPayload: (v) => ({
    registrationId: genRegistrationId(),
    studentId: v.studentId,
    courseId: v.courseId,
    fee: Number(v.amount),
  }),

  successMessage: (v) => `Đã tạo khoản học phí ${formatMoney(Number(v.amount))} cho ${studentName(v.studentId)}.`,

  columns: [
    { label: 'Sinh viên', value: (r) => studentName(r.studentId), strong: true },
    { label: 'Học phần', value: (r) => courseName(r.courseId) },
    { label: 'Số tiền', value: (r) => formatMoney(r.amount), strong: true },
    { label: 'Trạng thái', value: () => 'Chưa thanh toán', tone: () => 'warn' },
    { label: 'Mã đăng ký', value: (r) => r.registrationId, muted: true },
    { label: 'Thời gian', value: (r) => formatDateTime(r.receivedAt), muted: true },
  ],

  filter: { allLabel: 'Tất cả học phần', options: courseOptions, get: (r) => r.courseId },

  stats: (items) => [
    { label: 'Tổng học phí phải thu', value: formatMoney(items.reduce((s, i) => s + (i.amount || 0), 0)) },
    { label: 'Khoản chưa thanh toán', value: formatNumber(items.filter((i) => i.status === 'PENDING').length) },
    { label: 'Sinh viên có khoản phí', value: formatNumber(new Set(items.map((i) => i.studentId)).size) },
  ],
};

export default config;
