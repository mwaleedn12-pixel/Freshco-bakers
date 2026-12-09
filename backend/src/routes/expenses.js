const express = require('express');
const { Expense, Order, Product } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const filter = req.query.branch_id ? { branch_id: Number(req.query.branch_id) } : {};
    const expenses = await Expense.find(filter).sort({ id: -1 });
    res.json(expenses);
  })
);

router.post(
  '/',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const { branch_id = null, category, description = '', amount, expense_date } = req.body || {};
    if (!category || amount === undefined || !expense_date) {
      throw new ApiError(400, 'category, amount, and expense_date are required');
    }
    const expense = await Expense.create({
      branch_id: branch_id ? Number(branch_id) : null,
      category,
      description,
      amount: Number(amount),
      expense_date,
      created_by: req.user.id,
    });
    res.status(201).json(expense);
  })
);

router.get(
  '/net-profit',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const branchId = req.query.branch_id ? Number(req.query.branch_id) : null;
    const orderFilter = { status: { $ne: 'CANCELLED' } };
    const expenseFilter = {};
    if (branchId) {
      orderFilter.branch_id = branchId;
      expenseFilter.branch_id = branchId;
    }

    const [orders, expenses, products] = await Promise.all([
      Order.find(orderFilter),
      Expense.find(expenseFilter),
      Product.find(),
    ]);

    const costMap = Object.fromEntries(products.map((p) => [p.id, Number(p.cost_price || 0)]));
    let revenue = 0;
    let cost_of_goods = 0;
    for (const o of orders) {
      revenue += Number(o.total || 0);
      for (const item of o.items || []) {
        const unitCost = costMap[item.product_id] || Number(item.unit_price || 0) * 0.5;
        cost_of_goods += unitCost * Number(item.quantity || 1);
      }
    }
    const operating_expenses = expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);
    const gross_profit = revenue - cost_of_goods;
    const net_profit = gross_profit - operating_expenses;
    const net_margin_percent = revenue > 0 ? (net_profit / revenue) * 100 : 0;

    res.json({
      branch_id: branchId,
      revenue: Number(revenue.toFixed(2)),
      cost_of_goods: Number(cost_of_goods.toFixed(2)),
      gross_profit: Number(gross_profit.toFixed(2)),
      operating_expenses: Number(operating_expenses.toFixed(2)),
      net_profit: Number(net_profit.toFixed(2)),
      net_margin_percent: Number(net_margin_percent.toFixed(2)),
    });
  })
);

module.exports = router;
