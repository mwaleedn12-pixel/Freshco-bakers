require('dotenv').config();

const parseOrigins = (raw) => {
  if (!raw) return ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:8000', 'http://127.0.0.1:8000'];
  try {
    if (raw.trim().startsWith('[')) return JSON.parse(raw);
  } catch (_) {}
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
};

module.exports = {
  PORT: Number(process.env.PORT || 8000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_NAME: process.env.APP_NAME || 'Freshco Bakers',
  APP_VERSION: process.env.APP_VERSION || '2.0.0',
  API_V1_PREFIX: process.env.API_V1_PREFIX || '/api/v1',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/freshco_bakers',
  USE_IN_MEMORY_DB: process.env.USE_IN_MEMORY_DB === 'true',
  JWT_SECRET: process.env.JWT_SECRET || 'freshco-bakers-dev-secret-key-2026',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  RATE_LIMIT_PER_MINUTE: Number(process.env.RATE_LIMIT_PER_MINUTE || 120),
  CORS_ORIGINS: parseOrigins(process.env.CORS_ORIGINS),
  N8N_ENABLED: process.env.N8N_ENABLED === 'true',
  N8N_WEBHOOK_URL: process.env.N8N_WEBHOOK_URL || '',
  N8N_WEBHOOK_SECRET: process.env.N8N_WEBHOOK_SECRET || '',
};
