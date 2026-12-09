const express = require('express');
const { Wishlist, Product, getNextId } = require('../models');
const { requireAuth } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

async function formatWishlist(wishlist) {
  const prodIds = wishlist.items.map((i) => i.product_id);
  const products = await Product.find({ id: { $in: prodIds } });
  const prodMap = Object.fromEntries(products.map((p) => [p.id, p]));

  return wishlist.items.map((i) => {
    const p = prodMap[i.product_id];
    const primaryImg = p?.images?.find((img) => img.is_primary) || p?.images?.[0];
    return {
      id: i.id,
      product_id: i.product_id,
      product_name: p ? p.name : 'Unknown Product',
      price: p ? p.price : 0,
      sale_price: p ? p.sale_price : null,
      image_url: primaryImg ? primaryImg.image_url : null,
      is_available: p ? p.is_available && p.status === 'active' : false,
    };
  });
}

async function getOrCreateWishlist(customerId) {
  let wl = await Wishlist.findOne({ customer_id: customerId });
  if (!wl) wl = await Wishlist.create({ customer_id: customerId, items: [] });
  return wl;
}

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const wl = await getOrCreateWishlist(req.user.id);
    res.json(await formatWishlist(wl));
  })
);

router.post(
  '/items',
  requireAuth,
  asyncHandler(async (req, res) => {
    const productId = Number(req.body?.product_id);
    const product = await Product.findOne({ id: productId, status: 'active' });
    if (!product) throw new ApiError(404, 'Product not found');

    const wl = await getOrCreateWishlist(req.user.id);
    if (!wl.items.some((i) => i.product_id === productId)) {
      const id = await getNextId('wishlist_items');
      wl.items.push({ id, product_id: productId });
      await wl.save();
    }
    res.json(await formatWishlist(wl));
  })
);

router.delete(
  '/items/:itemId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const itemId = Number(req.params.itemId);
    const wl = await getOrCreateWishlist(req.user.id);
    wl.items = wl.items.filter((i) => i.id !== itemId);
    await wl.save();
    res.json(await formatWishlist(wl));
  })
);

module.exports = router;
