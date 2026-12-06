# PHẦN BÁO CÁO: TRIỂN KHAI KIẾN TRÚC HUB-AND-SPOKE VÀ KIỂM THỬ SỰ CỐ

**Thành viên thực hiện:** Minh (`feature/minh-hub`)  
**Đề tài:** Chủ đề 05 — So sánh kiến trúc Point-to-Point và Hub-and-Spoke trong EAI

---

## 1. Thiết kế kiến trúc Hub-and-Spoke

### 1.1. Sơ đồ kiến trúc Hub-and-Spoke
Trong kiến trúc Hub-and-Spoke, các ứng dụng không giao tiếp trực tiếp với nhau mà trao đổi thông qua một thành phần trung gian tập trung là **Integration Hub**. Trong bài toán đăng ký học phần, hệ thống giai đoạn cơ bản gồm 4 thành phần:
- **Academic**: Tiếp nhận yêu cầu đăng ký học phần và gửi sự kiện duy nhất tới Integration Hub thông qua module `academic/hub.js`.
- **Integration Hub**: Dịch vụ trung tâm hoạt động tại cổng `3005`, tiếp nhận sự kiện tại `POST /events`, kiểm tra dữ liệu, chuyển đổi định dạng (nếu cần), định tuyến tới các dịch vụ đích và ghi log tập trung.
- **LMS**: Tiếp nhận thông tin đăng ký và ghi nhận sinh viên tham gia lớp học, hoạt động tại cổng `3002`.
- **Finance**: Tiếp nhận thông tin đăng ký và ghi nhận khoản học phí, hoạt động tại cổng `3003`.

`[Chèn ảnh Hình 1 — xuất từ docs/hub-and-spoke-diagram.drawio (Tab "1. Co ban (3 lien ket)")]`  
**Hình 1.** Kiến trúc Hub-and-Spoke trước khi bổ sung Notification.

Academic chỉ gửi duy nhất một yêu cầu HTTP POST đến `Integration Hub` (`/events`). Sau đó Hub chuyển tiếp dữ liệu đến `LMS` (`/enrollments`) và `Finance` (`/fees`). Khi tiếp nhận và xử lý thành công, các dịch vụ đích trả về mã `HTTP 201 Created` về Hub, và Hub tổng hợp trạng thái trả về cho Academic với mã `HTTP 200 OK`.

Kiến trúc ban đầu gồm **3 liên kết tích hợp cấu hình**: `Academic → Hub` (1), `Hub → LMS` (2) và `Hub → Finance` (3). Các phản hồi HTTP thuộc cùng một lượt gọi đi không được tính là kết nối mới.

### 1.2. Biểu đồ tuần tự đăng ký học phần

`[Chèn ảnh Hình 2 — Biểu đồ tuần tự Hub-and-Spoke]`  
**Hình 2.** Biểu đồ tuần tự đăng ký học phần trong kiến trúc Hub-and-Spoke.

Quá trình trao đổi dữ liệu giữa các thành phần được thực hiện theo các bước sau:
- **Bước 1**: Academic chuẩn bị dữ liệu đăng ký học phần dưới định dạng JSON (gồm `registrationId`, `studentId`, `courseId`, `courseName`, `fee`).
- **Bước 2**: Module `academic/hub.js` gửi yêu cầu `HTTP POST` tới API `/events` của Integration Hub (`localhost:3005`).
- **Bước 3**: Integration Hub kiểm tra tính hợp lệ của dữ liệu đầu vào và ghi log `EVENT_RECEIVED`.
- **Bước 4**: Hub trích xuất/chuyển đổi dữ liệu phù hợp với từng dịch vụ đích và gửi song song bằng `Promise.all()` tới `POST /enrollments` của LMS và `POST /fees` của Finance.
- **Bước 5**: LMS và Finance xử lý độc lập, lưu bản ghi (giữ nguyên `registrationId`) và trả về `HTTP 201 Created` nếu thành công. Hub ghi nhận log `FORWARD_SUCCESS` hoặc `FORWARD_FAILED` cho từng đích.
- **Bước 6**: Integration Hub tổng hợp trạng thái từng đích (`targets`, `results`, `summary`) và phản hồi về Academic (`200` nếu tất cả thành công, `207` nếu lỗi một phần, `502` nếu tất cả đích đều lỗi).

