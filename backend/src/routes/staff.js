const express = require('express');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.get(
  '/',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const filter = { role: { $in: ['cashier', 'manager', 'admin', 'owner'] } };
    if (req.query.role) filter.role = req.query.role;
    const staff = await User.find(filter).sort({ id: 1 });
    res.json(staff);
  })
);

router.post(
  '/',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const { name, email, phone = null, password, role = 'cashier' } = req.body || {};
    if (!name || !email || !password) throw new ApiError(400, 'name, email, and password are required');
    if (!['cashier', 'manager', 'admin', 'owner'].includes(role)) throw new ApiError(400, 'Invalid staff role');
    const normalizedEmail = String(email).trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) throw new ApiError(400, 'Email already registered');

    const password_hash = await bcrypt.hash(String(password), 10);
    const staff = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone,
      password_hash,
      role,
      status: 'active',
    });
    res.status(201).json(staff);
  })
);

router.put(
  '/:staffId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const staff = await User.findOne({ id: Number(req.params.staffId) });
    if (!staff) throw new ApiError(404, 'Staff member not found');
    const { name, phone, role, status } = req.body || {};
    if (name !== undefined) staff.name = name;
    if (phone !== undefined) staff.phone = phone;
    if (role !== undefined) staff.role = role;
    if (status !== undefined) staff.status = status;
    await staff.save();
    res.json(staff);
  })
);

router.delete(
  '/:staffId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const staff = await User.findOneAndDelete({ id: Number(req.params.staffId) });
    if (!staff) throw new ApiError(404, 'Staff member not found');
    res.status(204).send();
  })
);

module.exports = router;
