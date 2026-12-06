const path = require('path');
const config = require('../config');
const JsonStore = require('../utils/jsonStore');

// Mỗi lần tạo thông báo, dữ liệu được ghi ngay vào data/notifications.json
const store = new JsonStore(path.join(config.dataDir, 'notifications.json'), []);

const FILTERABLE = ['registrationId', 'studentId', 'eventType', 'channel'];

function nextId(items) {
  const max = items.reduce((m, it) => {
    const n = parseInt(String(it.notificationId).split('-')[1], 10);
    return Number.isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return `NTF-${String(max + 1).padStart(4, '0')}`;
}

module.exports = {
  findAll(filter = {}) {
    let items = store.read();
    FILTERABLE.forEach((key) => {
      if (filter[key]) items = items.filter((it) => it[key] === filter[key]);
    });
    return items;
  },

  /** Tìm theo notificationId hoặc registrationId */
  findByIdOrRegistration(id) {
    return store.read().find((it) => it.notificationId === id || it.registrationId === id) || null;
  },

  findByRegistrationId(registrationId) {
    return store.read().find((it) => it.registrationId === registrationId) || null;
  },

  create(fields) {
    const items = store.read();
    const record = {
      notificationId: nextId(items),
      ...fields, // registrationId, studentId, eventType, courseName, message
      channel: 'SIMULATED', // không gửi SMS/email thật
      createdAt: new Date().toISOString(),
    };
    items.push(record);
    store.write(items);
    return record;
  },

  clear() {
    const count = store.read().length;
    store.write([]);
    return count;
  },
};
