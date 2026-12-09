const express = require('express');
const { AuditLog } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
    const logs = await AuditLog.find().sort({ id: -1 }).limit(limit);
    res.json(logs);
  })
);

module.exports = router;