### 1.3. Cấu trúc dữ liệu trao đổi
Dữ liệu sự kiện đăng ký học phần do Academic gửi tới Hub (`POST /events`) có định dạng JSON gồm các trường:

| Trường dữ liệu | Kiểu dữ liệu | Bắt buộc | Ý nghĩa |
|---|---|---|---|
| `registrationId` | String | Có | Mã đăng ký học phần, giữ nguyên xuyên suốt mọi dịch vụ |
| `studentId` | String | Có | Mã sinh viên |
| `courseId` | String | Có | Mã học phần |
| `courseName` | String | Có | Tên học phần |
| `fee` | Number | Có | Số tiền học phí (phải lớn hơn 0) |
| `eventType` | String | Không | Loại sự kiện (mặc định `"REGISTRATION_CREATED"` tại Hub) |

Ví dụ dữ liệu sự kiện gửi vào Integration Hub:
```json
{
  "registrationId": "REG-TEST-0001",
  "studentId": "SV001",
  "courseId": "IT101",
  "courseName": "Nhập môn CNTT",
  "fee": 3500000
}
```

Tại Hub, dữ liệu được chuyển đổi/lọc phù hợp với hợp đồng API của từng dịch vụ đích:
- Gửi tới **LMS**: `{ registrationId, studentId, courseId, courseName }`
- Gửi tới **Finance**: `{ registrationId, studentId, courseId, fee }`
- Gửi tới **Notification** (khi bật): `{ registrationId, studentId, eventType, courseName }`

### 1.4. Thiết kế API tích hợp

| Kết nối | Phương thức | Endpoint | Phản hồi thành công |
|---|---|---|---|
| Academic → Hub | POST | `localhost:3005/events` | HTTP 200 (toàn bộ đích thành công) |
| Hub → LMS | POST | `localhost:3002/enrollments` | HTTP 201 |
| Hub → Finance | POST | `localhost:3003/fees` | HTTP 201 |

Ngoài API chuyển tiếp chính `POST /events`, Integration Hub cung cấp các API quản trị và quan sát tập trung:
- `GET /health`: Kiểm tra trạng thái hoạt động (`UP`), cổng và số liên kết đang bật.
- `GET /routes`: Xem bảng định tuyến các đích đang cấu hình (`Academic → Hub → LMS/Finance/Notification`).
- `GET /events` và `GET /events/:id`: Xem danh sách hoặc chi tiết sự kiện đã xử lý theo `registrationId`.
- `GET /logs?registrationId=`: Truy xuất log tập trung theo mã đăng ký.

### 1.5. Nhận xét
Kiến trúc Hub-and-Spoke giúp giảm sự phụ thuộc trực tiếp giữa các ứng dụng: Academic chỉ cần biết địa chỉ của Hub mà không cần biết cấu trúc API hay URL của các dịch vụ phía sau. Việc định tuyến, chuyển đổi dữ liệu và ghi log được quản lý tập trung tại một nơi. Tuy nhiên, kiến trúc này làm phát sinh thêm một bước trung gian và tạo ra điểm lỗi đơn (**Single Point of Failure – SPOF**): nếu Integration Hub ngừng hoạt động, toàn bộ luồng tích hợp sẽ bị gián đoạn cho đến khi Hub được khôi phục.

---

## 2. Triển khai kiến trúc Hub-and-Spoke

