
const express = require("express");

const app = express();
app.use(express.json());

const fees = [];

// Tiếp nhận thông tin học phí
app.post("/fees", (req, res) => {
    const data = req.body;

    fees.push(data);

    console.log("[Finance] Nhan du lieu:", data);

    res.status(201).json({
        message: "Ghi nhan hoc phi thanh cong",
        data: data
    });
});

// Xem danh sách học phí
app.get("/fees", (req, res) => {
    res.json(fees);
});

// Kiểm tra trạng thái hoạt động
app.get("/health", (req, res) => {
    res.json({
        service: "Finance",
        status: "OK"
    });
});

app.listen(3003, () => {
    console.log("Finance running on port 3003");
});
