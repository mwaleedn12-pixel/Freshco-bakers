const express = require('express');
const { Order, User, Inventory, Product } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/dashboard',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (_req, res) => {
    const [orders, total_customers, invList] = await Promise.all([
      Order.find({ status: { $ne: 'CANCELLED' } }),
      User.countDocuments({ role: 'customer' }),
      Inventory.find(),
    ]);

    const revenue = orders.reduce((acc, o) => acc + Number(o.total || 0), 0);
    const pending_orders = orders.filter((o) =>
      ['PENDING', 'CONFIRMED', 'PREPARING'].includes(o.status)
    ).length;
    const low_stock_count = invList.filter((i) => i.quantity <= i.minimum_quantity).length;

    const productSales = {};
    for (const o of orders) {
      for (const item of o.items || []) {
        const name = String(item.product_name || '');
        if (!item.product_id || name.toLowerCase().startsWith('custom cake')) continue;
        const key = name || 'Item';
        productSales[key] = (productSales[key] || 0) + Number(item.quantity || 0);
      }
    }

    const top_products = Object.entries(productSales)
      .map(([name, sold_quantity]) => ({ name, sold_quantity }))
      .sort((a, b) => b.sold_quantity - a.sold_quantity)
      .slice(0, 5);

    res.json({
      revenue: Number(revenue.toFixed(2)),
      total_orders: orders.length,
      pending_orders,
      total_customers,
      low_stock_count,
      top_products,
    });
  })
);

router.get(
  '/summary',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (_req, res) => {
    const orders = await Order.find({ status: { $ne: 'CANCELLED' } });
    const revenue = orders.reduce((acc, o) => acc + Number(o.total || 0), 0);
    const aov = orders.length ? revenue / orders.length : 0;
    res.json({
      total_orders: orders.length,
      total_revenue: Number(revenue.toFixed(2)),
      average_order_value: Number(aov.toFixed(2)),
    });
  })
);

router.get(
  '/channels',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (_req, res) => {
    const orders = await Order.find({ status: { $ne: 'CANCELLED' } });
    const channels = {};
    for (const o of orders) {
      const src = o.order_source || 'WEBSITE';
      if (!channels[src]) channels[src] = { orders: 0, revenue: 0 };
      channels[src].orders += 1;
      channels[src].revenue = Number((channels[src].revenue + Number(o.total || 0)).toFixed(2));
    }
    res.json(channels);
  })
);

router.get(
  '/profit',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (_req, res) => {
    const [orders, products] = await Promise.all([
      Order.find({ status: { $ne: 'CANCELLED' } }),
      Product.find(),
    ]);
    const costMap = Object.fromEntries(products.map((p) => [p.id, Number(p.cost_price || 0)]));
    let total_revenue = 0;
    let total_cost = 0;
    for (const o of orders) {
      total_revenue += Number(o.total || 0);
      for (const item of o.items || []) {
        const unitCost = costMap[item.product_id] || Number(item.unit_price || 0) * 0.5;
        total_cost += unitCost * Number(item.quantity || 1);
      }
    }
    const gross_profit = total_revenue - total_cost;
    const margin_percentage = total_revenue > 0 ? (gross_profit / total_revenue) * 100 : 0;
    res.json({
      total_revenue: Number(total_revenue.toFixed(2)),
      total_cost: Number(total_cost.toFixed(2)),
      gross_profit: Number(gross_profit.toFixed(2)),
      margin_percentage: Number(margin_percentage.toFixed(2)),
    });
  })
);

module.exports = router;
