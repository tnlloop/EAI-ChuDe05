# EAI-ChuDe05

**Chủ đề 05: So sánh kiến trúc Point-to-Point và Hub-and-Spoke trong EAI**

Mô phỏng một luồng nghiệp vụ duy nhất — **đăng ký học phần** — chạy ở hai chế độ tích hợp (`p2p` và `hub`) với cùng dữ liệu đầu vào để so sánh công bằng.

## Các ứng dụng

| Ứng dụng | Thư mục | Backend | Frontend | API chính | Phụ trách |
|---|---|---|---|---|---|
| Academic | `academic/` | 3001 | — | `POST /registrations` | Bảo (làm sau) |
| **LMS** | [`LMS/`](LMS/README.md) | **3002** | **5002** | `POST /enrollments` | Bảo ✅ |
| **Finance** | [`Finance/`](Finance/README.md) | **3003** | **5003** | `POST /fees` | Bảo ✅ |
| **Notification** | [`Notification/`](Notification/README.md) | **3004** | **5004** | `POST /notifications` | Bảo ✅ |
| Integration Hub | `hub/` | 3005 | — | `POST /events` | Minh |

Mỗi ứng dụng (LMS, Finance, Notification) gồm `backend/` (Node.js + Express, lưu file JSON, Swagger tại `/api-docs`) và `frontend/` (React + Vite). Xem README trong từng thư mục để biết chi tiết API, cấu trúc code và cách kiểm thử.

## Chạy nhanh

Yêu cầu: Node.js ≥ 18.

**Cách 1 — một lệnh (Windows PowerShell), mở 6 cửa sổ:**
```powershell
.\start-all.ps1      # tự npm install lần đầu, rồi chạy 3 backend + 3 frontend
.\stop-all.ps1       # tắt các tiến trình đang giữ cổng 3002-3004 và 5002-5004
```

**Cách 2 — thủ công, từng ứng dụng** (ví dụ LMS):
```bash
cd LMS/backend  && npm install && npm start     # http://localhost:3002  (Swagger: /api-docs)
cd LMS/frontend && npm install && npm start     # http://localhost:5002
```

Sau khi chạy:

| | LMS | Finance | Notification |
|---|---|---|---|
| Giao diện | http://localhost:5002 | http://localhost:5003 | http://localhost:5004 |
| Swagger | http://localhost:3002/api-docs | http://localhost:3003/api-docs | http://localhost:3004/api-docs |
| Health | http://localhost:3002/health | http://localhost:3003/health | http://localhost:3004/health |

## Quy ước chung (hợp đồng API cho cả nhóm)

- Dữ liệu chung: `registrationId`, `studentId`, `courseId`, `courseName`, `fee`. `registrationId` giữ nguyên xuyên suốt mọi dịch vụ.
- Khuôn phản hồi: thành công `{ success: true, service, registrationId, message, data }`; lỗi `{ success: false, service, registrationId, error: { code, message } }`.
- Mã HTTP: `201` tạo mới, `200` đọc, `400` thiếu/sai dữ liệu, `404` không tìm thấy, `409` trùng `registrationId`.
- Mỗi dịch vụ có `GET /health`, API xem bản ghi (`GET /enrollments`, `/fees`, `/notifications`) và `GET /logs?registrationId=`.
- Mỗi dịch vụ chạy độc lập, không gọi dịch vụ khác; cổng đọc từ `.env`.

## Phân nhánh

`feature/bao-LMS`, `feature/bao-Finance`, `feature/bao-Notification` (Bảo) · `feature/ly-p2p` (Ly) · `feature/minh-hub` (Minh)

## Ghi chú

- File JSON dữ liệu/log (`*/backend/data/*.json`) sinh ra khi chạy và **không commit** (đã có trong `.gitignore`); dùng nút **Reset demo** trên giao diện hoặc `DELETE /<tài nguyên>` + `DELETE /logs` để xoá.
- Notification chạy ở cổng 3004 (giả định trong tài liệu `Phan_tich_API_EAI`); LMS ở cổng 3002.
