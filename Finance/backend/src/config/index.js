const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

module.exports = {
  serviceName: 'finance',
  displayName: 'Finance - Student Fees',
  description: 'Ghi nhận khoản học phí phải đóng (POST /fees)',
  port: Number(process.env.PORT) || 3003,
  dataDir: path.resolve(__dirname, '../..', process.env.DATA_DIR || 'data'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
};
