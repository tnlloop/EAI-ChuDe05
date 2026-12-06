const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const axios = require('axios');

const { createMockTarget, listenAsync, closeAsync } = require('./mock-targets');

// Cho phep academic/hub.js resolve axios tu hub/node_modules khi chay test doc lap
const hubNodeModules = path.resolve(__dirname, '../node_modules');
process.env.NODE_PATH = process.env.NODE_PATH
  ? `${hubNodeModules}${path.delimiter}${process.env.NODE_PATH}`
  : hubNodeModules;
require('module').Module._initPaths();

const { integrateHub } = require('../../academic/hub');

async function runTests() {
  const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eai-hub-test-'));
  process.env.DATA_DIR = tempDataDir;
  process.env.TARGET_TIMEOUT_MS = '1500';

  const lmsMock = createMockTarget('lms');
  const finMock = createMockTarget('finance');
  const notifMock = createMockTarget('notification');

  let lmsHandle = await listenAsync(lmsMock.app);
  let finHandle = await listenAsync(finMock.app);
  let notifHandle = await listenAsync(notifMock.app);

  process.env.LMS_URL = lmsHandle.url;
  process.env.FINANCE_URL = finHandle.url;
  process.env.NOTIFICATION_URL = notifHandle.url;
  process.env.ENABLE_NOTIFICATION = 'false';

  const createHubApp = require('../src/app');
  let hubHandle = await listenAsync(createHubApp());

  try {
    console.log('=== TEST 1 (M02/M04): Hub-and-Spoke co ban (3 lien ket, chua bat Notification) ===');
    const healthRes = await axios.get(`${hubHandle.url}/health`);
    assert.strictEqual(healthRes.data.status, 'UP');
    assert.strictEqual(healthRes.data.connectionCount, 3);
    assert.strictEqual(healthRes.data.notificationEnabled, false);

    const routesRes = await axios.get(`${hubHandle.url}/routes`);
    assert.strictEqual(routesRes.data.data.connectionCount, 3);

    const reg1 = {
      registrationId: 'REG-TEST-0001',
      studentId: 'SV001',
      courseId: 'IT101',
      courseName: 'Nhập môn CNTT',
      fee: 3500000,
    };

    const res1 = await integrateHub(reg1, { hubUrl: hubHandle.url });
    assert.strictEqual(res1.success, true);
    assert.strictEqual(res1.hubAvailable, true);
    assert.strictEqual(res1.httpStatus, 200);
    assert.strictEqual(res1.connectionCount, 3);
    assert.strictEqual(res1.targets.lms.httpStatus, 201);
    assert.strictEqual(res1.targets.finance.httpStatus, 201);
    assert.strictEqual(res1.targets.notification, undefined);
    assert.strictEqual(lmsMock.records.length, 1);
    assert.strictEqual(finMock.records.length, 1);
    assert.strictEqual(notifMock.records.length, 0);
    assert.strictEqual(lmsMock.records[0].registrationId, reg1.registrationId);
    assert.strictEqual(finMock.records[0].registrationId, reg1.registrationId);

    const logsRes1 = await axios.get(`${hubHandle.url}/logs`, {
      params: { registrationId: reg1.registrationId },
    });
    assert.ok(logsRes1.data.count >= 4, 'Hub phai ghi du log nhan, chuyen tiep va hoan tat');
    console.log('-> PASS Test 1: 3 lien ket, LMS=201, Finance=201, Notification=chua bat\n');

    console.log('=== TEST 2 (M05): Bat Notification tai Hub (4 lien ket, KHONG sua academic/hub.js) ===');
    process.env.ENABLE_NOTIFICATION = 'true';
    const routesAfter = await axios.get(`${hubHandle.url}/routes`);
    assert.strictEqual(routesAfter.data.data.connectionCount, 4);
    assert.strictEqual(routesAfter.data.data.notificationEnabled, true);

    const reg2 = {
      registrationId: 'REG-TEST-0002',
      studentId: 'SV002',
      courseId: 'IT102',
      courseName: 'Lập trình căn bản',
      fee: 4200000,
    };
    const res2 = await integrateHub(reg2, { hubUrl: hubHandle.url });
    assert.strictEqual(res2.success, true);
    assert.strictEqual(res2.connectionCount, 4);
    assert.strictEqual(res2.targets.lms.httpStatus, 201);
    assert.strictEqual(res2.targets.finance.httpStatus, 201);
    assert.strictEqual(res2.targets.notification.httpStatus, 201);
    assert.strictEqual(notifMock.records.length, 1);
    assert.strictEqual(notifMock.records[0].eventType, 'REGISTRATION_CREATED');
    console.log('-> PASS Test 2: 4 lien ket, Notification nhan dung eventType=REGISTRATION_CREATED\n');

    console.log('=== TEST 3 (M07): Kiem thu loi 1 dich (Finance ngung hoat dong) ===');
    await closeAsync(finHandle.server);
    finHandle = null;

    const reg3 = {
      registrationId: 'REG-TEST-0003',
      studentId: 'SV003',
      courseId: 'IT201',
      courseName: 'Cấu trúc dữ liệu',
      fee: 4000000,
    };
    const res3 = await integrateHub(reg3, { hubUrl: hubHandle.url });
    assert.strictEqual(res3.success, false);
    assert.strictEqual(res3.partialFailure, true);
    assert.strictEqual(res3.httpStatus, 207);
    assert.strictEqual(res3.targets.lms.success, true);
    assert.strictEqual(res3.targets.finance.success, false);
    assert.strictEqual(res3.targets.notification.success, true);
    assert.strictEqual(res3.error.code, 'PARTIAL_FAILURE');
    console.log('-> PASS Test 3: Hub tra 207 PARTIAL_FAILURE, LMS & Notification thanh cong, Finance bao loi\n');

    // Khoi dong lai Finance cho test tiep theo
    finHandle = await listenAsync(finMock.app, new URL(process.env.FINANCE_URL).port);

    console.log('=== TEST 4 (M06): Kiem thu su co Hub (Dung Hub -> mat ket noi -> Khoi dong lai Hub) ===');
    const hubPort = hubHandle.port;
    await closeAsync(hubHandle.server);
    hubHandle = null;

    const lmsBefore = lmsMock.records.length;
    const finBefore = finMock.records.length;

    const reg4Down = {
      registrationId: 'REG-TEST-0004-HUB-DOWN',
      studentId: 'SV004',
      courseId: 'IT202',
      courseName: 'Cơ sở dữ liệu',
      fee: 4500000,
    };
    const res4Down = await integrateHub(reg4Down, { hubUrl: `http://localhost:${hubPort}` });
    assert.strictEqual(res4Down.success, false);
    assert.strictEqual(res4Down.hubAvailable, false);
    assert.strictEqual(res4Down.error.code, 'HUB_UNAVAILABLE');
    assert.strictEqual(lmsMock.records.length, lmsBefore, 'LMS khong duoc nhan su kien khi Hub tat');
    assert.strictEqual(finMock.records.length, finBefore, 'Finance khong duoc nhan su kien khi Hub tat');

    // Khoi dong lai Hub tren dung cong cu
    hubHandle = await listenAsync(createHubApp(), hubPort);
    const reg5Recovered = {
      registrationId: 'REG-TEST-0005-RECOVERED',
      studentId: 'SV004',
      courseId: 'IT202',
      courseName: 'Cơ sở dữ liệu',
      fee: 4500000,
    };
    const res5 = await integrateHub(reg5Recovered, { hubUrl: hubHandle.url });
    assert.strictEqual(res5.success, true);
    assert.strictEqual(res5.hubAvailable, true);
    assert.strictEqual(lmsMock.records.length, lmsBefore + 1);
    assert.strictEqual(finMock.records.length, finBefore + 1);
    console.log('-> PASS Test 4: Khi Hub tat tra HUB_UNAVAILABLE, dich khong nhan du lieu; khoi dong lai chay binh thuong\n');

    console.log('=== TEST 5: Kiem tra du lieu khong hop le (400) va trung registrationId (409) ===');
    const resInvalid = await integrateHub(
      { registrationId: 'REG-BAD-1', studentId: 'SV001', courseName: 'Missing courseId', fee: 1000 },
      { hubUrl: hubHandle.url }
    );
    assert.strictEqual(resInvalid.success, false);
    assert.strictEqual(resInvalid.httpStatus, 400);
    assert.strictEqual(resInvalid.error.code, 'MISSING_FIELD');

    const resDup = await integrateHub(reg5Recovered, { hubUrl: hubHandle.url });
    assert.strictEqual(resDup.success, false);
    assert.strictEqual(resDup.httpStatus, 502);
    assert.strictEqual(resDup.targets.lms.httpStatus, 409);
    assert.strictEqual(resDup.targets.finance.httpStatus, 409);
    assert.strictEqual(resDup.targets.notification.httpStatus, 409);
    console.log('-> PASS Test 5: Du lieu sai tra 400 MISSING_FIELD; trung registrationId phan anh dung 409 tu tung dich\n');

    console.log('ALL HUB-AND-SPOKE TESTS PASSED!');
  } finally {
    await closeAsync(hubHandle && hubHandle.server);
    await closeAsync(lmsHandle && lmsHandle.server);
    await closeAsync(finHandle && finHandle.server);
    await closeAsync(notifHandle && notifHandle.server);
    fs.rmSync(tempDataDir, { recursive: true, force: true });
  }
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