### 2.1. Công nghệ sử dụng
- **Node.js (`v16.20.2`)**: Môi trường thực thi JavaScript phía máy chủ.
- **Express.js (`^4.21.2`)**: Xây dựng REST API cho Integration Hub và các dịch vụ giả lập.
- **Axios (`^1.7.9`)**: Gửi yêu cầu HTTP từ Academic tới Hub và từ Hub tới các dịch vụ đích.
- **CORS (`^2.8.5`), dotenv (`^16.4.5`)**: Cấu hình biến môi trường và cho phép gọi API liên nguồn.
- **JSON (`hub/data/*.json`)**: Lưu trữ danh sách sự kiện và log tập trung theo `registrationId`.
- **Git và GitHub**: Quản lý mã nguồn trên nhánh `feature/minh-hub`.
- **Visual Studio Code & Draw.io**: Môi trường phát triển, kiểm thử và thiết kế sơ đồ kiến trúc.

### 2.2. Cấu trúc mã nguồn
Mã nguồn Hub-and-Spoke được tổ chức trên nhánh `feature/minh-hub` gồm các thư mục `hub/`, `academic/` và `docs/`:

| Tệp / Thư mục | Chức năng |
|---|---|
| `academic/hub.js` | Module tích hợp phía Academic, chỉ gọi `POST /events` tới Hub |
| `hub/src/server.js` | Khởi động Integration Hub tại cổng `3005`, xử lý lỗi cổng và tắt tiến trình an toàn |
| `hub/src/app.js` | Khởi tạo ứng dụng Express, cấu hình CORS, JSON parser, router và middleware lỗi |
| `hub/src/config/index.js` | Đọc `.env`, quản lý danh sách tuyến đích, cờ `ENABLE_NOTIFICATION` và đếm số liên kết |
| `hub/src/validators/event.validator.js` | Kiểm tra trường bắt buộc và học phí hợp lệ (`fee > 0`), gán mặc định `eventType` |
| `hub/src/services/hub.service.js` | Chuyển tiếp song song tới các đích, phân loại lỗi Axios, tổng hợp kết quả và lưu sự kiện |
| `hub/src/services/log.service.js` | Ghi log tập trung theo `registrationId` ra console và tệp `hub/data/logs.json` |
| `hub/src/controllers/` & `hub/src/routes/` | Tiếp nhận HTTP request cho `/events`, `/routes`, `/health`, `/logs` |
| `hub/scripts/mock-targets.js` | Tạo mock server LMS, Finance, Notification khớp validator của dịch vụ thật |
| `hub/scripts/start-mock-targets.js` | Chạy sẵn 3 dịch vụ mock ở cổng `3002`, `3003`, `3004` phục vụ demo/quay video |
| `hub/scripts/run-tests.js` | Bộ kiểm thử tự động toàn bộ kịch bản cơ bản, mở rộng và kiểm thử sự cố |
| `docs/hub-and-spoke-architecture.md` | Tài liệu thiết kế và hợp đồng API Hub-and-Spoke |
| `docs/hub-and-spoke-diagram.drawio` | Sơ đồ kiến trúc Draw.io (trước và sau mở rộng Notification) |
| `docs/hub-test-report.md` | Báo cáo kết quả kiểm thử và hướng dẫn bàn giao |

`[Chèn ảnh cấu trúc thư mục mã nguồn hub/ và academic/hub.js trong VS Code]`  
**Hình 3.** Cấu trúc mã nguồn Hub-and-Spoke.

### 2.3. Xây dựng Integration Hub và module `academic/hub.js`
Phía Academic chỉ tích hợp với Hub thông qua hàm `integrateHub(registration, options)` trong `academic/hub.js`:
- Đọc cấu hình `HUB_URL` (mặc định `http://localhost:3005`) và `HUB_TIMEOUT_MS` (mặc định `5000` ms).
- Gửi yêu cầu `POST ${HUB_URL}/events`, không chứa bất kỳ URL hay logic gọi trực tiếp nào tới LMS, Finance hoặc Notification.
- Bắt lỗi kết nối an toàn: nếu Hub bị tắt hoặc quá thời gian chờ, module không ném ngoại lệ làm sập Academic mà trả về `hubAvailable: false` cùng mã lỗi `HUB_UNAVAILABLE` hoặc `HUB_TIMEOUT`.

