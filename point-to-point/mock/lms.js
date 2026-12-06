
const express = require("express");

const app = express();
app.use(express.json());

const enrollments = [];

// Tiếp nhận dữ liệu đăng ký học phần
app.post("/enrollments", (req, res) => {
    const data = req.body;

    enrollments.push(data);

    console.log("[LMS] Nhan du lieu:", data);

    res.status(201).json({
        message: "Ghi nhan lop hoc thanh cong",
        data: data
    });
});

// Xem danh sách đăng ký
app.get("/enrollments", (req, res) => {
    res.json(enrollments);
});

// Kiểm tra trạng thái hoạt động
app.get("/health", (req, res) => {
    res.json({
        service: "LMS",
        status: "OK"
    });
});

app.listen(3002, () => {
    console.log("LMS running on port 3002");
});
