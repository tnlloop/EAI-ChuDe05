# 🔔 Notification Service — cổng 3004

Tạo thông báo giả lập (không gửi SMS/email thật). Thuộc dự án **EAI – Chủ đề 05: So sánh Point-to-Point và Hub-and-Spoke**.

Notification chỉ **nhận** dữ liệu (không gọi dịch vụ nào khác) và chạy độc lập hoàn toàn, nên dùng chung được cho cả hai chế độ tích hợp (`p2p` và `hub`).

| | Backend | Frontend |
|---|---|---|
| Công nghệ | Node.js + Express | React + Vite |
| Cổng | **3004** | **5004** |
| Địa chỉ | http://localhost:3004 | http://localhost:5004 |
| Swagger UI | http://localhost:3004/api-docs | — |

Dữ liệu lưu trong file JSON `backend/data/notifications.json` (bản ghi) và `backend/data/logs.json` (log). Mỗi lần tạo bản ghi, file được ghi ngay.

## 1. Yêu cầu

- Node.js ≥ 18 (đã thử với Node 22) và npm.

## 2. Cách chạy

Mở **2 terminal**.

**Terminal 1 — Backend**
```bash
cd Notification/backend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm start                   # hoặc: npm run dev (tự khởi động lại khi sửa code)
```
Kiểm tra: http://localhost:3004/health → `{"service":"notification","status":"UP", ...}`

**Terminal 2 — Frontend**
```bash
cd Notification/frontend
npm install
copy .env.example .env      # macOS/Linux: cp .env.example .env
npm start
```
Mở http://localhost:5004

> Không có file `.env` vẫn chạy được vì code có giá trị mặc định (cổng 3004). Muốn đổi cổng: sửa `PORT` ở `backend/.env` và `VITE_API_URL` ở `frontend/.env`.

Chạy cả 3 ứng dụng (LMS, Finance, Notification) cùng lúc: xem `start-all.ps1` ở thư mục gốc repo.

### Biến môi trường (`backend/.env`)

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `3004` | Cổng backend |
| `DATA_DIR` | `data` | Thư mục lưu file JSON (tính từ thư mục `backend`) |
| `CORS_ORIGIN` | `*` | Origin được gọi API từ trình duyệt (`*` = tất cả) |

## 3. Cấu trúc thư mục

```
Notification/
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── data/                      # file JSON sinh ra khi chạy (không commit)
│   └── src/
│       ├── server.js              # khởi động server, bắt lỗi, tắt an toàn
│       ├── app.js                 # dựng Express: middleware, Swagger, routes
│       ├── config/                # đọc .env, cổng, thư mục dữ liệu
│       ├── routes/                # khai báo endpoint (notification.routes.js, system.routes.js)
│       ├── controllers/           # nhận request, trả response (notification.controller.js, ...)
│       ├── services/              # nghiệp vụ + ghi log (notification.service.js, log.service.js)
│       ├── repositories/          # đọc/ghi file JSON (notification.repository.js, log.repository.js)
│       ├── validators/            # kiểm tra dữ liệu vào
│       ├── middlewares/           # requestLogger, notFound, errorHandler
│       ├── utils/                 # AppError, response (khuôn phản hồi), jsonStore
│       └── docs/swagger.js        # đặc tả OpenAPI 3 kèm ví dụ mẫu
└── frontend/
    ├── package.json, vite.config.js, index.html, .env.example
    └── src/
        ├── config.js              # cấu hình riêng của ứng dụng (form, cột bảng, thống kê)
        ├── sampleData.js          # sinh viên / học phần mẫu cho ô chọn
        ├── api.js                 # gọi backend
        ├── hooks/useBackend.js    # tải dữ liệu + health + tự làm mới
        ├── components/            # Header, StatCards, RecordDialog, RecordTable, ...
        └── styles.css
```

Luồng xử lý một request: `route → controller → service → (validator, repository) → file JSON`; lỗi đi qua `errorHandler` để luôn trả đúng khuôn.

## 4. API

Swagger UI (có ví dụ mẫu cho từng response): **http://localhost:3004/api-docs** — file OpenAPI thô: `/api-docs.json`.

| Method | Đường dẫn | Mục đích |
|---|---|---|
| **POST** | `/notifications` | **API chính** — tạo thông báo giả lập |
| GET | `/notifications` | Danh sách bản ghi (lọc: `registrationId`, `studentId`, `eventType`) |
| GET | `/notifications/:id` | 1 bản ghi theo `notificationId` hoặc `registrationId` |
| DELETE | `/notifications` | Xoá toàn bộ bản ghi (reset demo) |
| GET | `/health` | Kiểm tra dịch vụ còn sống |
| GET | `/logs?registrationId=` | Log theo mã đăng ký (bỏ trống = toàn bộ) |
| DELETE | `/logs` | Xoá toàn bộ log (reset demo) |

### Dữ liệu vào `POST /notifications`

| Trường | Điều kiện hợp lệ | HTTP | Mã lỗi |
|---|---|---|---|
| `registrationId` | Bắt buộc, chuỗi không rỗng, chưa tồn tại trong Notification | 400 / 409 | `MISSING_FIELD` / `DUPLICATE` |
| `studentId` | Bắt buộc, chuỗi không rỗng | 400 | `MISSING_FIELD` |
| `eventType` | Bắt buộc, ví dụ `REGISTRATION_CREATED` | 400 | `MISSING_FIELD` |
| `courseName` | Bắt buộc, dùng để dựng nội dung thông báo | 400 | `MISSING_FIELD` |

