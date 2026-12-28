const env = require('./src/config/env');
const { connectDB } = require('./src/config/db');
const { createApp } = require('./src/app');
const settingsRouter = require('./src/routes/settings');

async function start() {
  try {
    await connectDB();
    await settingsRouter.ensureDefaultSettings();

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
