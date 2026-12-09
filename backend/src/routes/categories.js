const express = require('express');
const { Category } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const cats = await Category.find({ status: 'active' }).sort({ sort_order: 1, id: 1 });
    res.json(cats);
  })
);

router.get(
  '/admin/list',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (_req, res) => {
    const cats = await Category.find().sort({ sort_order: 1, id: 1 });
    res.json(cats);
  })
);

router.get(
  '/:categoryId',
  asyncHandler(async (req, res) => {
    const cat = await Category.findOne({ id: Number(req.params.categoryId), status: 'active' });
    if (!cat) throw new ApiError(404, 'Category not found');
    res.json(cat);
  })
);

router.post(
  '/',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const { name, parent_id = null, sort_order = 0, status = 'active' } = req.body || {};
    if (!name) throw new ApiError(400, 'Category name is required');
    const slug = `${slugify(name)}-${Date.now().toString().slice(-4)}`;
    const existingSlug = await Category.findOne({ slug: slugify(name) });
    const cat = await Category.create({
      name: String(name).trim(),
      slug: existingSlug ? slug : slugify(name),
      parent_id,
      sort_order: Number(sort_order) || 0,
      status,
    });
    res.status(201).json(cat);
  })
);

router.put(
  '/:categoryId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const cat = await Category.findOne({ id: Number(req.params.categoryId) });
    if (!cat) throw new ApiError(404, 'Category not found');
    const { name, parent_id, sort_order, status } = req.body || {};
    if (name !== undefined) cat.name = String(name).trim();
    if (parent_id !== undefined) cat.parent_id = parent_id;
    if (sort_order !== undefined) cat.sort_order = Number(sort_order);
    if (status !== undefined) cat.status = status;
    await cat.save();
    res.json(cat);
  })
);

router.delete(
  '/:categoryId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const cat = await Category.findOneAndDelete({ id: Number(req.params.categoryId) });
    if (!cat) throw new ApiError(404, 'Category not found');
    res.status(204).send();
  })
);

module.exports = router;
