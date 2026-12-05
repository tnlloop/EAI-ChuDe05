const config = require('./config');
const createApp = require('./app');

const app = createApp();

const server = app.listen(config.port, () => {
  const targets = config.getEnabledTargets().map((t) => `${t.name}(${t.url})`).join(', ');
  console.log(`Integration Hub listening on http://localhost:${config.port}`);
  console.log(
    `Notification enabled: ${config.isNotificationEnabled()} | Connection count: ${config.getConnectionCount()} | Targets: ${targets}`
  );
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `Cong ${config.port} dang duoc su dung boi tien trinh khac. Hay tat tien trinh cu hoac doi PORT trong hub/.env.`
    );
  } else {
    console.error('[HUB][SERVER_ERROR]', err);
  }
  process.exit(1);
});

function shutdown(signal) {
  console.log(`\nReceived ${signal}, shutting down Integration Hub...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