Tại Integration Hub (`hub/src/services/hub.service.js`), hàm `processEvent(payload)` thực hiện:
- Kiểm tra dữ liệu bằng `validateEventPayload(payload)`.
- Lấy danh sách tuyến đích đang bật từ `config.getEnabledTargets()`.
- Gọi song song các đích thông qua `forwardToTarget(target, eventData)` bằng `Promise.all()`, áp dụng `target.transformPayload(eventData)` để chuyển đổi đúng cấu trúc dữ liệu từng dịch vụ yêu cầu.

### 2.4. Triển khai chuyển tiếp LMS, Finance và lưu trữ tập trung
Integration Hub hoạt động tại cổng `3005` với các endpoint chính:

| Thành phần | Phương thức | Endpoint | Chức năng |
|---|---|---|---|
| Hub | `POST` | `/events` | Nhận sự kiện từ Academic và chuyển tiếp tới các đích |
| Hub | `GET` | `/events` | Xem danh sách sự kiện đã tiếp nhận (lọc theo `registrationId`) |
| Hub | `GET` | `/routes` | Xem cấu hình định tuyến hiện tại và số liên kết |
| Hub | `GET` | `/health` | Kiểm tra trạng thái sống của Hub |
| Hub | `GET` | `/logs?registrationId=` | Xem log tập trung theo mã đăng ký |

Dữ liệu sự kiện và log tại Hub được lưu trữ bền vững dưới dạng tệp JSON tại `hub/data/events.json` và `hub/data/logs.json` thông qua `jsonStore.js` (ghi nguyên tử qua tệp tạm), bảo toàn `registrationId` từ Academic xuống LMS (`POST /enrollments`) và Finance (`POST /fees`).

### 2.5. Xử lý lỗi và ghi log tập trung
Mỗi lời gọi từ Hub đến từng dịch vụ đích đều được bọc trong `try...catch` riêng và giới hạn thời gian chờ `TARGET_TIMEOUT_MS = 3000` ms. Nhờ đó, khi một dịch vụ đích gặp sự cố, dịch vụ còn lại vẫn nhận và xử lý dữ liệu bình thường.

Hàm `classifyAxiosError(err)` phân loại rõ từng tình huống lỗi:
- **Dịch vụ đích không chạy / từ chối kết nối**: ghi nhận `TARGET_UNAVAILABLE` (mã lỗi gốc `ECONNREFUSED`).
- **Quá thời gian chờ**: ghi nhận `TARGET_TIMEOUT` (`ECONNABORTED` / `ETIMEDOUT`).
- **Lỗi HTTP từ dịch vụ đích** (`400`, `409 DUPLICATE`, `500`...): trích xuất đúng mã lỗi và thông báo từ phản hồi dịch vụ đích.

Các trạng thái tổng hợp và action log tại Hub gồm:

| Trạng thái / Mã HTTP | Action Log tại Hub | Ý nghĩa |
|---|---|---|
| `HTTP 200` | `EVENT_COMPLETED` | Toàn bộ đích đang bật xử lý thành công (`201`) |
| `HTTP 207` (`PARTIAL_FAILURE`) | `EVENT_PARTIAL_FAILURE` | Có ít nhất 1 đích thành công và 1 đích thất bại |
| `HTTP 502` (`ALL_TARGETS_FAILED`) | `EVENT_FAILED` | Tất cả đích đang bật đều thất bại |
| `HTTP 400` (`MISSING_FIELD` / `INVALID_FEE`) | `EVENT_REJECTED` | Dữ liệu đầu vào Hub không hợp lệ |
| `HUB_UNAVAILABLE` (tại `academic/hub.js`) | *(Hub đang tắt)* | Academic không kết nối được tới Integration Hub |

