const express = require('express');
const {
  Product,
  Order,
  Payment,
  Branch,
  Inventory,
  InventoryTransaction,
  Return,
  Setting,
  getNextId,
} = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/branches',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (_req, res) => {
    const branches = await Branch.find({ status: 'active' }).sort({ id: 1 });
    res.json(branches);
  })
);

router.get(
  '/barcode/:code',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const code = String(req.params.code).trim();
    const product = await Product.findOne({
      status: 'active',
      $or: [
        { barcode: code },
        { sku: { $regex: `^${code}$`, $options: 'i' } },
      ],
    });
    if (!product) throw new ApiError(404, `No active product found for code ${code}`);
    res.json(product);
  })
);

router.post(
  '/sales',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const {
      branch_id = null,
      customer_id = null,
      items = [],
      payment_method = 'CASH',
      amount_paid = 0,
      notes = null,
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      throw new ApiError(400, 'POS sale must include at least one item');
    }

    const defaultBranchId = branch_id ? Number(branch_id) : (await Branch.findOne({ code: 'MAIN' }))?.id || 1;
    const prodIds = items.map((i) => Number(i.product_id));
    const products = await Product.find({ id: { $in: prodIds } });
    const prodMap = Object.fromEntries(products.map((p) => [p.id, p]));

    let subtotal = 0;
    let discount_total = 0;
    const orderItems = [];

    for (const item of items) {
      const p = prodMap[Number(item.product_id)];
      if (!p) throw new ApiError(404, `Product ${item.product_id} not found`);
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = p.sale_price ?? p.price;
      const itemDisc = Number(item.discount || 0);
      const lineTotal = Number(Math.max(0, unitPrice * qty - itemDisc).toFixed(2));
      subtotal += unitPrice * qty;
      discount_total += itemDisc;
      orderItems.push({
        id: await getNextId('order_items'),
        product_id: p.id,
        product_name: p.name,
        unit_price: unitPrice,
        quantity: qty,
        discount: itemDisc,
        total: lineTotal,
      });

      // Deduct inventory immediately for POS sale
      const inv = await Inventory.findOne({ product_id: p.id, branch_id: defaultBranchId });
      if (inv) {
        inv.quantity = Math.max(0, inv.quantity - qty);
        await inv.save();
      }
      await InventoryTransaction.create({
        product_id: p.id,
        branch_id: defaultBranchId,
        type: 'SALE',
        quantity: -qty,
        reference_type: 'pos_sale',
        created_by: req.user.id,
      });
    }

    const taxSetting = await Setting.findOne({ key: 'tax.rate_percent' });
    const taxRate = Number(taxSetting?.value?.amount ?? taxSetting?.value ?? 5);
    const taxable = Math.max(0, subtotal - discount_total);
    const tax_total = Number(((taxable * taxRate) / 100).toFixed(2));
    const total = Number((taxable + tax_total).toFixed(2));

    const seq = await getNextId('pos_order_seq');
    const order_number = `POS-2026-${9100 + seq}`;

    const order = await Order.create({
      order_number,
      customer_id: customer_id ? Number(customer_id) : null,
      customer_name: 'Walk-in Customer',
      branch_id: defaultBranchId,
      order_source: 'POS',
      order_type: 'PICKUP',
      status: 'DELIVERED',
      payment_status: 'PAID',
      payment_method,
      subtotal: Number(subtotal.toFixed(2)),
      discount_total: Number(discount_total.toFixed(2)),
      tax_total,
      delivery_fee: 0,
      total,
      notes,
      items: orderItems,
      status_history: [{ status: 'DELIVERED', changed_by: req.user.id, note: 'POS Counter Sale' }],
    });

    await Payment.create({
      order_id: order.id,
      method: ['CASH', 'CARD', 'ONLINE', 'WALLET'].includes(payment_method) ? payment_method : 'CASH',
      transaction_reference: `POS-${order.order_number}`,
      amount: Number(amount_paid || total),
      status: 'PAID',
      paid_at: new Date().toISOString(),
    });

    res.status(201).json(order);
  })
);

router.post(
  '/returns',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const { order_id, items = [] } = req.body || {};
    const order = await Order.findOne({ id: Number(order_id) });
    if (!order) throw new ApiError(404, 'Order not found');

    let refund_amount = 0;
    let firstReturn = null;
    for (const rItem of items) {
      const oi = order.items.find((i) => i.id === Number(rItem.order_item_id));
      const qty = Math.max(1, Number(rItem.quantity || 1));
      const unitRefund = oi ? oi.unit_price : 0;
      const amt = Number((unitRefund * qty).toFixed(2));
      refund_amount += amt;

      const ret = await Return.create({
        order_id: order.id,
        order_item_id: rItem.order_item_id || null,
        quantity: qty,
        reason: rItem.reason || 'POS Return',
        status: 'completed',
        refund_amount: amt,
        created_by: req.user.id,
      });
      if (!firstReturn) firstReturn = ret;
    }

    order.status = 'RETURNED';
    order.payment_status = 'REFUNDED';
    await order.save();

    res.json({
      id: firstReturn ? firstReturn.id : order.id,
      order_id: order.id,
      refund_amount: Number(refund_amount.toFixed(2)),
      status: 'completed',
    });
  })
);

router.post(
  '/closing',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const { branch_id = 1, cash_in_drawer = 0, card_total = 0, notes = '' } = req.body || {};
    const total_reconciled = Number((Number(cash_in_drawer) + Number(card_total)).toFixed(2));
    res.json({
      cashier_id: req.user.id,
      cashier_name: req.user.name,
      branch_id: Number(branch_id),
      cash_in_drawer: Number(cash_in_drawer),
      card_total: Number(card_total),
      total_reconciled,
      notes,
      timestamp: new Date().toISOString(),
    });
  })
);

module.exports = router;
