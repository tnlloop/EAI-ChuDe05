# Kiến trúc Hub-and-Spoke (M01) — Chủ đề 05 EAI

Tài liệu thiết kế kiến trúc **Hub-and-Spoke** cho nghiệp vụ **Đăng ký học phần**, thống nhất hợp đồng API với các dịch vụ của Bảo (`LMS`, `Finance`, `Notification`, `Academic`) và đối chiếu với mô hình **Point-to-Point** của Ly.

---

## 1. Sơ đồ kiến trúc

### 1.1. Giai đoạn cơ bản (chưa bật Notification — 3 liên kết)

```mermaid
flowchart LR
    A["Academic Service<br/>:3001<br/>POST /registrations<br/>(academic/hub.js)"] -->|"1. POST /events<br/>(Payload chuẩn)"| H["Integration Hub<br/>:3005<br/>POST /events<br/>GET /health, /routes, /logs"]
    H -->|"2. POST /enrollments<br/>{registrationId, studentId, courseId, courseName}"| L["LMS Service<br/>:3002"]
    H -->|"3. POST /fees<br/>{registrationId, studentId, courseId, fee}"| F["Finance Service<br/>:3003"]
```

- **Tổng số liên kết cấu hình**: **3 liên kết** (`Academic → Hub`, `Hub → LMS`, `Hub → Finance`).
- `Academic` **không** biết URL của `LMS` hay `Finance`, chỉ gọi duy nhất `Integration Hub` tại `POST /events`.

### 1.2. Giai đoạn mở rộng (bật Notification — 4 liên kết)

```mermaid
flowchart LR
    A["Academic Service<br/>:3001<br/>(KHÔNG đổi code/cấu hình)"] -->|"1. POST /events"| H["Integration Hub<br/>:3005<br/>(Thêm tuyến Notification)"]
    H -->|"2. POST /enrollments"| L["LMS Service<br/>:3002"]
    H -->|"3. POST /fees"| F["Finance Service<br/>:3003"]
    H -->|"4. POST /notifications<br/>(+ eventType)"| N["Notification Service<br/>:3004"]
```

- **Tổng số liên kết cấu hình**: **4 liên kết** (`Academic → Hub`, `Hub → LMS`, `Hub → Finance`, `Hub → Notification`).
- Khi thêm `Notification`, chỉ cập nhật cấu hình tuyến tại `Hub` (`ENABLE_NOTIFICATION=true`), **không cần sửa module `academic/hub.js` hay logic gửi sự kiện của `Academic`**.

*(File sơ đồ Draw.io tương ứng: `docs/hub-and-spoke-diagram.drawio`)*

---

## 2. Hợp đồng API thống nhất

### 2.1. Đầu vào Hub: `POST http://localhost:3005/events`

`Academic` (qua `academic/hub.js`) gửi dữ liệu đăng ký chuẩn:

```json
{
  "registrationId": "REG-20261205-0001",
  "studentId": "SV001",
  "courseId": "IT101",
  "courseName": "Nhập môn CNTT",
  "fee": 3500000,
  "eventType": "REGISTRATION_CREATED"
}
```

| Trường | Kiểu | Bắt buộc | Ghi chú |
|---|---|---|---|
| `registrationId` | string | Có | Mã đăng ký do Academic sinh, giữ nguyên xuyên suốt mọi dịch vụ |
| `studentId` | string | Có | Mã sinh viên |
| `courseId` | string | Có | Mã học phần |
| `courseName` | string | Có | Tên học phần |
| `fee` | number | Có | Số tiền học phí (`> 0`) |
| `eventType` | string | Không | Mặc định `"REGISTRATION_CREATED"` nếu không truyền |

### 2.2. Định tuyến & chuyển đổi dữ liệu (Routing & Transformation) tại Hub

Hub giữ nguyên `registrationId` và tách/chuyển đổi payload phù hợp với validator của từng dịch vụ đích:

| Đích | Endpoint | Payload Hub gửi đi | Điều kiện bật |
|---|---|---|---|
| **LMS** | `POST {LMS_URL}/enrollments` | `{ registrationId, studentId, courseId, courseName }` | Luôn bật |
| **Finance** | `POST {FINANCE_URL}/fees` | `{ registrationId, studentId, courseId, fee }` | Luôn bật |
| **Notification** | `POST {NOTIFICATION_URL}/notifications` | `{ registrationId, studentId, eventType, courseName }` | Khi `ENABLE_NOTIFICATION=true` |