Nội dung `message` dựng theo `eventType`: `REGISTRATION_CREATED` → *"Ban da dang ky hoc phan <courseName> thanh cong"*, ngoài ra có `REGISTRATION_CANCELLED`, `FEE_DUE`; sự kiện khác dùng mẫu chung. Kênh luôn là `SIMULATED`.

Dịch vụ **chạy độc lập từ đầu**, chưa nối vào Academic hay Hub: Ly (`p2p.js`) và Minh (Hub) bật tích hợp sau khi demo cơ bản chạy.

### Bản ghi được lưu

```json
{
  "notificationId": "NTF-0001",
  "registrationId": "REG-20261202-0001",
  "studentId": "SV001",
  "eventType": "REGISTRATION_CREATED",
  "courseName": "Nhap mon CNTT",
  "message": "Ban da dang ky hoc phan Nhap mon CNTT thanh cong",
  "channel": "SIMULATED",
  "createdAt": "2026-12-02T14:50:01.120Z"
}
```

### Khuôn phản hồi (thống nhất cả nhóm)

```jsonc
// Thành công — 201
{ "success": true, "service": "notification", "registrationId": "REG-...", "message": "...", "data": { } }

// Lỗi — 400 / 404 / 409
{ "success": false, "service": "notification", "registrationId": "REG-...",
  "error": { "code": "MISSING_FIELD", "message": "..." } }

// Danh sách — 200
{ "success": true, "service": "notification", "count": 2, "items": [] }
```

| Mã HTTP | Khi nào |
|---|---|
| 201 | Tạo bản ghi mới thành công |
| 200 | Đọc dữ liệu, `/health`, `/logs` |
| 400 | Thiếu trường bắt buộc / sai kiểu / giá trị (không tạo bản ghi), hoặc JSON sai (`INVALID_JSON`) |
| 404 | Không tìm thấy bản ghi hoặc đường dẫn |
| 409 | `registrationId` đã tồn tại (`DUPLICATE`) — tránh ghi trùng khi gửi lại |

### Log

Mỗi request ghi log vào `data/logs.json`, truy theo `registrationId`:

```json
{ "time": "2026-12-02T14:50:01.120Z", "registrationId": "REG-...", "service": "notification",
  "action": "SAVED", "target": null, "method": "POST", "url": "/notifications",
  "httpStatus": 201, "durationMs": 3, "error": null }
```
`action`: `RECEIVED` (nhận) → `SAVED` (lưu xong) hoặc `REJECTED`/`ERROR` (bị từ chối, kèm mã lỗi). Log giữ tối đa 1000 dòng gần nhất.

## 5. Gọi thử bằng curl

```bash
# Kiểm tra sống
curl http://localhost:3004/health

# Dữ liệu đúng → 201, bản ghi xuất hiện trong data/notifications.json
curl -X POST http://localhost:3004/notifications -H "Content-Type: application/json" \
  -d '{"registrationId":"REG-20261202-0001","studentId":"SV001","eventType":"REGISTRATION_CREATED","courseName":"Nhap mon CNTT"}'

# Gửi lại đúng registrationId → 409 DUPLICATE
# Dữ liệu sai → 400 (Thiếu `eventType` → `400 MISSING_FIELD`)
curl -X POST http://localhost:3004/notifications -H "Content-Type: application/json" \
  -d '{"registrationId":"REG-20261202-0002","studentId":"SV001","courseName":"Nhap mon CNTT"}'

# Xem bản ghi và log
curl http://localhost:3004/notifications
curl "http://localhost:3004/logs?registrationId=REG-20261202-0001"
```

**PowerShell** (Windows):
```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3004/notifications -ContentType 'application/json' `
  -Body '{"registrationId":"REG-20261202-0001","studentId":"SV001","eventType":"REGISTRATION_CREATED","courseName":"Nhap mon CNTT"}'
```

Có thể import `http://localhost:3004/api-docs.json` vào Postman (Import → Link) để có sẵn toàn bộ request.

## 6. Giao diện (React)

Giao diện dành cho **người dùng bình thường**, không cần biết API:

- Trang chính: tiêu đề, 3 số liệu tổng quan, danh sách có **tìm kiếm** và **bộ lọc**.
- Nút chính (ví dụ *Gửi thông báo*) mở hộp thoại: chỉ **chọn sinh viên / học phần từ danh sách**; mã đăng ký được tự sinh, không phải nhập.
- Thông báo kết quả và lỗi bằng tiếng Việt dễ hiểu (không hiện mã lỗi hay JSON); thiếu thông tin thì báo ngay dưới ô nhập; trùng dữ liệu được chặn trước khi gửi.
- Danh sách tự cập nhật mỗi 5 giây nên thấy ngay bản ghi do Academic / Hub tạo ra; mất kết nối backend sẽ có thông báo dễ hiểu.
- Danh sách sinh viên / học phần mẫu nằm ở `frontend/src/sampleData.js` (cùng bộ dữ liệu với Academic).

Phần kỹ thuật (log, JSON, thử lỗi) dành cho dev: dùng **Swagger** (`/api-docs`) hoặc Postman/curl ở mục 4–5, không đưa lên giao diện người dùng.

## 7. Kiểm thử nhanh (checklist)

- [ ] Dữ liệu đúng → 201 và bản ghi có trong `GET /notifications` và file `data/notifications.json`
- [ ] Dữ liệu sai → 400, **không** tạo bản ghi
- [ ] Gửi trùng `registrationId` → 409, không ghi trùng
- [ ] `GET /health` trả `UP`; tắt backend thì giao diện báo *Mất kết nối*
- [ ] `GET /logs?registrationId=...` thấy `RECEIVED` rồi `SAVED`/`REJECTED`
- [ ] Chạy độc lập khi các dịch vụ khác đang tắt
