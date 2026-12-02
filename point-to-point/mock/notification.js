
const express = require("express");

const app = express();
app.use(express.json());

const notifications = [];

// Tiep nhan thong tin dang ky hoc phan
app.post("/notifications", (req, res) => {
    const data = req.body;

    const notification = {
        ...data,
        message: "Dang ky hoc phan thanh cong",
        createdAt: new Date().toISOString()
    };

    notifications.push(notification);

    console.log("[Notification] Nhan du lieu:");
    console.log(notification);

    res.status(201).json({
        message: "Gui thong bao thanh cong",
        data: notification
    });
});

// Xem danh sach thong bao
app.get("/notifications", (req, res) => {
    res.json(notifications);
});

// Kiem tra trang thai
app.get("/health", (req, res) => {
    res.json({
        service: "Notification",
        status: "OK"
    });
});

app.listen(3004, () => {
    console.log("Notification running on port 3004");
});
