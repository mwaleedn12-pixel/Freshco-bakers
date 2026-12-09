const express = require('express');
const { Inventory, InventoryTransaction, Product, Branch } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

async function formatInventoryList(records) {
  const prodIds = [...new Set(records.map((r) => r.product_id))];
  const branchIds = [...new Set(records.map((r) => r.branch_id))];
  const [products, branches] = await Promise.all([
    Product.find({ id: { $in: prodIds } }),
    Branch.find({ id: { $in: branchIds } }),
  ]);
  const prodMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const branchMap = Object.fromEntries(branches.map((b) => [b.id, b]));

  return records.map((r) => {
    const p = prodMap[r.product_id];
    const b = branchMap[r.branch_id];
    const available_quantity = Math.max(0, r.quantity - r.reserved_quantity);
    return {
      id: r.id,
      product_id: r.product_id,
      product_name: p ? p.name : 'Unknown',
      sku: p ? p.sku : '',
      branch_id: r.branch_id,
      branch_name: b ? b.name : 'Unknown',
      quantity: r.quantity,
      reserved_quantity: r.reserved_quantity,
      available_quantity,
      minimum_quantity: r.minimum_quantity,
      is_low: r.quantity <= r.minimum_quantity,
    };
  });
}

router.get(
  '/',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 20)));
    const filter = {};
    if (req.query.branch_id) filter.branch_id = Number(req.query.branch_id);

    let items = await formatInventoryList(await Inventory.find(filter).sort({ id: 1 }));
    if (req.query.low_stock === 'true') {
      items = items.filter((i) => i.is_low);
    }
    if (req.query.search) {
      const q = String(req.query.search).toLowerCase();
      items = items.filter((i) => i.product_name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q));
    }

    const total = items.length;
    const paged = items.slice((page - 1) * limit, page * limit);
    res.json({ items: paged, total, page, limit });
  })
);

router.get(
  '/branch/:branchId',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const records = await Inventory.find({ branch_id: Number(req.params.branchId) });
    res.json(await formatInventoryList(records));
  })
);

router.post(
  '/adjust',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const { product_id, branch_id, type = 'ADJUSTMENT', quantity } = req.body || {};
    if (!product_id || !branch_id || quantity === undefined) {
      throw new ApiError(400, 'product_id, branch_id, and quantity are required');
    }

    let inv = await Inventory.findOne({ product_id: Number(product_id), branch_id: Number(branch_id) });
    if (!inv) {
      inv = await Inventory.create({
        product_id: Number(product_id),
        branch_id: Number(branch_id),
        quantity: 0,
        reserved_quantity: 0,
        minimum_quantity: 5,
      });
    }

    const delta = ['WASTE', 'SALE', 'TRANSFER_OUT'].includes(type) ? -Math.abs(Number(quantity)) : Number(quantity);
    inv.quantity = Math.max(0, inv.quantity + delta);
    await inv.save();

    await InventoryTransaction.create({
      product_id: inv.product_id,
      branch_id: inv.branch_id,
      type,
      quantity: delta,
      reference_type: 'manual',
      created_by: req.user.id,
    });

    const [formatted] = await formatInventoryList([inv]);
    res.json(formatted);
  })
);

router.post(
  '/transfer',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const { product_id, from_branch_id, to_branch_id, quantity } = req.body || {};
    const qty = Math.abs(Number(quantity));
    if (!product_id || !from_branch_id || !to_branch_id || !qty) {
      throw new ApiError(400, 'product_id, from_branch_id, to_branch_id, and positive quantity are required');
    }

    const src = await Inventory.findOne({ product_id: Number(product_id), branch_id: Number(from_branch_id) });
    if (!src || src.quantity < qty) throw new ApiError(400, 'Insufficient stock in source branch');

    let dst = await Inventory.findOne({ product_id: Number(product_id), branch_id: Number(to_branch_id) });
    if (!dst) {
      dst = await Inventory.create({ product_id: Number(product_id), branch_id: Number(to_branch_id), quantity: 0, minimum_quantity: 5 });
    }

    src.quantity -= qty;
    dst.quantity += qty;
    await Promise.all([src.save(), dst.save()]);

    await InventoryTransaction.create([
      { product_id: src.product_id, branch_id: src.branch_id, type: 'TRANSFER_OUT', quantity: -qty, created_by: req.user.id },
      { product_id: dst.product_id, branch_id: dst.branch_id, type: 'TRANSFER_IN', quantity: qty, created_by: req.user.id },
    ]);

    res.json(await formatInventoryList([src, dst]));
  })
);

router.patch(
  '/:productId/:branchId/minimum',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const inv = await Inventory.findOne({
      product_id: Number(req.params.productId),
      branch_id: Number(req.params.branchId),
    });
    if (!inv) throw new ApiError(404, 'Inventory record not found');
    inv.minimum_quantity = Number(req.body?.minimum_quantity ?? 0);
    await inv.save();
    const [formatted] = await formatInventoryList([inv]);
    res.json(formatted);
  })
);

router.get(
  '/transactions',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const filter = {};
    if (req.query.product_id) filter.product_id = Number(req.query.product_id);
    if (req.query.branch_id) filter.branch_id = Number(req.query.branch_id);
    if (req.query.type) filter.type = req.query.type;

    const [total, items] = await Promise.all([
      InventoryTransaction.countDocuments(filter),
      InventoryTransaction.find(filter).sort({ id: -1 }).skip((page - 1) * limit).limit(limit),
    ]);
    res.json({ items, total, page, limit });
  })
);

module.exports = router;
