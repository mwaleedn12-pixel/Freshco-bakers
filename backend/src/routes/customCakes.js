const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { CustomCakeRequest, Order, Branch, Setting, Notification, getNextId } = require('../models');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

const uploadsDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      cb(null, `receipt-cake-${req.params.requestId}-${Date.now()}${ext}`);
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

// Local Pakistani bakery custom cake pricing (PKR)
function calculateCakePrice({ flavour = '', size = '', cream = '', requested_date = '' }) {
  const basePerLb = 2000;

  let lbs = 2;
  let tierFee = 0;
  if (size.includes('6')) { lbs = 6; tierFee = 2200; }
  else if (size.includes('4')) { lbs = 4; tierFee = 1000; }
  else if (size.includes('3')) { lbs = 3; tierFee = 0; }
  else if (size.includes('2')) { lbs = 2; tierFee = 0; }

  let flavourUpchargePerLb = 0;
  const f = flavour.toLowerCase();
  if (f.includes('belgian') || f.includes('lotus') || f.includes('biscoff')) flavourUpchargePerLb = 400;
  else if (f.includes('red velvet')) flavourUpchargePerLb = 350;
  else if (f.includes('strawberry')) flavourUpchargePerLb = 200;

  let creamUpchargePerLb = 0;
  const c = cream.toLowerCase();
  if (c.includes('fondant')) creamUpchargePerLb = 800;
  else if (c.includes('ganache')) creamUpchargePerLb = 250;
  else if (c.includes('cream cheese')) creamUpchargePerLb = 200;

  let rushFee = 0;
  if (requested_date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const eventDay = new Date(requested_date);
    eventDay.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((eventDay - today) / (1000 * 60 * 60 * 24));
    if (diffDays <= 1) rushFee = 1500;
    else if (diffDays === 2) rushFee = 800;
    else if (diffDays <= 4) rushFee = 400;
  }

  return (basePerLb + flavourUpchargePerLb + creamUpchargePerLb) * lbs + tierFee + rushFee;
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

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const {
      type,
      flavour,
      size,
      cream,
      theme,
      message,
      reference_image,
      requested_date,
      customer_name,
      customer_phone,
      order_type = 'DELIVERY',
      delivery_address = null,
      payment_method = 'COD',
    } = req.body || {};

    if (!flavour || !size) throw new ApiError(400, 'flavour and size are required');

    const cake_price = calculateCakePrice({ flavour, size, cream, requested_date });
    const delivery_fee = await getDeliveryFee(order_type, cake_price);
    const total = Number((cake_price + delivery_fee).toFixed(2));

    const cake = await CustomCakeRequest.create({
      customer_id: req.user.id,
      customer_name: customer_name || req.user.name,
      customer_phone: customer_phone || req.user.phone || null,
      order_type: order_type === 'PICKUP' ? 'PICKUP' : 'DELIVERY',
      delivery_address:
        order_type === 'PICKUP'
          ? 'H324+QHM, Adiyala Rd, Ali Town Rawalpindi'
          : delivery_address,
      payment_method: ['CASH', 'CARD', 'ONLINE', 'WALLET', 'COD'].includes(payment_method)
        ? payment_method
        : 'COD',
      payment_status: 'UNPAID',
      type: type || 'Custom Cake',
      flavour,
      size,
      cream: cream || '',
      theme: theme || '',
      message: message || '',
      reference_image: reference_image || null,
      requested_date: requested_date || null,
      cake_price,
      delivery_fee,
      total,
      quote_amount: total,
      status: 'PENDING',
    });
    res.status(201).json(cake);
  })
);

router.post(
  '/:requestId/receipt',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId) });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    if (!req.file) throw new ApiError(400, 'Receipt file is required');
    cake.receipt_filename = req.file.filename;
    cake.has_receipt = true;
    await cake.save();
    if (cake.order_id) {
      await Order.updateOne(
        { id: cake.order_id },
        { $set: { receipt_filename: req.file.filename, has_receipt: true } }
      );
    }
    res.json({ message: 'Receipt uploaded', filename: req.file.filename });
  })
);

router.get(
  '/:requestId/receipt',
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId) });
    if (!cake || !cake.receipt_filename) throw new ApiError(404, 'Receipt not found');
    const filePath = path.join(uploadsDir, cake.receipt_filename);
    if (!fs.existsSync(filePath)) throw new ApiError(404, 'Receipt file missing on disk');
    res.download(filePath, cake.receipt_filename);
  })
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const filter = { customer_id: req.user.id };
    const [total, items] = await Promise.all([
      CustomCakeRequest.countDocuments(filter),
      CustomCakeRequest.find(filter).sort({ id: -1 }).skip((page - 1) * limit).limit(limit),
    ]);
    res.json({ items, total, page, limit });
  })
);

router.get(
  '/admin/list',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 100)));
    const filter = req.query.status ? { status: req.query.status } : {};
    const [total, items] = await Promise.all([
      CustomCakeRequest.countDocuments(filter),
      CustomCakeRequest.find(filter).sort({ id: -1 }).skip((page - 1) * limit).limit(limit),
    ]);
    res.json({ items, total, page, limit });
  })
);

