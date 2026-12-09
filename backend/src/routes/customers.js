const express = require('express');
const { User, Order, Address } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const filter = { role: 'customer' };
    if (req.query.search) {
      const q = String(req.query.search).trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ];
    }
    const customers = await User.find(filter).sort({ id: -1 });
    const orders = await Order.find({ customer_id: { $in: customers.map((c) => c.id) }, status: { $ne: 'CANCELLED' } });
    const statsMap = {};
    for (const o of orders) {
      if (!statsMap[o.customer_id]) statsMap[o.customer_id] = { total_orders: 0, total_spend: 0 };
      statsMap[o.customer_id].total_orders += 1;
      statsMap[o.customer_id].total_spend += Number(o.total || 0);
    }

    res.json(
      customers.map((c) => {
        const s = statsMap[c.id] || { total_orders: 0, total_spend: 0 };
        return {
          ...c.toJSON(),
          total_orders: s.total_orders,
          total_spend: Number(s.total_spend.toFixed(2)),
        };
      })
    );
  })
);

router.get(
  '/:customerId',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const customer = await User.findOne({ id: Number(req.params.customerId) });
    if (!customer) throw new ApiError(404, 'Customer not found');
    const [orders, addresses] = await Promise.all([
      Order.find({ customer_id: customer.id, status: { $ne: 'CANCELLED' } }),
      Address.find({ user_id: customer.id }),
    ]);
    const total_spend = orders.reduce((acc, o) => acc + Number(o.total || 0), 0);
    res.json({
      ...customer.toJSON(),
      total_orders: orders.length,
      total_spend: Number(total_spend.toFixed(2)),
      addresses,
    });
  })
);

module.exports = router;