### 2.6. Kết quả triển khai
Integration Hub đã nhận sự kiện từ `academic/hub.js`, giữ nguyên `registrationId` và chuyển tiếp thành công tới cả LMS và Finance với mã `HTTP 201` ở mỗi đích, Hub phản hồi `HTTP 200` về Academic và ghi nhận đầy đủ log tập trung.

`[Chèn ảnh minh chứng TEST 1 (M02/M04)]`  
**Hình 4.** Kết quả triển khai Hub-and-Spoke cơ bản (3 liên kết) thành công.

---

## 3. Mở rộng kiến trúc Hub-and-Spoke với Notification

### 3.1. Mục đích mở rộng
Sau khi luồng `Academic → Hub → LMS/Finance` chạy ổn định, hệ thống được mở rộng thêm dịch vụ **Notification** (cổng `3004`) để tạo thông báo xác nhận đăng ký học phần. Việc mở rộng nhằm kiểm chứng ưu thế tách biệt (decoupling) của Hub-and-Spoke so với Point-to-Point khi cần bổ sung đích nhận sự kiện mới và thích ứng sự khác biệt về cấu trúc dữ liệu (`Notification` yêu cầu thêm trường `eventType`).

### 3.2. Sơ đồ kiến trúc sau khi mở rộng

`[Chèn ảnh Hình 5 — xuất từ docs/hub-and-spoke-diagram.drawio (Tab "2. Mo rong Notification (4 lien ket)")]`  
**Hình 5.** Kiến trúc Hub-and-Spoke sau khi bổ sung Notification.

Sau khi mở rộng, hệ thống gồm 5 thành phần (`Academic`, `Integration Hub`, `LMS`, `Finance`, `Notification`). Tuyến chuyển tiếp mới `Hub → Notification (POST /notifications)` được kích hoạt tại trung tâm Hub; tổng số liên kết tăng từ **3** lên **4** (`Academic → Hub` + 3 liên kết từ Hub tới 3 dịch vụ đích).

### 3.3. Biểu đồ tuần tự sau khi mở rộng

`[Chèn ảnh Hình 6 — Biểu đồ tuần tự Hub-and-Spoke sau khi mở rộng Notification]`  
**Hình 6.** Biểu đồ tuần tự đăng ký học phần sau khi bổ sung Notification.

Quá trình xử lý diễn ra theo các bước:
- **Bước 1**: Academic chuẩn bị dữ liệu đăng ký chuẩn và gọi `POST /events` tới Hub (không thay đổi cách gọi).
- **Bước 2**: Hub kiểm tra dữ liệu và nhận diện tuyến `notification` đang được bật (`ENABLE_NOTIFICATION=true`).
- **Bước 3**: Hub tự động ánh xạ thêm trường `eventType: "REGISTRATION_CREATED"` cho payload gửi sang Notification.
- **Bước 4**: Hub gửi đồng thời bằng `Promise.all()` tới cả 3 đích: `LMS (/enrollments)`, `Finance (/fees)` và `Notification (/notifications)`.
- **Bước 5**: Các dịch vụ đích xử lý độc lập và trả kết quả về Hub.
- **Bước 6**: Hub ghi log từng đích và trả trạng thái chi tiết về Academic.

### 3.4. Các thành phần mã nguồn thay đổi

| Thành phần / Tệp | Trạng thái khi mở rộng Notification | Nội dung chi tiết |
|---|---|---|
| `hub/.env` (`ENABLE_NOTIFICATION`) | **Thay đổi cấu hình** | Chuyển giá trị từ `false` sang `true` |
| `hub/src/config/index.js` | **Đã hỗ trợ định tuyến** | Khai báo tuyến `notification` (`POST /notifications`) kèm `transformPayload` bổ sung `eventType` |
| `academic/hub.js` | **Giữ nguyên 100%** | Không sửa một dòng code nào vì hợp đồng `POST /events` không đổi |
| `LMS` và `Finance` | **Giữ nguyên 100%** | Không cần chỉnh sửa hay biết tới sự tồn tại của Notification |

