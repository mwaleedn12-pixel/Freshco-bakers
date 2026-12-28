const express = require('express');
const { Setting } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const DEFAULT_SETTINGS = [
  { key: 'bakery.name', value: 'Freshco Bakers', category: 'general' },
  { key: 'bakery.tagline', value: 'Artisanal Bakery & Cake Studio', category: 'general' },
  { key: 'delivery.fee_flat', value: { amount: 150 }, category: 'delivery' },
  { key: 'delivery.free_above', value: { amount: 3000 }, category: 'delivery' },
  { key: 'payment.cash_on_delivery', value: true, category: 'payment' },
  { key: 'payment.online_card', value: true, category: 'payment' },
];

async function ensureDefaultSettings() {
  for (const s of DEFAULT_SETTINGS) {
    const existing = await Setting.findOne({ key: s.key });
    if (!existing) {
      await Setting.create({ key: s.key, value: s.value, category: s.category });
    }
  }
}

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

router.ensureDefaultSettings = ensureDefaultSettings;
module.exports = router;
