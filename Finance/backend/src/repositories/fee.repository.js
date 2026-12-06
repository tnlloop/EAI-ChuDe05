const path = require('path');
const config = require('../config');
const JsonStore = require('../utils/jsonStore');

// Mỗi lần tạo khoản phí, dữ liệu được ghi ngay vào data/fees.json
const store = new JsonStore(path.join(config.dataDir, 'fees.json'), []);

const FILTERABLE = ['registrationId', 'studentId', 'courseId', 'status'];

function nextId(items) {
  const max = items.reduce((m, it) => {
    const n = parseInt(String(it.feeId).split('-')[1], 10);
    return Number.isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return `FEE-${String(max + 1).padStart(4, '0')}`;
}

module.exports = {
  findAll(filter = {}) {
    let items = store.read();
    FILTERABLE.forEach((key) => {
      if (filter[key]) items = items.filter((it) => it[key] === filter[key]);
    });
    return items;
  },

  /** Tìm theo feeId hoặc registrationId */
  findByIdOrRegistration(id) {
    return store.read().find((it) => it.feeId === id || it.registrationId === id) || null;
  },

  findByRegistrationId(registrationId) {
    return store.read().find((it) => it.registrationId === registrationId) || null;
  },

  create(fields) {
    const items = store.read();
    const record = {
      feeId: nextId(items),
      ...fields, // registrationId, studentId, courseId, amount
      currency: 'VND',
      status: 'PENDING',
      receivedAt: new Date().toISOString(),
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
