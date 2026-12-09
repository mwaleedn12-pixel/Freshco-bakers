const { connectDB, disconnectDB } = require('../config/db');
const { seedDemoData } = require('../services/seedService');

async function main() {
  await connectDB();
  const result = await seedDemoData();
  console.log('[Seed]', result.message, result.details);
  await disconnectDB();
}

main().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