Đây là điểm khác biệt lớn nhất so với Point-to-Point: trong Point-to-Point, `p2p.js` tại Academic phải sửa code để thêm URL và lời gọi tới Notification; còn trong Hub-and-Spoke, **logic gửi sự kiện tại Academic giữ nguyên hoàn toàn**.

### 3.5. Thống kê số lượng kết nối

| Tiêu chí | Trước mở rộng | Sau mở rộng |
|---|---|---|
| Số lượng dịch vụ / thành phần | 4 (Academic, Hub, LMS, Finance) | 5 (thêm Notification) |
| Tổng số liên kết tích hợp cấu hình | **3** | **4** |
| Liên kết từ Academic | 1 (`Academic → Hub`) | 1 (`Academic → Hub`) |
| Liên kết từ Hub tới đích | 2 (`LMS`, `Finance`) | 3 (`LMS`, `Finance`, `Notification`) |
| Số dòng code cần sửa ở Academic | — | **0** |

### 3.6. Kết quả kiểm thử mở rộng

| Kịch bản | Hub | LMS | Finance | Notification | Kết quả tổng thể |
|---|---|---|---|---|---|
| Trước mở rộng (`ENABLE_NOTIFICATION=false`) | UP | `201` (SUCCESS) | `201` (SUCCESS) | Không bật | Thành công (`HTTP 200`, 3 liên kết) |
| Sau mở rộng (`ENABLE_NOTIFICATION=true`) | UP | `201` (SUCCESS) | `201` (SUCCESS) | `201` (SUCCESS) | Thành công (`HTTP 200`, 4 liên kết) |
| Ngừng dịch vụ `Finance` | UP | `201` (SUCCESS) | `ECONNREFUSED` (FAILED) | `201` (SUCCESS) | Lỗi một phần (`HTTP 207 PARTIAL_FAILURE`) |
| Ngừng `Integration Hub` | DOWN | Không nhận đơn mới | Không nhận đơn mới | Không nhận đơn mới | Lỗi kết nối Hub (`HUB_UNAVAILABLE`) |
| Khởi động lại `Integration Hub` | UP | `201` (SUCCESS) | `201` (SUCCESS) | `201` (SUCCESS) | Phục hồi thành công (`HTTP 200`) |

### 3.7. Nhận xét
Kiến trúc Hub-and-Spoke thể hiện rõ ưu thế về khả năng mở rộng và giảm phụ thuộc (loose coupling): khi bổ sung Notification, chỉ cấu hình định tuyến tại Hub thay đổi, phía Academic vẫn giữ nguyên logic cũ và Hub tự đảm nhiệm việc bổ sung trường `eventType` mà Notification yêu cầu.

---

## 4. Kịch bản kiểm thử, sự cố Hub và kết quả

### 4.1. Mục đích kiểm thử
Kiểm thử nhằm xác minh:
1. Khả năng tiếp nhận, chuyển đổi dữ liệu, giữ nguyên `registrationId` và ghi log tập trung của Integration Hub ở cả cấu hình 3 liên kết và 4 liên kết.
2. Khả năng cô lập lỗi khi một dịch vụ đích ngừng hoạt động (`207 PARTIAL_FAILURE`).
3. Phản ứng của hệ thống khi Integration Hub gặp sự cố ngừng hoạt động (`HUB_UNAVAILABLE`) và khả năng phục hồi khi khởi động lại Hub (nhiệm vụ M06).
4. Tính tương thích thực tế giữa `hub/` + `academic/hub.js` với 3 dịch vụ thật `LMS`, `Finance`, `Notification` của thành viên Bảo.

