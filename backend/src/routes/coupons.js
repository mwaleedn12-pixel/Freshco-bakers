const express = require('express');
const { Coupon, CouponUsage } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.post(
  '/validate',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { code, subtotal } = req.body || {};
    if (!code || subtotal === undefined) throw new ApiError(400, 'code and subtotal are required');
    const coupon = await Coupon.findOne({ code: String(code).trim().toUpperCase(), status: 'active' });
    if (!coupon) throw new ApiError(404, 'Invalid or inactive coupon');
    if (coupon.min_order_amount && Number(subtotal) < coupon.min_order_amount) {
      throw new ApiError(400, `Minimum order amount Rs ${coupon.min_order_amount} required`);
    }
    let discount_amount = coupon.type === 'PERCENTAGE' ? (Number(subtotal) * coupon.value) / 100 : coupon.value;
    discount_amount = Math.min(Number(subtotal), Number(discount_amount.toFixed(2)));
    res.json({
      code: coupon.code,
      discount_amount,
      subtotal_after_discount: Number((Number(subtotal) - discount_amount).toFixed(2)),
    });
  })
);

router.get(
  '/',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const filter = req.query.status ? { status: req.query.status } : {};
    const coupons = await Coupon.find(filter).sort({ id: -1 });
    const enriched = await Promise.all(
      coupons.map(async (c) => {
        const obj = c.toJSON();
        obj.times_used = await CouponUsage.countDocuments({ coupon_id: c.id });
        return obj;
      })
    );
    res.json(enriched);
  })
);

router.post(
  '/',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const { code, type, value, min_order_amount, usage_limit, per_customer_limit, starts_at, expires_at, status = 'active' } = req.body || {};
    if (!code || !type || value === undefined) throw new ApiError(400, 'code, type, and value are required');
    const coupon = await Coupon.create({
      code: String(code).trim().toUpperCase(),
      type,
      value: Number(value),
      min_order_amount,
      usage_limit,
      per_customer_limit,
      starts_at,
      expires_at,
      status,
    });
    res.status(201).json({ ...coupon.toJSON(), times_used: 0 });
  })
);

router.get(
  '/:couponId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const coupon = await Coupon.findOne({ id: Number(req.params.couponId) });
    if (!coupon) throw new ApiError(404, 'Coupon not found');
    const times_used = await CouponUsage.countDocuments({ coupon_id: coupon.id });
    res.json({ ...coupon.toJSON(), times_used });
  })
);

router.put(
  '/:couponId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const coupon = await Coupon.findOne({ id: Number(req.params.couponId) });
    if (!coupon) throw new ApiError(404, 'Coupon not found');
    const fields = ['code', 'type', 'value', 'min_order_amount', 'usage_limit', 'per_customer_limit', 'starts_at', 'expires_at', 'status'];
    for (const f of fields) {
      if (req.body[f] !== undefined) coupon[f] = req.body[f];
    }
    await coupon.save();
    res.json(coupon);
  })
);

router.delete(
  '/:couponId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const coupon = await Coupon.findOneAndDelete({ id: Number(req.params.couponId) });
    if (!coupon) throw new ApiError(404, 'Coupon not found');
    res.status(204).send();
  })
);

module.exports = router;
