const path = require('path');
const config = require('../config');
const { readJson, writeJson } = require('../utils/jsonStore');

const MAX_LOGS = 1000;

function getFilePath() {
  return path.join(config.dataDir, 'logs.json');
}

function append(entry) {
  const logs = readJson(getFilePath(), []);
  logs.push(entry);
  if (logs.length > MAX_LOGS) {
    logs.splice(0, logs.length - MAX_LOGS);
  }
  writeJson(getFilePath(), logs);
  return entry;
}

function query({ registrationId } = {}) {
  const logs = readJson(getFilePath(), []);
  if (!registrationId) return logs;
  return logs.filter((entry) => entry.registrationId === registrationId);
}

function clear() {
  writeJson(getFilePath(), []);
}

module.exports = { append, query, clear };
