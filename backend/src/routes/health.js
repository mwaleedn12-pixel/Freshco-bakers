const express = require('express');
const mongoose = require('mongoose');
const { getDbStatus } = require('../config/db');

const router = express.Router();

router.get('/', (_req, res) => {
  res.json({ status: 'ok' });
});

router.get('/db', async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ status: 'error', database: getDbStatus() });
    }
    await mongoose.connection.db.admin().ping();
    return res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    return res.status(503).json({ status: 'error', database: err.message });
  }
});

module.exports = router;
