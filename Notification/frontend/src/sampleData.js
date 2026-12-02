// Danh sách sinh viên / học phần mẫu dùng cho các ô chọn (cùng bộ dữ liệu với Academic).
export const students = [
  { id: 'SV001', name: 'Nguyễn Văn An' },
  { id: 'SV002', name: 'Trần Thị Bình' },
  { id: 'SV003', name: 'Lê Văn Cường' },
  { id: 'SV004', name: 'Phạm Thu Dung' },
];

export const courses = [
  { id: 'IT101', name: 'Nhập môn CNTT', fee: 3500000 },
  { id: 'IT102', name: 'Lập trình căn bản', fee: 4200000 },
  { id: 'IT201', name: 'Cấu trúc dữ liệu', fee: 4000000 },
  { id: 'IT202', name: 'Cơ sở dữ liệu', fee: 4500000 },
];

export const studentName = (id) => students.find((s) => s.id === id)?.name || id || '—';
export const courseName = (id) => courses.find((c) => c.id === id)?.name || id || '—';
export const courseFee = (id) => courses.find((c) => c.id === id)?.fee;

export const studentOptions = students.map((s) => ({ value: s.id, label: `${s.name} (${s.id})` }));
export const courseOptions = courses.map((c) => ({ value: c.id, label: `${c.name} (${c.id})` }));
