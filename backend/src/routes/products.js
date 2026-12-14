const express = require('express');
const { Product, Review, AuditLog, Order, getNextId } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const slugify = (text) =>
  String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

async function enrichProductsWithRatings(products) {
  const ids = products.map((p) => p.id);
  const reviews = await Review.find({ product_id: { $in: ids }, status: 'approved' });
  const ratingMap = {};
  for (const r of reviews) {
    if (!ratingMap[r.product_id]) ratingMap[r.product_id] = { sum: 0, count: 0 };
    ratingMap[r.product_id].sum += r.rating;
    ratingMap[r.product_id].count += 1;
  }
  return products.map((p) => {
    const obj = p.toJSON();
    const stats = ratingMap[p.id] || { sum: 0, count: 0 };
    obj.average_rating = stats.count ? Number((stats.sum / stats.count).toFixed(1)) : 5.0;
    obj.review_count = stats.count;
    return obj;
  });
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 20)));
    const filter = { status: 'active' };
    if (req.query.category_id) filter.category_id = Number(req.query.category_id);
    if (req.query.featured === 'true') filter.is_featured = true;
    if (req.query.search) {
      const q = String(req.query.search).trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { sku: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
      ];
    }

    const [total, items] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter)
        .sort({ id: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({
      items: await enrichProductsWithRatings(items),
      total,
      page,
      limit,
    });
  })
);

router.get(
  '/admin/list',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 20)));
    const filter = {};
    if (req.query.category_id) filter.category_id = Number(req.query.category_id);
    if (req.query.search) {
      const q = String(req.query.search).trim();
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { sku: { $regex: q, $options: 'i' } },
      ];
    }
    const [total, items] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter)
        .sort({ id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);
    res.json({ items: await enrichProductsWithRatings(items), total, page, limit });
  })
);

router.get(
  '/best-selling',
  asyncHandler(async (_req, res) => {
    const orders = await Order.find({ status: { $ne: 'CANCELLED' } });
    const salesByProductId = {};
    const salesByName = {};
    for (const o of orders) {
      for (const item of o.items || []) {
        const qty = Number(item.quantity || 0);
        if (item.product_id) {
          salesByProductId[item.product_id] = (salesByProductId[item.product_id] || 0) + qty;
        }
        if (item.product_name) {
          salesByName[item.product_name] = (salesByName[item.product_name] || 0) + qty;
        }
      }
    }

    const activeProducts = await Product.find({ status: 'active' }).sort({ id: 1 });
    const getSold = (p) => Math.max(salesByProductId[p.id] || 0, salesByName[p.name] || 0);
    const sorted = [...activeProducts]
      .sort((a, b) => getSold(b) - getSold(a))
      .slice(0, 4);

    res.json(await enrichProductsWithRatings(sorted));
  })
);

router.get(
  '/:productId',
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ id: Number(req.params.productId), status: { $ne: 'archived' } });
    if (!product) throw new ApiError(404, 'Product not found');
    const [enriched] = await enrichProductsWithRatings([product]);
    res.json(enriched);
  })
);

router.post(
  '/',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const {
      sku,
      barcode,
      category_id = null,
      name,
      description = '',
      price,
      sale_price = null,
      cost_price = null,
      is_featured = false,
      is_available = true,
      track_inventory = true,
    } = req.body || {};

    if (!sku || !name || price === undefined) {
      throw new ApiError(400, 'sku, name, and price are required');
    }

    const baseSlug = slugify(name);
    const slugExists = await Product.findOne({ slug: baseSlug });
    const slug = slugExists ? `${baseSlug}-${Date.now().toString().slice(-5)}` : baseSlug;

    const product = await Product.create({
      sku: String(sku).trim(),
      barcode: barcode ? String(barcode).trim() : undefined,
      category_id: category_id ? Number(category_id) : null,
      name: String(name).trim(),
      slug,
      description,
      price: Number(price),
      sale_price: sale_price !== null && sale_price !== '' ? Number(sale_price) : null,
      cost_price: cost_price !== null && cost_price !== '' ? Number(cost_price) : null,
      is_featured: Boolean(is_featured),
      is_available: Boolean(is_available),
      track_inventory: Boolean(track_inventory),
      status: 'active',
    });

    await AuditLog.create({
      user_id: req.user.id,
      action: 'CREATE_PRODUCT',
      entity_type: 'product',
      entity_id: product.id,
      new_data: { sku: product.sku, name: product.name, price: product.price },
    });

    res.status(201).json(product);
  })
);

router.put(
  '/:productId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ id: Number(req.params.productId) });
    if (!product) throw new ApiError(404, 'Product not found');

    const fields = [
      'sku', 'barcode', 'category_id', 'name', 'description',
      'price', 'sale_price', 'cost_price', 'is_featured',
      'is_available', 'track_inventory', 'status',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        product[f] = req.body[f] === '' && ['sale_price', 'cost_price', 'category_id', 'barcode'].includes(f)
          ? null
          : req.body[f];
      }
    }
    await product.save();
    res.json(product);
  })
);

router.delete(
  '/:productId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ id: Number(req.params.productId) });
    if (!product) throw new ApiError(404, 'Product not found');
    product.status = 'archived';
    await product.save();
    res.status(204).send();
  })
);

router.patch(
  '/:productId/unarchive',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ id: Number(req.params.productId) });
    if (!product) throw new ApiError(404, 'Product not found');
    product.status = 'active';
    await product.save();
    res.json(product);
  })
);

router.post(
  '/:productId/images',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ id: Number(req.params.productId) });
    if (!product) throw new ApiError(404, 'Product not found');
    const { image_url, sort_order = 0, is_primary = false } = req.body || {};
    if (!image_url) throw new ApiError(400, 'image_url is required');

    if (is_primary) {
      product.images.forEach((img) => { img.is_primary = false; });
    }
    const imgId = await getNextId('product_images');
    product.images.push({ id: imgId, image_url, sort_order, is_primary: Boolean(is_primary) });
    await product.save();
    res.status(201).json(product);
  })
);

router.delete(
  '/:productId/images/:imageId',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ id: Number(req.params.productId) });
    if (!product) throw new ApiError(404, 'Product not found');
    product.images = product.images.filter((i) => i.id !== Number(req.params.imageId));
    await product.save();
    res.json(product);
  })
);

router.delete(
  '/:productId/permanent',
  requireAuth,
  requireRoles('admin', 'owner'),
  asyncHandler(async (req, res) => {
    const product = await Product.findOneAndDelete({ id: Number(req.params.productId) });
    if (!product) throw new ApiError(404, 'Product not found');
    res.status(204).send();
  })
);

module.exports = router;
