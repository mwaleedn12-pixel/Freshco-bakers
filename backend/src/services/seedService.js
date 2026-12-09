const bcrypt = require('bcryptjs');
const {
  User,
  Branch,
  Address,
  Category,
  Product,
  Inventory,
  InventoryTransaction,
  Coupon,
  Setting,
  Order,
  Payment,
  CustomCakeRequest,
  Review,
  Expense,
  Notification,
  AuditLog,
  getNextId,
} = require('../models');

const DEFAULT_SETTINGS = [
  { key: 'bakery.name', value: 'Freshco Bakers', category: 'general' },
  { key: 'bakery.tagline', value: 'Artisanal Bakery & Cake Studio', category: 'general' },
  { key: 'delivery.fee_flat', value: { amount: 150 }, category: 'delivery' },
  { key: 'delivery.free_above', value: { amount: 3000 }, category: 'delivery' },
  { key: 'tax.rate_percent', value: { amount: 5 }, category: 'tax' },
  { key: 'payment.cash_on_delivery', value: true, category: 'payment' },
  { key: 'payment.online_card', value: true, category: 'payment' },
  { key: 'notifications.email_enabled', value: true, category: 'notifications' },
  { key: 'notifications.whatsapp_enabled', value: true, category: 'notifications' },
];

async function ensureDefaultSettings() {
  for (const s of DEFAULT_SETTINGS) {
    const existing = await Setting.findOne({ key: s.key });
    if (!existing) {
      await Setting.create({ key: s.key, value: s.value, category: s.category });
    }
  }
}

