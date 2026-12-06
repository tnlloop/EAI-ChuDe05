const app = require('./app');
const config = require('./config');

const server = app.listen(config.port, () => {
  console.log(`\n=== ${config.displayName} (${config.serviceName}) ===`);
  console.log(`API      : http://localhost:${config.port}`);
  console.log(`Swagger  : http://localhost:${config.port}/api-docs`);
  console.log(`Health   : http://localhost:${config.port}/health\n`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Cổng ${config.port} đang được dùng. Đổi PORT trong file .env hoặc tắt tiến trình đang chiếm cổng.`);
  } else {
    console.error(err);
  }
  process.exit(1);
});

// Dịch vụ phải chạy độc lập: lỗi bất ngờ chỉ được ghi log, không làm sập tiến trình
process.on('unhandledRejection', (reason) => console.error('[unhandledRejection]', reason));
process.on('uncaughtException', (err) => console.error('[uncaughtException]', err));

function shutdown() {
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
