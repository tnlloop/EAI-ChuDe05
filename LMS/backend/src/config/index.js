const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  serviceName: 'lms',
  displayName: 'LMS - Learning Management System',
  description: 'Ghi nhận sinh viên tham gia lớp học phần (POST /enrollments)',
  port: Number(process.env.PORT) || 3002,
  dataDir: path.resolve(__dirname, '../..', process.env.DATA_DIR || 'data'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