> **Lợi thế Hub-and-Spoke thể hiện rõ ở Notification**: `Notification` yêu cầu trường `eventType` (không yêu cầu `courseId`, `fee`), trong khi dữ liệu gốc của đăng ký học phần không nhất thiết có sẵn `eventType`. Hub tự bổ sung/chuyển đổi `eventType: "REGISTRATION_CREATED"` ngay tại lớp tích hợp trung tâm mà không làm thay đổi giao tiếp từ `Academic`.

### 2.3. Phản hồi từ Hub về Academic

- **Dữ liệu vào Hub không hợp lệ (`400 Bad Request`)**:
  ```json
  {
    "success": false,
    "service": "hub",
    "registrationId": "REG-20261205-0001",
    "error": {
      "code": "MISSING_FIELD",
      "message": "Missing or invalid required field(s): courseId"
    }
  }
  ```

- **Đã tiếp nhận và định tuyến tới các đích**:
  - HTTP `200`: Tất cả đích đang bật đều thành công (`success: true`).
  - HTTP `207`: Thành công một phần (`success: false`, có ít nhất 1 đích thành công và 1 đích lỗi).
  - HTTP `502`: Tất cả đích đang bật đều thất bại (`success: false`).

  ```json
  {
    "success": true,
    "service": "hub",
    "registrationId": "REG-20261205-0001",
    "message": "Event forwarded to all targets successfully",
    "data": {
      "mode": "hub",
      "eventType": "REGISTRATION_CREATED",
      "connectionCount": 3,
      "allSucceeded": true,
      "partialFailure": false,
      "summary": {
        "totalTargets": 2,
        "succeeded": 2,
        "failed": 0
      },
      "targets": {
        "lms": { "service": "lms", "success": true, "httpStatus": 201, "durationMs": 12 },
        "finance": { "service": "finance", "success": true, "httpStatus": 201, "durationMs": 15 }
      },
      "results": [
        {
          "service": "lms",
          "url": "http://localhost:3002/enrollments",
          "success": true,
          "httpStatus": 201,
          "durationMs": 12,
          "error": null
        },
        {
          "service": "finance",
          "url": "http://localhost:3003/fees",
          "success": true,
          "httpStatus": 201,
          "durationMs": 15,
          "error": null
        }
      ]
    }
  }
  ```

### 2.4. API quản trị & quan sát tập trung trên Hub

| Method | Endpoint | Mục đích |
|---|---|---|
| `GET` | `/health` | Kiểm tra trạng thái Hub (`UP`), cổng và số liên kết đang cấu hình |
| `GET` | `/routes` | Xem danh sách tuyến đích đang cấu hình (bật/tắt Notification) |
| `POST` | `/events` | Nhận sự kiện đăng ký từ Academic và chuyển tiếp |
| `GET` | `/events` | Xem danh sách sự kiện Hub đã xử lý (lọc theo `registrationId`, `studentId`, `courseId`) |
| `GET` | `/events/:registrationId` | Chi tiết sự kiện theo `registrationId` |
| `DELETE` | `/events` | Xóa dữ liệu sự kiện (reset demo) |
| `GET` | `/logs?registrationId=` | Xem log tập trung tại Hub (lọc theo `registrationId`) |
| `DELETE` | `/logs` | Xóa log (reset demo) |

---

## 3. Phân tích sự cố đặc trưng (M06, M07)

1. **Lỗi một đích (Single Spoke Failure)**:
   - Ví dụ `Finance (3003)` ngừng hoạt động hoặc trả lỗi `400`/`409`.
   - Hub gọi các đích song song độc lập với timeout (`TARGET_TIMEOUT_MS=3000`).
   - `LMS` vẫn nhận và lưu bản ghi `201`; `Finance` trả `success: false` kèm `error` (`CONNECTION_REFUSED`, `TIMEOUT`, hoặc lỗi HTTP).
   - Hub trả HTTP `207` với `success: false`, `partialFailure: true`, báo rõ trạng thái từng đích về `Academic`.
2. **Lỗi Hub (Single Point of Failure - SPOF)**:
   - Khi tiến trình `Hub (3005)` dừng, `Academic` gọi `POST /events` gặp `ECONNREFUSED`.
   - Module `academic/hub.js` bắt lỗi kết nối an toàn (không làm sập `Academic`), trả về `hubAvailable: false`, `error.code: "HUB_UNAVAILABLE"`.
   - `LMS` và `Finance` vẫn sống bình thường nhưng **không nhận được sự kiện mới** vì luồng tích hợp đi qua Hub.
   - Sau khi khởi động lại `Hub`, đăng ký mới hoạt động bình thường trở lại.