async function seedDemoData() {
  let createdCount = 0;
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Users
  const demoUsers = [
    { name: 'Waleed Owner', email: 'owner@freshco.com', phone: '+923000000001', role: 'owner' },
    { name: 'Admin User', email: 'admin@freshco.com', phone: '+923000000002', role: 'admin' },
    { name: 'Manager User', email: 'manager@freshco.com', phone: '+923000000003', role: 'manager' },
    { name: 'Ali Cashier', email: 'cashier@freshco.com', phone: '+923000000004', role: 'cashier' },
    { name: 'Sara Ahmed', email: 'sara@gmail.com', phone: '+923111111111', role: 'customer' },
    { name: 'Hamza Khan', email: 'hamza@gmail.com', phone: '+923222222222', role: 'customer' },
  ];

  const userMap = {};
  for (const u of demoUsers) {
    let existing = await User.findOne({ email: u.email });
    if (!existing) {
      existing = await User.create({ ...u, password_hash: passwordHash, status: 'active' });
      createdCount++;
    }
    userMap[u.email] = existing;
  }

  const cust1 = userMap['sara@gmail.com'];
  const cust2 = userMap['hamza@gmail.com'];

  // Default address for Sara
  const saraAddrCount = await Address.countDocuments({ user_id: cust1.id });
  let saraAddr = await Address.findOne({ user_id: cust1.id });
  if (saraAddrCount === 0) {
    saraAddr = await Address.create({
      user_id: cust1.id,
      label: 'Home',
      line1: 'House 42, Block H, Gulberg II',
      city: 'Lahore',
      country: 'Pakistan',
      is_default: true,
    });
  }

  // 2. Branches
  const demoBranches = [
    { name: 'Gulberg Main Bakery', code: 'MAIN', address: '12 Main Blvd, Gulberg III', city: 'Lahore', phone: '+92423555111' },
    { name: 'DHA Phase 5 Outlet', code: 'DHA5', address: 'Sector C Commercial, DHA Phase 5', city: 'Lahore', phone: '+92423555222' },
  ];

  const branchMap = {};
  for (const b of demoBranches) {
    let existing = await Branch.findOne({ code: b.code });
    if (!existing) {
      existing = await Branch.create(b);
      createdCount++;
    }
    branchMap[b.code] = existing;
  }
  const mainBranch = branchMap['MAIN'];

  // 3. Categories
  const demoCategories = [
    { name: 'Breads & Sourdough', slug: 'breads-and-sourdough', sort_order: 1 },
    { name: 'Celebration Cakes', slug: 'celebration-cakes', sort_order: 2 },
    { name: 'French Pastries', slug: 'french-pastries', sort_order: 3 },
    { name: 'Cookies & Brownies', slug: 'cookies-and-brownies', sort_order: 4 },
    { name: 'Savory Bakes', slug: 'savory-bakes', sort_order: 5 },
  ];

  const catMap = {};
  for (const c of demoCategories) {
    let existing = await Category.findOne({ slug: c.slug });
    if (!existing) {
      existing = await Category.create(c);
      createdCount++;
    }
    catMap[c.slug] = existing;
  }

  // 4. Products
  const demoProducts = [
    {
      sku: 'SD-001',
      barcode: '890123456001',
      name: 'Artisanal Sourdough Loaf',
      slug: 'artisanal-sourdough-loaf',
      description: '36-hour slow-fermented country sourdough with a blistered golden crust and tender open crumb.',
      price: 450,
      sale_price: 400,
      cost_price: 220,
      category_id: catMap['breads-and-sourdough'].id,
      is_featured: true,
      image_url: 'https://images.unsplash.com/photo-1585478259715-876acc5be8eb?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'CK-002',
      barcode: '890123456002',
      name: 'Belgian Chocolate Fudge Cake',
      slug: 'belgian-chocolate-fudge-cake',
      description: 'Rich dark Belgian ganache layered over moist Dutch-process cocoa sponge.',
      price: 1800,
      sale_price: 1650,
      cost_price: 900,
      category_id: catMap['celebration-cakes'].id,
      is_featured: true,
      image_url: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'PS-003',
      barcode: '890123456003',
      name: 'Butter Croissant Box (6)',
      slug: 'butter-croissant-box-6',
      description: 'Six flaky, laminated French-butter croissants baked fresh every morning.',
      price: 900,
      sale_price: null,
      cost_price: 400,
      category_id: catMap['french-pastries'].id,
      is_featured: true,
      image_url: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'CK-004',
      barcode: '890123456004',
      name: 'Red Velvet Supreme Cake',
      slug: 'red-velvet-supreme-cake',
      description: 'Velvety crimson sponge finished with whipped Madagascar vanilla cream cheese frosting.',
      price: 2200,
      sale_price: 1950,
      cost_price: 1100,
      category_id: catMap['celebration-cakes'].id,
      is_featured: true,
      image_url: 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'PS-005',
      barcode: '890123456005',
      name: 'Almond Croissant',
      slug: 'almond-croissant',
      description: 'Twice-baked croissant filled with toasted almond frangipane and flaked almonds.',
      price: 320,
      sale_price: null,
      cost_price: 150,
      category_id: catMap['french-pastries'].id,
      is_featured: true,
      image_url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'CK-006',
      barcode: '890123456006',
      name: 'Lotus Biscoff Cheesecake Slice',
      slug: 'lotus-biscoff-cheesecake-slice',
      description: 'Creamy baked cheesecake topped with caramelized Biscoff spread and spiced biscuit crumble.',
      price: 550,
      sale_price: null,
      cost_price: 250,
      category_id: catMap['celebration-cakes'].id,
      is_featured: true,
      image_url: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'CK-007',
      barcode: '890123456007',
      name: 'Double Chocolate Chunk Cookie',
      slug: 'double-chocolate-chunk-cookie',
      description: 'Soft-centered brown-butter cookie loaded with milk and dark chocolate chunks.',
      price: 180,
      sale_price: null,
      cost_price: 80,
      category_id: catMap['cookies-and-brownies'].id,
      is_featured: true,
      image_url: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80',
    },
    {
      sku: 'SV-008',
      barcode: '890123456008',
      name: 'Chicken Puff Pastry',
      slug: 'chicken-puff-pastry',
      description: 'Golden puff pastry parcel stuffed with creamy herb-roasted pulled chicken.',
      price: 220,
      sale_price: null,
      cost_price: 100,
      category_id: catMap['savory-bakes'].id,
      is_featured: true,
      image_url: 'https://images.unsplash.com/photo-1608198093002-ad4e005484ec?auto=format&fit=crop&w=800&q=80',
    },
  ];

  const prodMap = {};
  for (const p of demoProducts) {
    let existing = await Product.findOne({ sku: p.sku });
    if (!existing) {
      const imgId = await getNextId('product_images');
      const { image_url, ...rest } = p;
      existing = await Product.create({
        ...rest,
        status: 'active',
        is_available: true,
        track_inventory: true,
        images: [{ id: imgId, image_url, sort_order: 0, is_primary: true }],
      });
      createdCount++;

      // Initial inventory for MAIN branch
      await Inventory.create({
        product_id: existing.id,
        branch_id: mainBranch.id,
        quantity: 30,
        reserved_quantity: 0,
        minimum_quantity: 5,
      });
      await InventoryTransaction.create({
        product_id: existing.id,
        branch_id: mainBranch.id,
        type: 'PURCHASE',
        quantity: 30,
        reference_type: 'INITIAL_STOCK',
        created_by: userMap['admin@freshco.com'].id,
      });
    }
    prodMap[p.sku] = existing;
  }

  // 5. Coupons
  const existingCoupon = await Coupon.findOne({ code: 'WELCOME10' });
  if (!existingCoupon) {
    await Coupon.create({
      code: 'WELCOME10',
      type: 'PERCENTAGE',
      value: 10,
      min_order_amount: 500,
      status: 'active',
    });
    createdCount++;
  }

  // 6. Settings
  await ensureDefaultSettings();

  // 7. Sample Orders
  const webOrderExists = await Order.findOne({ order_number: 'FB-2026-8812' });
  if (!webOrderExists) {
    const cakeProd = prodMap['CK-002'];
    const sdProd = prodMap['SD-001'];
    const item1Id = await getNextId('order_items');
    const item2Id = await getNextId('order_items');
    const webOrder = await Order.create({
      order_number: 'FB-2026-8812',
      customer_id: cust1.id,
      customer_name: cust1.name,
      customer_phone: cust1.phone,
      customer_email: cust1.email,
      branch_id: mainBranch.id,
      order_source: 'WEBSITE',
      order_type: 'DELIVERY',
      status: 'OUT_FOR_DELIVERY',
      payment_status: 'PAID',
      payment_method: 'CARD',
      subtotal: 2050,
      discount_total: 102.5,
      tax_total: 100,
      delivery_fee: 150,
      total: 2197.5,
      address_id: saraAddr.id,
      delivery_address: saraAddr.line1,
      notes: 'Ring the bell on arrival',
      items: [
        { id: item1Id, product_id: cakeProd.id, product_name: cakeProd.name, unit_price: 1650, quantity: 1, discount: 0, total: 1650 },
        { id: item2Id, product_id: sdProd.id, product_name: sdProd.name, unit_price: 400, quantity: 1, discount: 0, total: 400 },
      ],
      status_history: [
        { status: 'PENDING', note: 'Order placed online' },
        { status: 'CONFIRMED', note: 'Confirmed by Gulberg Main' },
        { status: 'PREPARING', note: 'In bakery kitchen' },
        { status: 'OUT_FOR_DELIVERY', note: 'Dispatched with rider' },
      ],
    });
    await Payment.create({
      order_id: webOrder.id,
      method: 'CARD',
      transaction_reference: 'TXN-CARD-991',
      amount: 2197.5,
      status: 'PAID',
      paid_at: new Date().toISOString(),
    });
    createdCount++;
  }

  const posOrderExists = await Order.findOne({ order_number: 'POS-2026-9001' });
  if (!posOrderExists) {
    const psProd = prodMap['PS-003'];
    const svProd = prodMap['SV-008'];
    const item1Id = await getNextId('order_items');
    const item2Id = await getNextId('order_items');
    const posOrder = await Order.create({
      order_number: 'POS-2026-9001',
      customer_id: null,
      customer_name: 'Walk-in Customer',
      branch_id: mainBranch.id,
      order_source: 'POS',
      order_type: 'PICKUP',
      status: 'DELIVERED',
      payment_status: 'PAID',
      payment_method: 'CASH',
      subtotal: 1120,
      discount_total: 0,
      tax_total: 56,
      delivery_fee: 0,
      total: 1176,
      items: [
        { id: item1Id, product_id: psProd.id, product_name: psProd.name, unit_price: 900, quantity: 1, discount: 0, total: 900 },
        { id: item2Id, product_id: svProd.id, product_name: svProd.name, unit_price: 220, quantity: 1, discount: 0, total: 220 },
      ],
      status_history: [{ status: 'DELIVERED', changed_by: userMap['cashier@freshco.com'].id, note: 'POS Counter Sale' }],
    });
    await Payment.create({
      order_id: posOrder.id,
      method: 'CASH',
      transaction_reference: 'POS-CASH-881',
      amount: 1176,
      status: 'PAID',
      paid_at: new Date().toISOString(),
    });
    createdCount++;
  }

  // 8. Custom Cake Request
  if ((await CustomCakeRequest.countDocuments()) === 0) {
    await CustomCakeRequest.create({
      customer_id: cust1.id,
      type: 'Birthday Tier Cake',
      flavour: 'Belgian Chocolate & Caramel',
      size: '4 Lbs',
      cream: 'Buttercream',
      theme: 'Gold 21st Celebration',
      message: 'Happy 21st Birthday!',
      requested_date: '2026-12-25',
      quote_amount: 4500,
      status: 'quoted',
    });
    createdCount++;
  }

  // 9. Reviews
  if ((await Review.countDocuments()) === 0) {
    await Review.create([
      {
        customer_id: cust1.id,
        product_id: prodMap['CK-002'].id,
        rating: 5,
        comment: 'Best Belgian chocolate fudge cake in Lahore! Super moist and rich.',
        status: 'approved',
      },
      {
        customer_id: cust2.id,
        product_id: prodMap['SD-001'].id,
        rating: 5,
        comment: 'Crust is perfectly crisp and airy inside. My weekend staple.',
        status: 'approved',
      },
    ]);
    createdCount += 2;
  }

  // 10. Expenses
  if ((await Expense.countDocuments()) === 0) {
    await Expense.create([
      {
        branch_id: mainBranch.id,
        category: 'Utilities',
        description: 'Monthly bakery oven gas & electricity',
        amount: 45000,
        expense_date: '2026-10-01',
        created_by: userMap['admin@freshco.com'].id,
      },
      {
        branch_id: mainBranch.id,
        category: 'Ingredients',
        description: 'Imported Belgian chocolate & French butter stock',
        amount: 85000,
        expense_date: '2026-10-02',
        created_by: userMap['admin@freshco.com'].id,
      },
    ]);
    createdCount += 2;
  }

  // 11. Sample Notification & Audit log
  if ((await Notification.countDocuments()) === 0) {
    await Notification.create({
      user_id: cust1.id,
      title: 'Order Out For Delivery',
      message: 'Your order FB-2026-8812 is on the way!',
      type: 'order',
      is_read: false,
    });
  }

  if ((await AuditLog.countDocuments()) === 0) {
    await AuditLog.create({
      user_id: userMap['admin@freshco.com'].id,
      action: 'SYSTEM_SEED',
      entity_type: 'system',
      new_data: { seeded_at: new Date().toISOString() },
    });
  }

  return {
    status: 'success',
    message: createdCount > 0 ? `Seeded ${createdCount} demo records into MongoDB.` : 'Demo data already present.',
    details: {
      users: await User.countDocuments(),
      branches: await Branch.countDocuments(),
      categories: await Category.countDocuments(),
      products: await Product.countDocuments(),
      orders: await Order.countDocuments(),
    },
  };
}

module.exports = { DEFAULT_SETTINGS, ensureDefaultSettings, seedDemoData };