router.patch(
  '/:requestId/quote',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId) });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    const { quote_amount, notes } = req.body || {};
    if (quote_amount === undefined) throw new ApiError(400, 'quote_amount is required');
    cake.quote_amount = Number(quote_amount);
    if (notes !== undefined) cake.notes = notes;
    cake.status = 'quoted';
    await cake.save();
    res.json(cake);
  })
);

router.patch(
  '/:requestId/status',
  requireAuth,
  requireRoles('manager', 'admin', 'owner'),
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId) });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    const { status, notes } = req.body || {};
    if (!status) throw new ApiError(400, 'status is required');

    const upperStatus = String(status).toUpperCase();
    const isPending = ['PENDING', 'pending'].includes(cake.status);

    // Can only cancel BEFORE it is Confirmed
    if (upperStatus === 'CANCELLED' && !isPending) {
      throw new ApiError(400, 'Custom cake orders can only be cancelled before they are confirmed');
    }

    cake.status = upperStatus;
    if (notes !== undefined) cake.notes = notes;

    // When confirming a cake request, create a linked Order with a unique 10-digit order number
    if (upperStatus === 'CONFIRMED' && !cake.order_id) {
      const orderNumber = await generateOrderNumber();
      if (cake.payment_method === 'ONLINE') {
        cake.payment_status = 'PAID';
      }
      const mainBranch = await Branch.findOne({ code: 'MAIN' });
      const cakePrice = Number(cake.cake_price || cake.total || cake.quote_amount || 0);
      const deliveryFee = Number(cake.delivery_fee || 0);
      const total = Number(cake.total || cakePrice + deliveryFee);

      const order = await Order.create({
        order_number: orderNumber,
        customer_id: cake.customer_id,
        customer_name: cake.customer_name || 'Customer',
        customer_phone: cake.customer_phone || null,
        branch_id: mainBranch?.id || 1,
        order_source: 'WEBSITE',
        order_type: cake.order_type || 'DELIVERY',
        status: 'CONFIRMED',
        payment_status: cake.payment_status,
        payment_method: cake.payment_method || 'COD',
        subtotal: cakePrice,
        discount_total: 0,
        tax_total: 0,
        delivery_fee: deliveryFee,
        total,
        delivery_address: cake.delivery_address,
        scheduled_at: cake.requested_date,
        notes: `Custom Cake: ${cake.flavour} (${cake.size})${cake.theme ? ' | Theme: ' + cake.theme : ''}${cake.message ? ' | Msg: ' + cake.message : ''}`,
        receipt_filename: cake.receipt_filename,
        has_receipt: cake.has_receipt,
        items: [
          {
            id: await getNextId('order_items'),
            product_id: null,
            product_name: `Custom Cake: ${cake.flavour} (${cake.size})`,
            unit_price: cakePrice,
            quantity: 1,
            discount: 0,
            total: cakePrice,
          },
        ],
        status_history: [
          { status: 'PENDING', changed_by: cake.customer_id, note: 'Custom cake request submitted' },
          { status: 'CONFIRMED', changed_by: req.user.id, note: 'Confirmed by admin' },
        ],
      });

      cake.order_id = order.id;
      cake.order_number = orderNumber;

      await Notification.create({
        user_id: cake.customer_id,
        title: `Custom Cake Confirmed (${orderNumber})`,
        message: 'Your custom cake order is confirmed and can now be tracked in Track Order!',
        type: 'order',
      });
    } else if (cake.order_id) {
      const order = await Order.findOne({ id: cake.order_id });
      if (order) {
        order.status = upperStatus;
        order.status_history.push({ status: upperStatus, changed_by: req.user.id, note: notes || 'Updated from Cake Requests' });
        if (['DELIVERED', 'PICKED_UP'].includes(upperStatus) && order.payment_status === 'UNPAID') {
          order.payment_status = 'PAID';
          cake.payment_status = 'PAID';
        }
        await order.save();
      }
    }

    await cake.save();
    res.json(cake);
  })
);

router.get(
  '/:requestId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId) });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    if (cake.customer_id !== req.user.id && !['manager', 'admin', 'owner'].includes(req.user.role)) {
      throw new ApiError(403, 'Access denied');
    }
    res.json(cake);
  })
);

router.patch(
  '/:requestId/accept',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId), customer_id: req.user.id });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    if (cake.status !== 'quoted') throw new ApiError(400, 'Only quoted requests can be accepted');
    cake.status = 'accepted';
    await cake.save();
    res.json(cake);
  })
);

router.patch(
  '/:requestId/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const cake = await CustomCakeRequest.findOne({ id: Number(req.params.requestId), customer_id: req.user.id });
    if (!cake) throw new ApiError(404, 'Custom cake request not found');
    if (!['PENDING', 'pending'].includes(cake.status)) {
      throw new ApiError(400, 'Custom cake orders can only be cancelled before they are confirmed');
    }
    cake.status = 'CANCELLED';
    await cake.save();
    res.json(cake);
  })
);

module.exports = router;
