const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  serviceName: 'notification',
  displayName: 'Notification - Simulated Notifications',
  description: 'Tạo thông báo giả lập, không gửi SMS/email thật (POST /notifications)',
  port: Number(process.env.PORT) || 3004,
  dataDir: path.resolve(__dirname, '../..', process.env.DATA_DIR || 'data'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
