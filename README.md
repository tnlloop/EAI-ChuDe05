
# CHỦ ĐỀ 05: SO SÁNH KIẾN TRÚC POINT-TO-POINT VÀ HUB-AND-SPOKE TRONG EAI

## 1. Giới thiệu đề tài

Đề tài xây dựng hệ thống mô phỏng nghiệp vụ đăng ký học phần nhằm so sánh hai kiến trúc tích hợp ứng dụng doanh nghiệp (EAI): Point-to-Point và Hub-and-Spoke.

Hệ thống gồm các ứng dụng Academic, LMS, Finance, Notification và Integration Hub.

## 2. Phân công thành viên

| Thành viên | Nhiệm vụ |
|---|---|
| Ly | Point-to-Point, hoàn thiện Academic, tích hợp và kiểm thử hệ thống |
| Bảo | Xây dựng LMS, Finance, Notification và giao diện |
| Minh | Xây dựng Integration Hub và kiến trúc Hub-and-Spoke |

## 3. Công nghệ sử dụng

- Frontend: React, Vite.
- Backend: Node.js, Express.
- Giao tiếp giữa các ứng dụng: REST API, Axios.
- Lưu trữ dữ liệu: JSON.
- Quản lý mã nguồn: Git, GitHub.
- Khởi động và dừng hệ thống: PowerShell.

## 4. Cấu trúc mã nguồn

```text
EAI-ChuDe05/
├── academic/
├── docs/
├── Finance/
├── hub/
├── LMS/
├── Notification/
├── point-to-point/
├── .gitignore
├── README.md
├── start-all.ps1
└── stop-all.ps1
```

## 5. Hướng dẫn cài đặt và chạy hệ thống

### 5.1. Yêu cầu môi trường

- Windows.
- Node.js và npm.
- Git.
- PowerShell.

### 5.2. Tải mã nguồn

```powershell
git clone https://github.com/tnlloop/EAI-ChuDe05.git
cd EAI-ChuDe05
```

### 5.3. Khởi động toàn bộ hệ thống

```powershell
.\start-all.ps1
```

Script hỗ trợ:

- Cài đặt thư viện nếu chưa có node_modules.
- Tạo file .env từ .env.example nếu cần.
- Khởi động 4 Frontend, 4 Backend và Integration Hub.

Không đóng các cửa sổ PowerShell đang chạy dịch vụ.

### 5.4. Địa chỉ truy cập

| Ứng dụng | Frontend | Backend |
|---|---|---|
| Academic | http://localhost:5001 | http://localhost:3001 |
| LMS | http://localhost:5002 | http://localhost:3002 |
| Finance | http://localhost:5003 | http://localhost:3003 |
| Notification | http://localhost:5004 | http://localhost:3004 |
| Integration Hub | Không có | http://localhost:3005 |

Kiểm tra trạng thái Hub:

http://localhost:3005/health

### 5.5. Dừng toàn bộ hệ thống

```powershell
.\stop-all.ps1
```

Kiểm tra các tiến trình thuộc dự án EAI, nhập Y và nhấn Enter để xác nhận.

## 6. Hướng dẫn sử dụng

Truy cập Academic tại http://localhost:5001.

Nhập mã sinh viên, mã học phần, tên học phần và học phí.

Chọn kiến trúc tích hợp rồi thực hiện đăng ký học phần.

### 6.1. Point-to-Point

Academic gửi dữ liệu trực tiếp đến các ứng dụng đích.

- Không bật Notification: 2 kết nối.
- Bật Notification: 3 kết nối.

Notification được bật hoặc tắt trực tiếp trên giao diện Academic.

### 6.2. Hub-and-Spoke

Academic gửi dữ liệu đến Integration Hub.
Hub chịu trách nhiệm chuyển tiếp dữ liệu đến các ứng dụng đích.

- Không bật Notification: 3 kết nối.
- Bật Notification: 4 kết nối.

Để bật Notification, sửa file hub/.env:

```env
ENABLE_NOTIFICATION=true
```

Để tắt Notification:

```env
ENABLE_NOTIFICATION=false
```

Khởi động lại Integration Hub sau khi thay đổi cấu hình.

## 7. Kết quả kiểm thử

| Mã | Kịch bản | Kết quả |
|---|---|---|
| KT01 | Point-to-Point ban đầu | Đạt |
| KT02 | Hub-and-Spoke ban đầu | Đạt |
| KT03 | Point-to-Point thêm Notification | Đạt |
| KT04 | Hub-and-Spoke thêm Notification | Đạt |
| KT05 | Finance gặp sự cố | Đạt |
| KT06 | Integration Hub ngừng hoạt động | Đạt |
| KT07 | Khôi phục Integration Hub | Đạt |

## 8. So sánh hai kiến trúc

| Tiêu chí | Point-to-Point | Hub-and-Spoke |
|---|---|---|
| Kết nối ban đầu | 2 | 3 |
| Kết nối khi thêm Notification | 3 | 4 |
| Phương thức giao tiếp | Trực tiếp | Qua Hub |
| Mức độ phụ thuộc | Trực tiếp giữa các ứng dụng | Phụ thuộc Hub |
| Khả năng mở rộng | Khó quản lý khi nhiều kết nối | Thuận tiện hơn |
| Quản trị | Phân tán | Tập trung tại Hub |
| Điểm lỗi tập trung | Không phụ thuộc Hub | Integration Hub |

Số lượng kết nối trên được tính theo luồng nghiệp vụ thực tế triển khai trong đề tài, không phải mô hình kết nối toàn phần giữa mọi ứng dụng.

## 9. Kết luận

Đề tài đã triển khai và kiểm thử hai kiến trúc Point-to-Point và Hub-and-Spoke trên cùng một luồng nghiệp vụ đăng ký học phần.

Kết quả cho thấy Point-to-Point có cấu trúc đơn giản, trong khi Hub-and-Spoke hỗ trợ quản trị tập trung và thuận tiện khi mở rộng, nhưng tồn tại rủi ro điểm lỗi duy nhất tại Integration Hub.
