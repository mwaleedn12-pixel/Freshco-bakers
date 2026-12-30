const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const {
  Order,
  Cart,
  Product,
  Address,
  Branch,
  Coupon,
  CouponUsage,
  Inventory,
  InventoryTransaction,
  Setting,
  User,
  Notification,
  getNextId,
} = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { emitWebhook } = require('../services/webhookService');

const router = express.Router();

// Vercel functions can only write to /tmp, which is ephemeral between invocations.
const uploadsDir = process.env.VERCEL
  ? path.join('/tmp', 'freshco-uploads')
  : path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      cb(null, `receipt-order-${req.params.orderId}-${Date.now()}${ext}`);
    },
  }),
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.pdf'];
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!allowed.includes(ext)) return cb(new ApiError(400, 'Only .jpg, .jpeg, .png, .pdf files are allowed'));
    cb(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

function buildWhatsAppUrl(order) {
  const text = encodeURIComponent(
    `Hello Freshco Bakers! Checking my order ${order.order_number} (Total: Rs ${order.total}).`
  );
  return `https://wa.me/923000000001?text=${text}`;
}

function serializeOrder(order) {
  const obj = order.toJSON();
  obj.whatsapp_url = buildWhatsAppUrl(obj);
  return obj;
}

async function getDeliveryFee(orderType, subtotal) {
  if (orderType !== 'DELIVERY') return 0;
  const feeSetting = await Setting.findOne({ key: 'delivery.fee_flat' });
  const freeSetting = await Setting.findOne({ key: 'delivery.free_above' });
  const flatFee = Number(feeSetting?.value?.amount ?? feeSetting?.value ?? 150);
  const freeAbove = Number(freeSetting?.value?.amount ?? freeSetting?.value ?? 3000);
  return subtotal >= freeAbove ? 0 : flatFee;
}

async function generateOrderNumber() {
  for (let i = 0; i < 10; i++) {
    const num = String(Math.floor(1000000000 + Math.random() * 9000000000));
    const exists = await Order.findOne({ order_number: num });
    if (!exists) return num;
  }
  return String(Date.now()).slice(-10);
}

async function applyCoupon(couponCode, subtotal, customerId = null) {
  if (!couponCode) return { discount: 0, coupon: null };
  const code = String(couponCode).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code, status: 'active' });
  if (!coupon) {
    // Support built-in promo codes if not yet created in DB
    if (code === 'WELCOME10' || code === 'FRESH10') return { discount: Number((subtotal * 0.1).toFixed(2)), coupon: null };
    if (code === 'FRESHCO20') return { discount: Number((subtotal * 0.2).toFixed(2)), coupon: null };
    throw new ApiError(400, 'Invalid or expired coupon code');
  }
  const now = new Date();
  if (coupon.starts_at && now < coupon.starts_at) throw new ApiError(400, 'Coupon is not active yet');
  if (coupon.expires_at && now > coupon.expires_at) throw new ApiError(400, 'Coupon has expired');
  if (coupon.min_order_amount && subtotal < coupon.min_order_amount) {
    throw new ApiError(400, `Minimum order amount of Rs ${coupon.min_order_amount} required`);
  }
  if (coupon.usage_limit) {
    const totalUsed = await CouponUsage.countDocuments({ coupon_id: coupon.id });
    if (totalUsed >= coupon.usage_limit) throw new ApiError(400, 'Coupon usage limit reached');
  }
  if (customerId && coupon.per_customer_limit) {
    const userUsed = await CouponUsage.countDocuments({ coupon_id: coupon.id, customer_id: customerId });
    if (userUsed >= coupon.per_customer_limit) throw new ApiError(400, 'You have already used this coupon');
  }

  let discount = coupon.type === 'PERCENTAGE' ? (subtotal * coupon.value) / 100 : coupon.value;
  discount = Math.min(subtotal, Number(discount.toFixed(2)));
  return { discount, coupon };
}

