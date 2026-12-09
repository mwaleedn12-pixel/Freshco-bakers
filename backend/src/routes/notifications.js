const express = require('express');
const { Notification } = require('../models');
const { requireAuth } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const filter = { user_id: req.user.id };
    if (req.query.unread_only === 'true') filter.is_read = false;

    const [total, unread_count, items] = await Promise.all([
      Notification.countDocuments(filter),
      Notification.countDocuments({ user_id: req.user.id, is_read: false }),
      Notification.find(filter).sort({ id: -1 }).skip((page - 1) * limit).limit(limit),
    ]);

    res.json({ items, total, unread_count, page, limit });
  })
);

router.get(
  '/unread-count',
  requireAuth,
  asyncHandler(async (req, res) => {
    const unread_count = await Notification.countDocuments({ user_id: req.user.id, is_read: false });
    res.json({ unread_count });
  })
);

router.post(
  '/read-all',
  requireAuth,
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ user_id: req.user.id, is_read: false }, { is_read: true });
    res.json({ unread_count: 0 });
  })
);

router.patch(
  '/:notificationId/read',
  requireAuth,
  asyncHandler(async (req, res) => {
    const notif = await Notification.findOne({ id: Number(req.params.notificationId), user_id: req.user.id });
    if (!notif) throw new ApiError(404, 'Notification not found');
    notif.is_read = true;
    await notif.save();
    res.json(notif);
  })
);

module.exports = router;
