const express = require('express');
const { Setting } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const { ensureDefaultSettings } = require('../services/seedService');

const router = express.Router();

async function getSettingsDict() {
  await ensureDefaultSettings();
  const rows = await Setting.find();
  const dict = {};
  for (const r of rows) {
    dict[r.key] = { value: r.value, category: r.category };
  }
  return dict;
}

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    res.json(await getSettingsDict());
  })
);

router.put(
  '/',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const list = req.body?.settings || [];
    for (const item of list) {
      if (!item.key) continue;
      const existing = await Setting.findOne({ key: item.key });
      if (existing) {
        existing.value = item.value;
        existing.category = item.category || existing.category || 'general';
        await existing.save();
      } else {
        await Setting.create({ key: item.key, value: item.value, category: item.category || 'general' });
      }
    }
    res.json(await getSettingsDict());
  })
);

module.exports = router;