async function deductStockForOrder(order, changedBy) {
  const branchId = order.branch_id || 1;
  for (const item of order.items) {
    if (!item.product_id) continue;
    const inv = await Inventory.findOne({ product_id: item.product_id, branch_id: branchId });
    if (inv) {
      inv.quantity = Math.max(0, inv.quantity - item.quantity);
      inv.reserved_quantity = Math.max(0, inv.reserved_quantity - item.quantity);
      await inv.save();
    }
    await InventoryTransaction.create({
      product_id: item.product_id,
      branch_id: branchId,
      type: 'SALE',
      quantity: -item.quantity,
      reference_type: 'order',
      reference_id: order.id,
      created_by: changedBy || null,
    });
  }
}

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const {
      order_type = 'PICKUP',
      address_id = null,
      branch_id = null,
      scheduled_at = null,
      notes = null,
      coupon_code = null,
      payment_method = 'CASH',
      customer_name,
      customer_phone,
    } = req.body || {};

    const cart = await Cart.findOne({ customer_id: req.user.id });
    if (!cart || cart.items.length === 0) {
      throw new ApiError(400, 'Your cart is empty');
    }

    const prodIds = cart.items.map((i) => i.product_id);
    const products = await Product.find({ id: { $in: prodIds } });
    const prodMap = Object.fromEntries(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const orderItems = [];
    for (const ci of cart.items) {
      const p = prodMap[ci.product_id];
      if (!p || !p.is_available || p.status !== 'active') {
        throw new ApiError(400, `Product ${p ? p.name : ci.product_id} is unavailable`);
      }
      const unitPrice = p.price;
      const lineTotal = Number((unitPrice * ci.quantity).toFixed(2));
      subtotal += lineTotal;
      orderItems.push({
        id: await getNextId('order_items'),
        product_id: p.id,
        product_name: p.name,
        unit_price: unitPrice,
        quantity: ci.quantity,
        discount: 0,
        total: lineTotal,
      });
    }

    const { discount: discount_total, coupon } = await applyCoupon(coupon_code, subtotal, req.user.id);
    const delivery_fee = await getDeliveryFee(order_type, subtotal);
    const tax_total = 0;
    const total = Number((subtotal - discount_total + delivery_fee).toFixed(2));

    let delivery_address = null;
    if (address_id) {
      const addr = await Address.findOne({ id: Number(address_id), user_id: req.user.id });
      if (addr) delivery_address = addr.line1;
    }

    const defaultBranch = branch_id ? Number(branch_id) : (await Branch.findOne({ code: 'MAIN' }))?.id || 1;
    const order_number = await generateOrderNumber();

    const order = await Order.create({
      order_number,
      customer_id: req.user.id,
      customer_name: customer_name || req.user.name,
      customer_phone: customer_phone || req.user.phone,
      customer_email: req.user.email,
      branch_id: defaultBranch,
      order_source: 'WEBSITE',
      order_type,
      status: 'PENDING',
      payment_status: 'UNPAID',
      payment_method: ['CASH', 'CARD', 'ONLINE', 'WALLET', 'COD'].includes(payment_method) ? payment_method : 'CASH',
      subtotal: Number(subtotal.toFixed(2)),
      discount_total,
      tax_total,
      delivery_fee,
      total,
      address_id: address_id ? Number(address_id) : null,
      delivery_address,
      scheduled_at,
      notes,
      items: orderItems,
      status_history: [{ status: 'PENDING', changed_by: req.user.id, note: 'Order placed online' }],
    });

    if (coupon) {
      await CouponUsage.create({ coupon_id: coupon.id, order_id: order.id, customer_id: req.user.id });
    }

    cart.items = [];
    await cart.save();

    await Notification.create({
      user_id: req.user.id,
      title: 'Order Placed',
      message: `Your order ${order.order_number} has been received!`,
      type: 'order',
    });

    emitWebhook('order.created', { order_number: order.order_number, order_id: order.id, total: order.total });
    res.status(201).json(serializeOrder(order));
  })
);

