const express = require('express');
const { Order, Payment, Setting } = require('../models');
const { requireAuth } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.post(
  '/process',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { order_id, method = 'CASH', amount, transaction_reference = null } = req.body || {};
    const order = await Order.findOne({ id: Number(order_id) });
    if (!order) throw new ApiError(404, 'Order not found');

    const payment = await Payment.create({
      order_id: order.id,
      method,
      transaction_reference,
      amount: Number(amount ?? order.total),
      status: 'PAID',
      paid_at: new Date().toISOString(),
    });

    order.payment_status = 'PAID';
    order.payment_method = method;
    await order.save();
    res.status(201).json(payment);
  })
);

router.get(
  '/receipt/:orderId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ id: Number(req.params.orderId) });
    if (!order) throw new ApiError(404, 'Order not found');
    const nameSetting = await Setting.findOne({ key: 'bakery.name' });
    res.json({
      bakery_name: nameSetting?.value || 'Freshco Bakers',
      order_number: order.order_number,
      order_source: order.order_source,
      order_type: order.order_type,
      created_at: order.created_at,
      items: order.items,
      subtotal: order.subtotal,
      discount_total: order.discount_total,
      tax_total: order.tax_total,
      delivery_fee: order.delivery_fee,
      total: order.total,
      payment_status: order.payment_status,
      payment_method: order.payment_method,
    });
  })
);

module.exports = router;
