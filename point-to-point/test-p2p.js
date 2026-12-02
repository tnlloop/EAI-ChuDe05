
const { integrateP2P } = require("./p2p");

const enableNotification =
    process.argv.includes("--notification");

const registration = {
    registrationId: "REG-" + Date.now(),
    studentId: "SV001",
    courseId: "INT101",
    courseName: "Tich hop he thong",
    fee: 1500000
};

async function test() {
    console.log("\n===== DU LIEU DANG KY =====");
    console.table(registration);

    const result = await integrateP2P(
        registration,
        enableNotification
    );

    console.log("\n===== KET QUA TICH HOP =====");

    console.table(
        result.results.map(item => ({
            Service: item.service,
            Status: item.skipped
                ? "SKIPPED"
                : item.status ?? "NO_RESPONSE",
            Result: item.skipped
                ? "SKIPPED"
                : item.success ? "SUCCESS" : "FAILED"
        }))
    );

    console.log("Kien truc:", result.mode);

    console.log(
        "So ket noi cau hinh:",
        result.connectionCount
    );

    console.log(
        "Trang thai:",
        result.success ? "THANH CONG" : "THAT BAI"
    );
}

test().catch(console.error);
