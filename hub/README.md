# 🔀 Integration Hub Service — cổng 3005

Dịch vụ trung tâm trong kiến trúc **Hub-and-Spoke** (EAI – Chủ đề 05). Tiếp nhận sự kiện đăng ký học phần từ `Academic` qua `POST /events`, kiểm tra dữ liệu, chuyển tiếp sang `LMS`, `Finance` và `Notification` (khi bật), đồng thời ghi log tập trung theo `registrationId`.

## 1. Cài đặt & chạy

```bash
cd hub
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm start
```

Kiểm tra nhanh:
- Health: http://localhost:3005/health
- Tuyến định tuyến: http://localhost:3005/routes

## 2. Cấu hình (`.env`)

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `3005` | Cổng Integration Hub |
| `DATA_DIR` | `data` | Thư mục lưu `events.json` và `logs.json` |
| `CORS_ORIGIN` | `*` | Origin cho phép gọi API |
| `TARGET_TIMEOUT_MS` | `3000` | Timeout khi gọi tới từng dịch vụ đích (ms) |
| `LMS_URL` | `http://localhost:3002` | Địa chỉ LMS |
| `FINANCE_URL` | `http://localhost:3003` | Địa chỉ Finance |
| `NOTIFICATION_URL` | `http://localhost:3004` | Địa chỉ Notification |
| `ENABLE_NOTIFICATION` | `false` | `false` = 3 liên kết (cơ bản), `true` = 4 liên kết (+ Notification) |

## 3. API chính

| Method | Đường dẫn | Mục đích |
|---|---|---|
| `GET` | `/health` | Trạng thái Hub, cổng, số liên kết và các đích đang bật |
| `GET` | `/routes` | Xem cấu hình định tuyến (`Academic -> Hub -> LMS/Finance/Notification`) |
| `POST` | `/events` | Nhận sự kiện từ Academic và chuyển tiếp tới các đích |
| `GET` | `/events` | Danh sách sự kiện đã xử lý (lọc: `registrationId`, `studentId`, `courseId`) |
| `GET` | `/events/:id` | Chi tiết sự kiện theo `eventId` hoặc `registrationId` |
| `DELETE` | `/events` | Xóa danh sách sự kiện (reset demo) |
| `GET` | `/logs?registrationId=` | Xem log tập trung tại Hub |
| `DELETE` | `/logs` | Xóa log (reset demo) |

## 4. Gọi thử nhanh (PowerShell)

```powershell
# Kiểm tra tuyến hiện tại
Invoke-RestMethod http://localhost:3005/routes

# Gửi sự kiện đăng ký
Invoke-RestMethod -Method Post -Uri http://localhost:3005/events -ContentType 'application/json' `
  -Body '{"registrationId":"REG-20261205-0001","studentId":"SV001","courseId":"IT101","courseName":"Nhập môn CNTT","fee":3500000}'

# Xem log theo registrationId
Invoke-RestMethod "http://localhost:3005/logs?registrationId=REG-20261205-0001"
```

## 5. Kiểm thử tự động

```bash
cd hub
npm test
```

Chạy đầy đủ các kịch bản: cơ bản 3 liên kết, mở rộng Notification 4 liên kết (không sửa `academic/hub.js`), lỗi 1 đích (`Finance` tắt), sự cố Hub (dừng Hub -> lỗi kết nối -> khởi động lại Hub -> phục hồi), và kiểm tra dữ liệu không hợp lệ `400`.

### Chạy nhanh 3 dịch vụ mock (`3002`, `3003`, `3004`) để quay video / demo độc lập

Nếu chưa bật các app của Bảo, bạn có thể chạy sẵn 3 dịch vụ giả lập ở một terminal riêng:

```bash
cd hub
npm run mock:targets
```

Hoặc giả lập tắt riêng `Finance` để demo lỗi 1 đích (M07):

```bash
cd hub
npm run mock:targets -- --exclude=finance
```
