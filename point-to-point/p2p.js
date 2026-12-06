
const axios = require("axios");

const LMS_URL =
    process.env.LMS_URL || "http://localhost:3002";

const FINANCE_URL =
    process.env.FINANCE_URL || "http://localhost:3003";

const NOTIFICATION_URL =
    process.env.NOTIFICATION_URL || "http://localhost:3004";

// Gui du lieu truc tiep den ung dung
async function sendData(service, url, data) {
    try {
        const response = await axios.post(url, data, {
            timeout: 3000
        });

        console.log(
            `[SUCCESS] ${service}: ${response.status}`
        );

        return {
            service: service,
            success: true,
            status: response.status,
            data: response.data
        };

    } catch (error) {
        console.error(
            `[ERROR] ${service}: ${error.message}`
        );

        return {
            service: service,
            success: false,
            status: error.response?.status || null,
            message: error.message
        };
    }
}

// Tich hop Point-to-Point
async function integrateP2P(
    registration,
    enableNotification = false
) {
    console.log("\n=== POINT-TO-POINT ===");
    console.log(
        "Registration ID:",
        registration.registrationId
    );

    const results = await Promise.all([
        sendData(
            "LMS",
            `${LMS_URL}/enrollments`,
            registration
        ),

        sendData(
            "Finance",
            `${FINANCE_URL}/fees`,
            registration
        )
    ]);

    // Chi gui thong bao khi LMS va Finance thanh cong
    if (enableNotification) {
        if (results.every(item => item.success)) {
            const notificationResult = await sendData(
                "Notification",
                `${NOTIFICATION_URL}/notifications`,
                registration
            );

            results.push(notificationResult);
        } else {
            console.log(
                "[SKIPPED] Notification: Dang ky chua hoan tat"
            );

            results.push({
                service: "Notification",
                success: false,
                skipped: true,
                status: null
            });
        }
    }

    return {
        registrationId: registration.registrationId,
        mode: "Point-to-Point",
        connectionCount: enableNotification ? 3 : 2,
        success: results.every(item => item.success),
        results: results
    };
}

module.exports = { integrateP2P };
