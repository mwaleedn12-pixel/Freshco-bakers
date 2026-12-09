const express = require('express');
const env = require('../config/env');
const { getDbStatus } = require('../config/db');
const { asyncHandler } = require('../middleware/errorHandler');
const { Product, Category, Branch, Order, User, Review } = require('../models');
const { seedDemoData } = require('../services/seedService');

const router = express.Router();
const startTime = Date.now();

router.get('/info', (_req, res) => {
  const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);
  const mins = Math.floor(uptimeSeconds / 60);
  const secs = uptimeSeconds % 60;
  res.json({
    app_name: env.APP_NAME,
    version: env.APP_VERSION,
    environment: env.NODE_ENV,
    node_version: process.version,
    uptime_seconds: uptimeSeconds,
    uptime_human: `${mins}m ${secs}s`,
    api_v1_prefix: env.API_V1_PREFIX,
    rate_limiting: `${env.RATE_LIMIT_PER_MINUTE} req/min`,
    n8n_automation: env.N8N_ENABLED,
    database_engine: 'MongoDB (Mongoose)',
    timestamp: new Date().toISOString(),
  });
});

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [products, categories, branches, orders, users, reviews] = await Promise.all([
      Product.countDocuments({ status: { $ne: 'archived' } }),
      Category.countDocuments(),
      Branch.countDocuments(),
      Order.countDocuments(),
      User.countDocuments(),
      Review.countDocuments(),
    ]);
    res.json({
      status: 'ok',
      database: getDbStatus() === 'connected' ? 'connected' : 'disconnected',
      products,
      categories,
      branches,
      orders,
      users,
      reviews,
      timestamp: new Date().toISOString(),
    });
  })
);

router.post(
  '/seed',
  asyncHandler(async (_req, res) => {
    const result = await seedDemoData();
    res.json(result);
  })
);

module.exports = router;