router.post(
  '/guest',
  asyncHandler(async (req, res) => {
    const {
      order_type = 'PICKUP',
      customer_name,
      customer_phone,
      delivery_address = null,
      branch_id = null,
      scheduled_at = null,
      notes = null,
      coupon_code = null,
      payment_method = 'CASH',
      items = [],
    } = req.body || {};

    if (!customer_name || !customer_phone) {
      throw new ApiError(400, 'Customer name and phone are required');
    }
    if (!Array.isArray(items) || items.length === 0) {
      throw new ApiError(400, 'Order must contain at least one item');
    }

    const prodIds = items.map((i) => Number(i.product_id));
    const products = await Product.find({ id: { $in: prodIds } });
    const prodMap = Object.fromEntries(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const orderItems = [];
    for (const item of items) {
      const p = prodMap[Number(item.product_id)];
      if (!p || !p.is_available || p.status !== 'active') {
        throw new ApiError(400, `Product ${item.product_id} is unavailable`);
      }
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = p.price;
      const lineTotal = Number((unitPrice * qty).toFixed(2));
      subtotal += lineTotal;
      orderItems.push({
        id: await getNextId('order_items'),
        product_id: p.id,
        product_name: p.name,
        unit_price: unitPrice,
        quantity: qty,
        discount: 0,
        total: lineTotal,
      });
    }

    const { discount: discount_total, coupon } = await applyCoupon(coupon_code, subtotal, null);
    const delivery_fee = await getDeliveryFee(order_type, subtotal);
    const tax_total = 0;
    const total = Number((subtotal - discount_total + delivery_fee).toFixed(2));

    const defaultBranch = branch_id ? Number(branch_id) : (await Branch.findOne({ code: 'MAIN' }))?.id || 1;
    const order_number = await generateOrderNumber();

    const order = await Order.create({
      order_number,
      customer_id: null,
      customer_name: String(customer_name).trim(),
      customer_phone: String(customer_phone).trim(),
      branch_id: defaultBranch,
      order_source: 'WEBSITE',
      order_type,
      status: 'PENDING',
      payment_status: 'UNPAID',
      payment_method: ['CASH', 'CARD', 'ONLINE', 'WALLET', 'COD'].includes(payment_method) ? payment_method : 'CASH',
      subtotal: Number(subtotal.toFixed(2)),
      discount_total,
      tax_total,
      delivery_fee,
      total,
      delivery_address,
      scheduled_at,
      notes,
      items: orderItems,
      status_history: [{ status: 'PENDING', note: 'Guest order placed online' }],
    });

    if (coupon) {
      await CouponUsage.create({ coupon_id: coupon.id, order_id: order.id, customer_id: null });
    }

    emitWebhook('order.created', { order_number: order.order_number, order_id: order.id, total: order.total });
    res.status(201).json(serializeOrder(order));
  })
);

router.get(
  '/guest/track',
  asyncHandler(async (req, res) => {
    const orderNumber = String(req.query.order_number || '').trim();
    if (!orderNumber) throw new ApiError(400, 'order_number is required');
    const order = await Order.findOne({ order_number: { $regex: `^${orderNumber}$`, $options: 'i' } });
    if (!order) throw new ApiError(404, 'Order not found');
    res.json(serializeOrder(order));
  })
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const filter = { customer_id: req.user.id };
    const [total, orders] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter)
        .sort({ id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);
    res.json({ items: orders.map(serializeOrder), total, page, limit });
  })
);

router.get(
  '/admin/list',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 20)));
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.payment_status) filter.payment_status = req.query.payment_status;
    if (req.query.order_source) filter.order_source = req.query.order_source;
    if (req.query.order_type) filter.order_type = req.query.order_type;
    if (req.query.branch_id) filter.branch_id = Number(req.query.branch_id);
    if (req.query.search) {
      const q = String(req.query.search).trim();
      filter.$or = [
        { order_number: { $regex: q, $options: 'i' } },
        { customer_name: { $regex: q, $options: 'i' } },
        { customer_phone: { $regex: q, $options: 'i' } },
      ];
    }

    const [total, orders] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter)
        .sort({ id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);
    res.json({ items: orders.map(serializeOrder), total, page, limit });
  })
);

