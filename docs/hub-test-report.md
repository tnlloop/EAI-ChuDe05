# Báo cáo Kiểm thử & Bàn giao Hub-and-Spoke (M04 – M07)

Tài liệu tổng hợp kết quả kiểm thử thực tế của phân hệ **Integration Hub (`hub/`)** và module tích hợp **`academic/hub.js`**, dùng để bàn giao cho **Bảo** (gắn vào `Academic`) và **Ly** (lập bảng so sánh Point-to-Point vs Hub-and-Spoke).

---

## 1. Thống kê số liên kết (M05, M07)

| Giai đoạn | Các liên kết cấu hình | Số liên kết | Thay đổi tại `Academic` (`academic/hub.js`) |
|---|---|---|---|
| **Ban đầu** (`ENABLE_NOTIFICATION=false`) | `Academic → Hub`, `Hub → LMS`, `Hub → Finance` | **3** | Gọi duy nhất `POST /events` |
| **Mở rộng Notification** (`ENABLE_NOTIFICATION=true`) | `Academic → Hub`, `Hub → LMS`, `Hub → Finance`, `Hub → Notification` | **4** | **Không đổi code hay URL cấu hình** |

> **So sánh nhanh với Point-to-Point**:
> - P2P đi từ **2 → 3 liên kết**, nhưng `Academic` phải sửa trực tiếp logic tích hợp (`p2p.js`) và cấu hình thêm URL `Notification`.
> - Hub-and-Spoke đi từ **3 → 4 liên kết**, nhiều hơn 1 liên kết trung gian ban đầu, nhưng `Academic` hoàn toàn tách biệt (decoupled), không cần sửa code khi thêm `Notification` và Hub tự chuyển đổi trường `eventType: "REGISTRATION_CREATED"` cho `Notification`.

---

## 2. Kết quả chạy kiểm thử tự động (`cd hub && npm test`)

Tất cả 5 kịch bản trong `hub/scripts/run-tests.js` đều **PASS**:

1. **Test 1 (M02, M04) — Chế độ cơ bản (3 liên kết, `ENABLE_NOTIFICATION=false`)**:
   - `GET /health` và `GET /routes` xác nhận `connectionCount = 3`, `notificationEnabled = false`.
   - `integrateHub` gửi `REG-TEST-0001` tới `POST /events` → Hub trả `200`, chuyển tiếp thành công tới `LMS` (`201`) và `Finance` (`201`), giữ nguyên `registrationId`, `Notification` không nhận yêu cầu.
   - `GET /logs?registrationId=REG-TEST-0001` ghi nhận đầy đủ `EVENT_RECEIVED`, `FORWARD_SUCCESS` (LMS, Finance), `EVENT_COMPLETED`.

2. **Test 2 (M05) — Bật Notification (4 liên kết, `ENABLE_NOTIFICATION=true`)**:
   - `GET /routes` xác nhận `connectionCount = 4`, `notificationEnabled = true`.
   - Gọi lại đúng hàm `integrateHub` với `REG-TEST-0002` **không sửa `academic/hub.js`** → Hub trả `200`, chuyển tiếp tới cả 3 đích `LMS` (`201`), `Finance` (`201`), `Notification` (`201`, tự gán `eventType = "REGISTRATION_CREATED"`).

3. **Test 3 (M07) — Sự cố một dịch vụ đích (`Finance` ngừng hoạt động)**:
   - Tắt tiến trình `Finance`, gửi `REG-TEST-0003`.
   - Hub trả HTTP `207` (`error.code = "PARTIAL_FAILURE"`, `success = false`, `partialFailure = true`):
     - `LMS`: `success = true` (`201`)
     - `Notification`: `success = true` (`201`)
     - `Finance`: `success = false` (`ECONNREFUSED`)
   - Hub log ghi nhận `FORWARD_FAILED` cho `Finance` và `EVENT_PARTIAL_FAILURE`.

4. **Test 4 (M06) — Sự cố Hub (Single Point of Failure & Phục hồi)**:
   - Dừng tiến trình `Hub`, gửi `REG-TEST-0004-HUB-DOWN` qua `academic/hub.js`:
     - `integrateHub` không làm sập `Academic`, trả về `hubAvailable = false`, `success = false`, `error.code = "HUB_UNAVAILABLE"`.
     - `LMS` và `Finance` không nhận thêm bản ghi mới trong thời gian Hub ngừng.
   - Khởi động lại `Hub` trên đúng cổng, gửi `REG-TEST-0005-RECOVERED`:
     - `integrateHub` trả về `success = true`, `hubAvailable = true`, `LMS` và `Finance` nhận bản ghi bình thường.

5. **Test 5 — Kiểm tra dữ liệu sai (`400`) và trùng `registrationId` (`409`)**:
   - Thiếu `courseId` → Hub từ chối `400 MISSING_FIELD`, không chuyển tiếp tới các đích.
   - Gửi trùng `REG-TEST-0005-RECOVERED` → các đích trả `409 DUPLICATE`, Hub tổng hợp trả `502 ALL_TARGETS_FAILED` kèm trạng thái `409` của từng đích.

---

## 3. Hướng dẫn bàn giao cho Bảo (`Academic`)

Trong dịch vụ `Academic` (`:3001`), khi người dùng chọn chế độ `hub`:

```js
const { integrateHub } = require('./hub'); // file: academic/hub.js

// Gọi khi POST /registrations chọn mode = 'hub'
const result = await integrateHub({
  registrationId, // vd: "REG-20261205-0001"
  studentId,      // vd: "SV001"
  courseId,       // vd: "IT101"
  courseName,     // vd: "Nhập môn CNTT"
  fee,            // vd: 3500000
});
```

- Biến môi trường cần có ở `academic/.env`:
  ```env
  HUB_URL=http://localhost:3005
  HUB_TIMEOUT_MS=5000
  ```
- Lưu ý hiển thị giao diện theo yêu cầu B06: chỉ báo thành công toàn bộ khi `result.success === true`; nếu `result.hubAvailable === false` báo lỗi kết nối Hub; nếu `result.partialFailure === true` hiển thị rõ từng đích trong `result.targets` (`lms`, `finance`, `notification`).
