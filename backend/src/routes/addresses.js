const express = require('express');
const { Address } = require('../models');
const { requireAuth } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const addresses = await Address.find({ user_id: req.user.id }).sort({ is_default: -1, id: -1 });
    res.json(addresses);
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { line1, label, line2, city, state, postal_code, country, latitude, longitude, is_default = false } = req.body || {};
    if (!line1) throw new ApiError(400, 'Address line1 is required');
    if (is_default) {
      await Address.updateMany({ user_id: req.user.id }, { is_default: false });
    }
    const addr = await Address.create({
      user_id: req.user.id,
      label: label || null,
      line1: String(line1).trim(),
      line2: line2 || null,
      city: city || null,
      state: state || null,
      postal_code: postal_code || null,
      country: country || 'Pakistan',
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      is_default: Boolean(is_default),
    });
    res.status(201).json(addr);
  })
);

router.delete(
  '/:addressId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const addr = await Address.findOneAndDelete({ id: Number(req.params.addressId), user_id: req.user.id });
    if (!addr) throw new ApiError(404, 'Address not found');
    res.status(204).send();
  })
);

module.exports = router;
