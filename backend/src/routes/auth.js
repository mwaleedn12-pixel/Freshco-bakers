const express = require('express');
const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { signToken, requireAuth } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, phone, password } = req.body || {};
    if (!name || !email || !password) {
      throw new ApiError(400, 'Name, email, and password are required');
    }
    if (String(password).length < 6) {
      throw new ApiError(400, 'Password must be at least 6 characters');
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new ApiError(400, 'Email already registered');
    }

    const password_hash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone).trim() : null,
      password_hash,
      role: 'customer',
      status: 'active',
    });

    const access_token = signToken(user);
    res.status(201).json({
      access_token,
      token_type: 'bearer',
      user: user.toJSON(),
    });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required');
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      throw new ApiError(401, 'Invalid email or password');
    }
    const valid = await bcrypt.compare(String(password), user.password_hash);
    if (!valid) {
      throw new ApiError(401, 'Invalid email or password');
    }
    if (user.status !== 'active') {
      throw new ApiError(403, 'Account is inactive or suspended');
    }

    const access_token = signToken(user);
    res.json({
      access_token,
      token_type: 'bearer',
      user: user.toJSON(),
    });
  })
);

router.get('/me', requireAuth, (req, res) => {
  res.json(req.user.toJSON());
});

router.put(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, phone } = req.body || {};
    if (name !== undefined) req.user.name = String(name).trim();
    if (phone !== undefined) req.user.phone = phone ? String(phone).trim() : null;
    await req.user.save();
    res.json(req.user.toJSON());
  })
);

router.post(
  '/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { old_password, new_password } = req.body || {};
    if (!old_password || !new_password) {
      throw new ApiError(400, 'Old password and new password are required');
    }
    if (String(new_password).length < 6) {
      throw new ApiError(400, 'New password must be at least 6 characters');
    }
    const valid = await bcrypt.compare(String(old_password), req.user.password_hash);
    if (!valid) {
      throw new ApiError(400, 'Current password is incorrect');
    }
    req.user.password_hash = await bcrypt.hash(String(new_password), 10);
    await req.user.save();
    res.json({ message: 'Password changed successfully' });
  })
);

module.exports = router;