### 4.2. Môi trường kiểm thử
- **Hệ điều hành**: Windows.
- **Công cụ**: Visual Studio Code, PowerShell, Node.js `v16.20.2`, Express.js, Axios.
- **Hai mức độ kiểm thử đã thực hiện**:
  1. **Kiểm thử tự động độc lập**: lệnh `npm test` trong thư mục `hub/` (`hub/scripts/run-tests.js` kết hợp `mock-targets.js`).
  2. **Kiểm thử tích hợp với backend thật của Bảo**: chạy trực tiếp 3 ứng dụng backend (`LMS`, `Finance`, `Notification`) từ nhánh `origin/feature/Bao-app` kết hợp với `hub/` và `academic/hub.js`.

### 4.3. Các kịch bản kiểm thử

| Mã | Kịch bản kiểm thử | Kết quả mong đợi | Kết quả thực tế | Đánh giá |
|---|---|---|---|---|
| **KT01** | Tích hợp Hub-and-Spoke cơ bản (3 liên kết) | Hub nhận `/events`, chuyển tiếp LMS và Finance trả `201`, ghi log đầy đủ | Hub trả `200`, LMS `201`, Finance `201`, `connectionCount = 3` | **Đạt** |
| **KT02** | Mở rộng bật Notification (4 liên kết, không sửa `academic/hub.js`) | Hub tự bật tuyến `/notifications`, gán `eventType`, cả 3 đích trả `201` | Hub trả `200`, `connectionCount = 4`, Notification nhận `201` với `eventType="REGISTRATION_CREATED"` | **Đạt** |
| **KT03** | Lỗi một dịch vụ đích (tắt `Finance`) | Hub không sập, LMS & Notification vẫn nhận `201`, Finance báo lỗi | Hub trả `207 PARTIAL_FAILURE`, `lms=true`, `notification=true`, `finance=false (ECONNREFUSED)` | **Đạt** |
| **KT04** | Sự cố dừng `Integration Hub` | `academic/hub.js` không sập, trả `HUB_UNAVAILABLE`; các đích không nhận đơn mới | `hubAvailable=false`, `error.code="HUB_UNAVAILABLE"`, LMS/Finance có `0` bản ghi mới | **Đạt** |
| **KT05** | Khởi động lại `Integration Hub` sau sự cố | Gửi đơn đăng ký mới thành công, hệ thống phục hồi bình thường | Hub trả `200`, `hubAvailable=true`, LMS/Finance/Notification nhận `201` | **Đạt** |
| **KT06** | Kiểm tra dữ liệu sai và trùng `registrationId` | Thiếu trường bắt buộc trả `400`; trùng mã trả `409` từ các đích | Thiếu `courseId` trả `400 MISSING_FIELD`; trùng mã trả `502` kèm `409 DUPLICATE` ở 3 đích | **Đạt** |

### 4.4. Thực hiện kiểm thử

- **Kịch bản KT01 — Cơ bản 3 liên kết (`M02`, `M04`)**:  
  Với `ENABLE_NOTIFICATION=false`, gọi `integrateHub` cho mã `REG-TEST-0001` (và `REG-BAO-0001` trên app thật của Bảo). Hub ghi nhận log `EVENT_RECEIVED`, chuyển tiếp song song tới LMS (`201`) và Finance (`201`), sau đó ghi `EVENT_COMPLETED [200]`. Notification chưa được gọi (`0` bản ghi).  
  *Minh chứng*: Ảnh TEST 1 (`REG-TEST-0001`).

- **Kịch bản KT02 — Bật Notification lên 4 liên kết (`M05`)**:  
  Đổi `ENABLE_NOTIFICATION=true` tại Hub, không chỉnh sửa tệp `academic/hub.js`. Gửi mã `REG-TEST-0002` (và `REG-BAO-0002` trên app thật của Bảo). Hub chuyển tiếp thành công tới cả 3 đích (`201`), dịch vụ Notification thật tạo thông báo `"Bạn đã đăng ký học phần Lập trình căn bản thành công."`.  
  *Minh chứng*: Ảnh TEST 2 (`REG-TEST-0002`).

