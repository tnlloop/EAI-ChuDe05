const path = require('path');
const config = require('../config');
const JsonStore = require('../utils/jsonStore');

const MAX_LOGS = 1000; // giữ tối đa 1000 dòng log gần nhất để file không phình to
const store = new JsonStore(path.join(config.dataDir, 'logs.json'), []);

module.exports = {
  add(entry) {
    const logs = store.read();
    logs.push(entry);
    store.write(logs.length > MAX_LOGS ? logs.slice(-MAX_LOGS) : logs);
    return entry;
  },

  find({ registrationId } = {}) {
    const logs = store.read();
    return registrationId ? logs.filter((l) => l.registrationId === registrationId) : logs;
  },

  clear() {
    store.write([]);
  },
};
