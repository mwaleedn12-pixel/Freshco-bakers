const env = require('../config/env');

async function emitWebhook(event, payload) {
  if (!env.N8N_ENABLED || !env.N8N_WEBHOOK_URL) return;
  try {
    await fetch(env.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Freshco-Secret': env.N8N_WEBHOOK_SECRET || '',
      },
      body: JSON.stringify({ event, ...payload, timestamp: new Date().toISOString() }),
    });
  } catch (err) {
    console.warn('[Webhook] Failed to notify n8n:', err.message);
  }
}

module.exports = { emitWebhook };
