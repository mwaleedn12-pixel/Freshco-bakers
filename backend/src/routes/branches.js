const express = require('express');
const { Branch } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const branches = await Branch.find({ status: 'active' }).sort({ id: 1 });
    res.json(branches);
  })
);

router.get(
  '/admin/list',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (_req, res) => {
    const branches = await Branch.find().sort({ id: 1 });
    res.json(branches);
  })
);

router.get(
  '/:branchId',
  asyncHandler(async (req, res) => {
    const branch = await Branch.findOne({ id: Number(req.params.branchId) });
    if (!branch) throw new ApiError(404, 'Branch not found');
    res.json(branch);
  })
);

router.post(
  '/',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const { name, code, address, city, phone, opening_time, closing_time, status = 'active' } = req.body || {};
    if (!name || !code) throw new ApiError(400, 'Branch name and code are required');
    const branch = await Branch.create({ name, code, address, city, phone, opening_time, closing_time, status });
    res.status(201).json(branch);
  })
);

router.put(
  '/:branchId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const branch = await Branch.findOne({ id: Number(req.params.branchId) });
    if (!branch) throw new ApiError(404, 'Branch not found');
    const fields = ['name', 'code', 'address', 'city', 'phone', 'opening_time', 'closing_time', 'status'];
    for (const f of fields) {
      if (req.body[f] !== undefined) branch[f] = req.body[f];
    }
    await branch.save();
    res.json(branch);
  })
);

module.exports = router;
