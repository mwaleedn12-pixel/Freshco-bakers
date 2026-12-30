const { createApp } = require('../backend/src/app');
const { connectDB } = require('../backend/src/config/db');
const settingsRouter = require('../backend/src/routes/settings');

const app = createApp();
let initialization;

module.exports = async function handler(req, res) {
  try {
    const requestUrl = new URL(req.url, 'http://vercel.local');
    const originalPath = requestUrl.searchParams.get('__path');
    if (originalPath) {
      requestUrl.searchParams.delete('__path');
      req.url = `${originalPath}${requestUrl.search}`;
    }

    initialization ||= (async () => {
      await connectDB();
      await settingsRouter.ensureDefaultSettings();
    })();
    await initialization;
    return app(req, res);
  } catch (err) {
    initialization = null;
    console.error('[Vercel] Request initialization failed:', err);
    return res.status(500).json({ detail: 'Application could not connect to its database.' });
  }
};
