const express = require('express');
const { Review, User } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/product/:productId',
  asyncHandler(async (req, res) => {
    const productId = Number(req.params.productId);
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));

    const allApproved = await Review.find({ product_id: productId, status: 'approved' }).sort({ id: -1 });
    const distribution = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
    let sum = 0;
    for (const r of allApproved) {
      sum += r.rating;
      distribution[String(r.rating)] = (distribution[String(r.rating)] || 0) + 1;
    }

    const paged = allApproved.slice((page - 1) * limit, page * limit);
    const userIds = paged.map((r) => r.customer_id);
    const users = await User.find({ id: { $in: userIds } });
    const userMap = Object.fromEntries(users.map((u) => [u.id, u.name]));

    res.json({
      product_id: productId,
      average_rating: allApproved.length ? Number((sum / allApproved.length).toFixed(1)) : 0,
      review_count: allApproved.length,
      distribution,
      items: paged.map((r) => ({ ...r.toJSON(), customer_name: userMap[r.customer_id] || 'Customer' })),
      page,
      limit,
    });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { product_id, rating, comment = '' } = req.body || {};
    if (!product_id || !rating) throw new ApiError(400, 'product_id and rating are required');
    const review = await Review.create({
      customer_id: req.user.id,
      product_id: Number(product_id),
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment,
      status: 'approved',
    });
    res.status(201).json(review);
  })
);

router.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const filter = { customer_id: req.user.id };
    const [total, items] = await Promise.all([
      Review.countDocuments(filter),
      Review.find(filter).sort({ id: -1 }).skip((page - 1) * limit).limit(limit),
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
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.product_id) filter.product_id = Number(req.query.product_id);
    const [total, items] = await Promise.all([
      Review.countDocuments(filter),
      Review.find(filter).sort({ id: -1 }).skip((page - 1) * limit).limit(limit),
    ]);
    res.json({ items, total, page, limit });
  })
);

router.patch(
  '/:reviewId/moderate',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const review = await Review.findOne({ id: Number(req.params.reviewId) });
    if (!review) throw new ApiError(404, 'Review not found');
    const { status } = req.body || {};
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      throw new ApiError(400, 'Invalid moderation status');
    }
    review.status = status;
    await review.save();
    res.json(review);
  })
);

module.exports = router;
