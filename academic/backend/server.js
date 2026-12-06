
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

require("dotenv").config({
    path: path.join(__dirname, "../.env")
});

const { integrateP2P } = require("../../point-to-point/p2p");
const { integrateHub } = require("../hub");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Luu du lieu bang JSON
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "registrations.json");

fs.mkdirSync(DATA_DIR, { recursive: true });

if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, "[]");
}

function readData() {
    return JSON.parse(
        fs.readFileSync(DATA_FILE, "utf8")
    );
}

function saveData(data) {
    fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(data, null, 2),
        "utf8"
    );
}

// Kiem tra trang thai Academic
app.get("/health", (req, res) => {
    res.json({
        service: "Academic",
        status: "UP",
        port: PORT
    });
});

// Lay danh sach dang ky
app.get("/registrations", (req, res) => {
    res.json(readData());
});

// Dang ky hoc phan
app.post("/registrations", async (req, res) => {
    try {
        const {
            studentId,
            courseId,
            courseName,
            fee,
            mode = "p2p",
            enableNotification = false,
            eventType = "COURSE_REGISTERED"
        } = req.body;

        // Kiem tra du lieu
        const validString = value =>
            typeof value === "string" &&
            value.trim().length > 0;

        if (
            !validString(studentId) ||
            !validString(courseId) ||
            !validString(courseName) ||
            !validString(eventType)
        ) {
            return res.status(400).json({
                success: false,
                message: "Thieu thong tin dang ky"
            });
        }

        if (
            typeof fee !== "number" ||
            !Number.isFinite(fee) ||
            fee <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Hoc phi phai la so lon hon 0"
            });
        }

        if (!["p2p", "hub"].includes(mode)) {
            return res.status(400).json({
                success: false,
                message: "Che do tich hop khong hop le"
            });
        }

        if (typeof enableNotification !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "enableNotification phai la boolean"
            });
        }

        // Tao du lieu dang ky
        const registration = {
            registrationId: "REG-" + randomUUID(),
            studentId: studentId.trim(),
            courseId: courseId.trim(),
            courseName: courseName.trim(),
            fee,
            eventType: eventType.trim()
        };

        let result;

        // Lua chon kien truc tich hop
        if (mode === "p2p") {
            result = await integrateP2P(
                registration,
                enableNotification
            );
        } else {
            result = await integrateHub(registration);
        }

        // Luu ket qua dang ky
        const record = {
            ...registration,
            mode,
            status: result.success ? "SUCCESS" : "FAILED",
            createdAt: new Date().toISOString(),
            integrationResult: result
        };

        const registrations = readData();

        registrations.push(record);

        saveData(registrations);

        // Tra ket qua ve Frontend
        res.status(result.success ? 201 : 502).json({
            success: result.success,
            message: result.success
                ? "Dang ky hoc phan thanh cong"
                : "Tich hop that bai hoac chua hoan tat",
            registration: record,
            integration: result
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

app.listen(PORT, () => {
    console.log("==============================");
    console.log("ACADEMIC SERVICE");
    console.log(`Server: http://localhost:${PORT}`);
    console.log("==============================");
});
