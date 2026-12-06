const { createMockTarget, listenAsync, closeAsync } = require('./mock-targets');

const DEFAULT_PORTS = {
  lms: Number(process.env.LMS_PORT) || 3002,
  finance: Number(process.env.FINANCE_PORT) || 3003,
  notification: Number(process.env.NOTIFICATION_PORT) || 3004,
};

function parseExcludedServices() {
  const arg = process.argv.find((a) => a.startsWith('--exclude='));
  if (!arg) return new Set();
  return new Set(
    arg
      .slice('--exclude='.length)
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

async function main() {
  const excluded = parseExcludedServices();
  const handles = [];

  for (const [serviceName, port] of Object.entries(DEFAULT_PORTS)) {
    if (excluded.has(serviceName)) {
      console.log(`[MOCK] Bo qua ${serviceName.toUpperCase()} (port ${port}) theo --exclude`);
      continue;
    }
    const { app } = createMockTarget(serviceName);
    const handle = await listenAsync(app, port);
    handles.push({ serviceName, ...handle });
    console.log(`[MOCK] ${serviceName.toUpperCase()} dang chay tai ${handle.url}`);
  }

  console.log('\nNhan Ctrl+C de dung cac dich vu mock.');
  console.log('Meo demo loi 1 dich (M07): npm run mock:targets -- --exclude=finance\n');

  async function shutdown() {
    console.log('\nDang dung cac dich vu mock...');
    await Promise.all(handles.map((h) => closeAsync(h.server)));
    process.exit(0);
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Khong the khoi dong mock targets:', err);
  process.exit(1);
});
