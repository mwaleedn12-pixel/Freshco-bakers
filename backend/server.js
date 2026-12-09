const env = require('./src/config/env');
const { connectDB } = require('./src/config/db');
const { createApp } = require('./src/app');
const { seedDemoData, ensureDefaultSettings } = require('./src/services/seedService');

async function start() {
  try {
    await connectDB();
    await ensureDefaultSettings();
    // Auto-seed on first run if no users exist yet
    const { User } = require('./src/models');
    if ((await User.countDocuments()) === 0) {
      console.log('[Seed] Empty database detected — seeding initial demo data...');
      await seedDemoData();
    } else {
      await User.updateOne({ email: 'cashier@freshco.com', name: 'Ali Cashier' }, { $set: { name: 'Cashier' } });
    }

    const app = createApp();
    app.listen(env.PORT, () => {
      console.log(`[Server] ${env.APP_NAME} running at http://localhost:${env.PORT}`);
      console.log(`[Server] Developer Hub: http://localhost:${env.PORT}/dashboard`);
      console.log(`[Server] API v1 Base:   http://localhost:${env.PORT}${env.API_V1_PREFIX}`);
    });
  } catch (err) {
    console.error('[Fatal] Failed to start server:', err);
    process.exit(1);
  }
}

start();