router.get(
  '/admin/:orderId',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ id: Number(req.params.orderId) });
    if (!order) throw new ApiError(404, 'Order not found');
    const obj = serializeOrder(order);
    if (order.address_id) {
      obj.address = await Address.findOne({ id: order.address_id });
    }
    if (order.customer_id && !obj.customer_email) {
      const u = await User.findOne({ id: order.customer_id });
      if (u) obj.customer_email = u.email;
    }
    res.json(obj);
  })
);

router.patch(
  '/:orderId/status',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ id: Number(req.params.orderId) });
    if (!order) throw new ApiError(404, 'Order not found');
    const { status, note = null } = req.body || {};
    if (!status) throw new ApiError(400, 'status is required');

    const prevStatus = order.status;
    order.status = status;
    order.status_history.push({ status, changed_by: req.user.id, note });

    if (status === 'CONFIRMED' && order.payment_method === 'ONLINE') {
      order.payment_status = 'PAID';
    }
    if (['DELIVERED', 'PICKED_UP'].includes(status) && !['DELIVERED', 'PICKED_UP'].includes(prevStatus)) {
      await deductStockForOrder(order, req.user.id);
      if (order.payment_status === 'UNPAID') order.payment_status = 'PAID';
    }
    await order.save();

    if (order.customer_id) {
      await Notification.create({
        user_id: order.customer_id,
        title: `Order ${order.order_number} Updated`,
        message: `Your order status is now ${status}.`,
        type: 'order',
      });
    }

    emitWebhook('order.status_updated', { order_number: order.order_number, status });
    res.json(serializeOrder(order));
  })
);

router.patch(
  '/:orderId/payment',
  requireAuth,
  requireRoles('cashier', 'manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ id: Number(req.params.orderId) });
    if (!order) throw new ApiError(404, 'Order not found');
    const { status } = req.body || {};
    if (!status) throw new ApiError(400, 'payment status is required');
    order.payment_status = status;
    await order.save();
    res.json(serializeOrder(order));
  })
);

router.post(
  '/:orderId/receipt',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ id: Number(req.params.orderId) });
    if (!order) throw new ApiError(404, 'Order not found');
    if (!req.file) throw new ApiError(400, 'Receipt file is required');
    order.receipt_filename = req.file.filename;
    order.has_receipt = true;
    await order.save();
    res.json({ message: 'Receipt uploaded', filename: req.file.filename });
  })
);

router.get(
  '/:orderId/receipt',
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ id: Number(req.params.orderId) });
    if (!order || !order.receipt_filename) throw new ApiError(404, 'Receipt not found');
    const filePath = path.join(uploadsDir, order.receipt_filename);
    if (!fs.existsSync(filePath)) throw new ApiError(404, 'Receipt file missing on disk');
    res.download(filePath, order.receipt_filename);
  })
);

router.get(
  '/:orderId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ id: Number(req.params.orderId) });
    if (!order) throw new ApiError(404, 'Order not found');
    if (order.customer_id !== req.user.id && !['cashier', 'manager', 'admin', 'owner'].includes(req.user.role)) {
      throw new ApiError(403, 'Access denied');
    }
    res.json(serializeOrder(order));
  })
);

router.patch(
  '/:orderId/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ id: Number(req.params.orderId) });
    if (!order) throw new ApiError(404, 'Order not found');
    if (order.customer_id !== req.user.id && !['manager', 'admin', 'owner'].includes(req.user.role)) {
      throw new ApiError(403, 'Access denied');
    }
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new ApiError(400, 'Only pending or confirmed orders can be cancelled');
    }
    order.status = 'CANCELLED';
    order.status_history.push({ status: 'CANCELLED', changed_by: req.user.id, note: 'Cancelled by user' });
    await order.save();
    res.json(serializeOrder(order));
  })
);

module.exports = router;
