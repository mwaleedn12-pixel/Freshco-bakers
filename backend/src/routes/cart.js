const express = require('express');
const { Cart, Product, getNextId } = require('../models');
const { requireAuth } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

async function formatCart(cart) {
  const prodIds = cart.items.map((i) => i.product_id);
  const products = await Product.find({ id: { $in: prodIds } });
  const prodMap = Object.fromEntries(products.map((p) => [p.id, p]));

  let item_count = 0;
  let subtotal = 0;
  const items = cart.items.map((i) => {
    const p = prodMap[i.product_id];
    const line_total = Number((i.unit_price * i.quantity).toFixed(2));
    item_count += i.quantity;
    subtotal += line_total;
    return {
      id: i.id,
      product_id: i.product_id,
      product_name: p ? p.name : 'Unknown Product',
      unit_price: i.unit_price,
      quantity: i.quantity,
      line_total,
      is_available: p ? p.is_available && p.status === 'active' : false,
    };
  });

  return {
    id: cart.id,
    items,
    item_count,
    subtotal: Number(subtotal.toFixed(2)),
  };
}

async function getOrCreateCart(customerId) {
  let cart = await Cart.findOne({ customer_id: customerId });
  if (!cart) {
    cart = await Cart.create({ customer_id: customerId, items: [] });
  }
  return cart;
}

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cart = await getOrCreateCart(req.user.id);
    res.json(await formatCart(cart));
  })
);

router.post(
  '/items',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { product_id, quantity = 1 } = req.body || {};
    const product = await Product.findOne({ id: Number(product_id), status: 'active' });
    if (!product) throw new ApiError(404, 'Product not found');
    const qty = Math.max(1, Number(quantity));
    const unitPrice = product.sale_price ?? product.price;

    const cart = await getOrCreateCart(req.user.id);
    const existing = cart.items.find((i) => i.product_id === product.id);
    if (existing) {
      existing.quantity += qty;
      existing.unit_price = unitPrice;
    } else {
      const itemId = await getNextId('cart_items');
      cart.items.push({ id: itemId, product_id: product.id, quantity: qty, unit_price: unitPrice });
    }
    await cart.save();
    res.json(await formatCart(cart));
  })
);

router.patch(
  '/items/:itemId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const qty = Number(req.body?.quantity);
    const cart = await getOrCreateCart(req.user.id);
    const idx = cart.items.findIndex((i) => i.id === Number(req.params.itemId));
    if (idx === -1) throw new ApiError(404, 'Cart item not found');
    if (qty <= 0) {
      cart.items.splice(idx, 1);
    } else {
      cart.items[idx].quantity = qty;
    }
    await cart.save();
    res.json(await formatCart(cart));
  })
);

router.delete(
  '/items/:itemId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cart = await getOrCreateCart(req.user.id);
    cart.items = cart.items.filter((i) => i.id !== Number(req.params.itemId));
    await cart.save();
    res.json(await formatCart(cart));
  })
);

// Supports both DELETE /cart and DELETE /cart/items (used by frontend app.js to clear cart)
router.delete(
  '/items',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cart = await getOrCreateCart(req.user.id);
    cart.items = [];
    await cart.save();
    res.json(await formatCart(cart));
  })
);

router.delete(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cart = await getOrCreateCart(req.user.id);
    cart.items = [];
    await cart.save();
    res.json(await formatCart(cart));
  })
);

module.exports = router;
