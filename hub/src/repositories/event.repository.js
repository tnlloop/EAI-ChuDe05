const path = require('path');
const config = require('../config');
const { readJson, writeJson } = require('../utils/jsonStore');

function getFilePath() {
  return path.join(config.dataDir, 'events.json');
}

function create(record) {
  const items = readJson(getFilePath(), []);
  const seq = items.length + 1;
  const eventRecord = {
    eventId: `EVT-${String(seq).padStart(4, '0')}`,
    ...record,
    createdAt: new Date().toISOString(),
  };
  items.push(eventRecord);
  writeJson(getFilePath(), items);
  return eventRecord;
}

function findAll(filter = {}) {
  const items = readJson(getFilePath(), []);
  return items.filter((item) => {
    if (filter.registrationId && item.registrationId !== filter.registrationId) return false;
    if (filter.studentId && item.studentId !== filter.studentId) return false;
    if (filter.courseId && item.courseId !== filter.courseId) return false;
    return true;
  });
}

function findByIdOrRegistration(id) {
  const items = readJson(getFilePath(), []);
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (items[i].eventId === id || items[i].registrationId === id) {
      return items[i];
    }
  }
  return null;
}

function clear() {
  writeJson(getFilePath(), []);
}

module.exports = { create, findAll, findByIdOrRegistration, clear };
