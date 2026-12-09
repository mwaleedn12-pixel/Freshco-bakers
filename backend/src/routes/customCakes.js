const express = require('express');
const { CustomCakeRequest } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { type, flavour, size, cream, theme, message, reference_image, requested_date } = req.body || {};
    if (!flavour || !size) throw new ApiError(400, 'flavour and size are required');
    const cake = await CustomCakeRequest.create({
      customer_id: req.user.id,
      type: type || 'Custom Cake',
      flavour,
      size,
      cream: cream || '',
      theme: theme || '',
      message: message || '',
      reference_image: reference_image || null,
      requested_date: requested_date || null,
      status: 'pending',
    });
    res.status(201).json(cake);
  })
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const filter = { customer_id: req.user.id };
    const [total, items] = await Promise.all([
      CustomCakeRequest.countDocuments(filter),
      CustomCakeRequest.find(filter).sort({ id: -1 }).skip((page - 1) * limit).limit(limit),
    ]);
    res.json({ items, total, page, limit });
  })
);

router.get(
  '/admin/list',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const filter = req.query.status ? { status: req.query.status } : {};
    const [total, items] = await Promise.all([
      CustomCakeRequest.countDocuments(filter),
      CustomCakeRequest.find(filter).sort({ id: -1 }).skip((page - 1) * limit).limit(limit),
    ]);
    res.json({ items, total, page, limit });
  })
);

router.patch(
  '/:requestId/quote',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId) });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    const { quote_amount, notes } = req.body || {};
    if (quote_amount === undefined) throw new ApiError(400, 'quote_amount is required');
    cake.quote_amount = Number(quote_amount);
    if (notes !== undefined) cake.notes = notes;
    cake.status = 'quoted';
    await cake.save();
    res.json(cake);
  })
);

router.patch(
  '/:requestId/status',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId) });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    const { status, notes } = req.body || {};
    if (!status) throw new ApiError(400, 'status is required');
    cake.status = status;
    if (notes !== undefined) cake.notes = notes;
    await cake.save();
    res.json(cake);
  })
);

router.get(
  '/:requestId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId) });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    if (cake.customer_id !== req.user.id && !['manager', 'admin', 'owner'].includes(req.user.role)) {
      throw new ApiError(403, 'Access denied');
    }
    res.json(cake);
  })
);

router.patch(
  '/:requestId/accept',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId), customer_id: req.user.id });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    if (cake.status !== 'quoted') throw new ApiError(400, 'Only quoted requests can be accepted');
    cake.status = 'accepted';
    await cake.save();
    res.json(cake);
  })
);

router.patch(
  '/:requestId/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId), customer_id: req.user.id });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    cake.status = 'cancelled';
    await cake.save();
    res.json(cake);
  })
);

module.exports = router;