- **Kịch bản KT03 — Kiểm thử lỗi một đích (`M07`)**:  
  Ngừng tiến trình `Finance` trong khi giữ nguyên `Hub`, `LMS` và `Notification`, gửi mã `REG-TEST-0003` (và `REG-BAO-0003` trên app thật). Hub ghi log `FORWARD_FAILED -> finance (ECONNREFUSED)`, `LMS` và `Notification` vẫn trả `201`, Hub tổng hợp trả HTTP `207 PARTIAL_FAILURE`.  
  *Minh chứng*: Ảnh TEST 3 (`REG-TEST-0003`).

- **Kịch bản KT04 & KT05 — Kiểm thử sự cố dừng Hub và khởi động lại (`M06`)**:  
  1. Dừng tiến trình Integration Hub, gửi mã `REG-TEST-0004-HUB-DOWN` (và `REG-BAO-0004`) qua `academic/hub.js`. Module trả về `hubAvailable: false`, `success: false`, `error.code: "HUB_UNAVAILABLE"`; kiểm tra LMS và Finance đều xác nhận không nhận sự kiện mới.  
  2. Khởi động lại Hub trên đúng cổng cũ, gửi mã `REG-TEST-0005-RECOVERED`. Toàn bộ `LMS`, `Finance`, `Notification` đều nhận `201` và Hub hoàn tất với mã `200`.  
  *Minh chứng*: Ảnh TEST 4 (`REG-TEST-0005-RECOVERED`).

- **Kịch bản KT06 — Kiểm tra dữ liệu không hợp lệ (`400`) và trùng lặp (`409`)**:  
  Gửi sự kiện `REG-BAD-1` thiếu `courseId`, Hub từ chối ngay ở bước kiểm tra đầu vào với `400 MISSING_FIELD` (`EVENT_REJECTED`) và không chuyển tiếp xuống đích. Khi gửi lại `REG-TEST-0005-RECOVERED`, cả 3 đích trả về `409 DUPLICATE` và Hub tổng hợp trả `502 ALL_TARGETS_FAILED`.  
  *Minh chứng*: Ảnh TEST 5 (`REG-BAD-1`, `REG-TEST-0005-RECOVERED`).

### 4.5. Tổng hợp kết quả kiểm thử

| Hạng mục kiểm thử | Tổng số kịch bản | Số kịch bản đạt | Không đạt | Tỷ lệ đạt |
|---|---|---|---|---|
| Bộ test tự động (`cd hub && npm test`) | 5 | 5 | 0 | 100% |
| Kiểm thử tích hợp với 3 backend thật của Bảo (`LMS`, `Finance`, `Notification`) | 4 | 4 | 0 | 100% |

Tất cả các kịch bản đều đạt yêu cầu đề ra, xác nhận Integration Hub hoạt động chính xác, tương thích hoàn toàn với các dịch vụ của Bảo và cung cấp đầy đủ số liệu để đối chiếu với mô hình Point-to-Point của Ly.

### 4.6. Nhận xét và hạn chế
- Kết quả kiểm thử cho thấy kiến trúc Hub-and-Spoke giải quyết tốt bài toán mở rộng dịch vụ mới (không phải sửa logic ở Academic) và quan sát tập trung qua `GET /logs?registrationId=...`.
- Tuy nhiên, Hub đóng vai trò nút trung tâm nên nếu tiến trình Hub gặp sự cố thì toàn bộ luồng đăng ký mới tới các đích đều bị gián đoạn (Single Point of Failure).
- Phiên bản hiện tại giao tiếp đồng bộ qua HTTP/REST nên chưa có hàng đợi thông điệp (Message Queue) để lưu đệm sự kiện khi Hub hoặc dịch vụ đích tạm thời tắt, và chưa triển khai cơ chế tự động thử lại (retry) hoặc hoàn tác giao dịch phân tán (Saga) khi xảy ra trạng thái lỗi một phần (`207 PARTIAL_FAILURE`).
