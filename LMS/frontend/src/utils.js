export const formatNumber = (n) => new Intl.NumberFormat('vi-VN').format(n);

export const formatMoney = (n) =>
  typeof n === 'number'
    ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n)
    : '—';

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('vi-VN', { hour12: false, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const isToday = (iso) => {
  const d = new Date(iso);
  return !Number.isNaN(d.getTime()) && d.toDateString() === new Date().toDateString();
};

/** Mã đăng ký tự sinh: REG-YYYYMMDD-XXXX (người dùng không cần nhập) */
export function genRegistrationId() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `REG-${ymd}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
}

/** Chuyển lỗi kỹ thuật của backend thành câu dễ hiểu cho người dùng */
export function friendlyError(err) {
  switch (err?.code) {
    case 'NETWORK_ERROR':
      return 'Không thể kết nối tới hệ thống. Vui lòng thử lại sau ít phút.';
    case 'MISSING_FIELD':
      return 'Thông tin chưa đầy đủ. Vui lòng kiểm tra lại các ô bắt buộc.';
    case 'INVALID_FEE':
      return 'Học phí phải là một số lớn hơn 0.';
    case 'DUPLICATE':
      return 'Thông tin này đã được ghi nhận trước đó.';
    default:
      return 'Có lỗi xảy ra. Vui lòng thử lại.';
  }
}
