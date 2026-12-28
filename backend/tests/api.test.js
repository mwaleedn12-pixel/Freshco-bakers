const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { connectDB, disconnectDB } = require('../src/config/db');
const { createApp } = require('../src/app');
const { User, Branch, Category, Product, Coupon } = require('../src/models');

describe('Freshco Bakers Backend API & MongoDB Integration Tests', () => {
  let mongod;
  let app;
  let adminToken;
  let cashierToken;
  let customerToken;
  let createdProductId;
  let createdOrderId;
  let createdOrderNumber;
  let createdCakeId;

  before(async () => {
    process.env.NODE_ENV = 'test';
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());
    app = createApp();
  });

  after(async () => {
    await disconnectDB();
    if (mongod) await mongod.stop();
  });

  it('1. Health & EJS Developer Portal routes work', async () => {
    const h = await request(app).get('/api/v1/health');
    assert.equal(h.status, 200);
    assert.equal(h.body.status, 'ok');

    const db = await request(app).get('/api/v1/health/db');
    assert.equal(db.status, 200);
    assert.equal(db.body.database, 'connected');

    const dash = await request(app).get('/dashboard');
    assert.equal(dash.status, 200);
    assert.match(dash.text, /Control Hub/);

    const docs = await request(app).get('/docs');
    assert.equal(docs.status, 200);
    assert.match(docs.text, /API/);
  });

  it('2. Seed isolated in-memory test data & check system stats', async () => {
    const hash = await bcrypt.hash('password123', 10);
    await User.create([
      { name: 'Admin', email: 'admin@freshco.com', password_hash: hash, role: 'admin', status: 'active' },
      { name: 'Cashier', email: 'cashier@freshco.com', password_hash: hash, role: 'cashier', status: 'active' },
    ]);
    await Branch.create({ name: 'Freshco Bakers', code: 'MAIN', address: 'H324+QHM, Adiyala Rd, Ali Town Rawalpindi', status: 'active' });
    const cat = await Category.create({ name: 'Breads', slug: 'breads', status: 'active' });
    await Product.create({ sku: 'SD-001', barcode: '890123456001', name: 'Sourdough Loaf', slug: 'sourdough-loaf', price: 450, category_id: cat.id, status: 'active', is_available: true });
    await Product.create({ sku: 'CK-002', barcode: '890123456002', name: 'Chocolate Cake', slug: 'chocolate-cake', price: 1800, category_id: cat.id, status: 'active', is_available: true });
    await Coupon.create({ code: 'WELCOME10', type: 'PERCENTAGE', value: 10, min_order_amount: 500, status: 'active' });

    const stats = await request(app).get('/api/v1/system/stats');
    assert.equal(stats.status, 200);
    assert.equal(stats.body.database, 'connected');
    assert.ok(stats.body.products >= 2);
  });

  it('3. Auth login, register, /me, and RBAC enforcement', async () => {
    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@freshco.com', password: 'password123' });
    assert.equal(adminLogin.status, 200);
    assert.ok(adminLogin.body.access_token);
    adminToken = adminLogin.body.access_token;

    const cashierLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'cashier@freshco.com', password: 'password123' });
    assert.equal(cashierLogin.status, 200);
    cashierToken = cashierLogin.body.access_token;

    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test Baker', email: 'testbaker@example.com', password: 'password123' });
    assert.equal(reg.status, 201);
    customerToken = reg.body.access_token;

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.email, 'testbaker@example.com');

    // Customer cannot access admin analytics
    const denied = await request(app)
      .get('/api/v1/analytics/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(denied.status, 403);
  });

  it('4. Catalog CRUD (Categories & Products)', async () => {
    const cats = await request(app).get('/api/v1/categories');
    assert.equal(cats.status, 200);
    assert.ok(Array.isArray(cats.body) && cats.body.length >= 1);

    const prods = await request(app).get('/api/v1/products?limit=100');
    assert.equal(prods.status, 200);
    assert.ok(prods.body.items.length >= 2);

    const created = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sku: 'TEST-999',
        name: 'Pistachio Tart',
        price: 650,
        category_id: cats.body[0].id,
      });
    assert.equal(created.status, 201);
    createdProductId = created.body.id;

    const updated = await request(app)
      .put(`/api/v1/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 700 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.price, 700);

    const archived = await request(app)
      .delete(`/api/v1/products/${createdProductId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(archived.status, 204);

    const unarchived = await request(app)
      .patch(`/api/v1/products/${createdProductId}/unarchive`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(unarchived.status, 200);
    assert.equal(unarchived.body.status, 'active');

    const permDel = await request(app)
      .delete(`/api/v1/products/${createdProductId}/permanent`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(permDel.status, 204);
  });

  it('5. Cart, Authenticated Order, Guest Order & Tracking, Kanban Status', async () => {
    const addCart = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ product_id: 1, quantity: 2 });
    assert.equal(addCart.status, 200);
    assert.equal(addCart.body.item_count, 2);

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ order_type: 'PICKUP', payment_method: 'CASH', notes: 'Fresh please' });
    assert.equal(orderRes.status, 201);
    createdOrderId = orderRes.body.id;
    createdOrderNumber = orderRes.body.order_number;

    const track = await request(app).get(`/api/v1/orders/guest/track?order_number=${createdOrderNumber}`);
    assert.equal(track.status, 200);
    assert.equal(track.body.order_number, createdOrderNumber);

    const statusUp = await request(app)
      .patch(`/api/v1/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CONFIRMED' });
    assert.equal(statusUp.status, 200);
    assert.equal(statusUp.body.status, 'CONFIRMED');

    const guestOrder = await request(app)
      .post('/api/v1/orders/guest')
      .send({
        order_type: 'DELIVERY',
        customer_name: 'Guest Ali',
        customer_phone: '03001234567',
        delivery_address: 'Gulberg Lahore',
        payment_method: 'COD',
        coupon_code: 'WELCOME10',
        items: [{ product_id: 2, quantity: 1 }],
      });
    assert.equal(guestOrder.status, 201);
    assert.ok(guestOrder.body.discount_total > 0);
  });

  it('6. Custom Cakes, Wishlist, POS Sale & Analytics', async () => {
    const cake = await request(app)
      .post('/api/v1/custom-cakes')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ flavour: 'Red Velvet', size: '3 Lbs', cream: 'Cream Cheese', requested_date: '2026-12-30' });
    assert.equal(cake.status, 201);
    createdCakeId = cake.body.id;

    const quoted = await request(app)
      .patch(`/api/v1/custom-cakes/${createdCakeId}/quote`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ quote_amount: 3800 });
    assert.equal(quoted.status, 200);
    assert.equal(quoted.body.status, 'quoted');

    const accepted = await request(app)
      .patch(`/api/v1/custom-cakes/${createdCakeId}/accept`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.status, 'accepted');

    const wlAdd = await request(app)
      .post('/api/v1/wishlist/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ product_id: 1 });
    assert.equal(wlAdd.status, 200);
    assert.equal(wlAdd.body.length, 1);

    const barcode = await request(app)
      .get('/api/v1/pos/barcode/890123456001')
      .set('Authorization', `Bearer ${cashierToken}`);
    assert.equal(barcode.status, 200);
    assert.equal(barcode.body.sku, 'SD-001');

    const posSale = await request(app)
      .post('/api/v1/pos/sales')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({ items: [{ product_id: 1, quantity: 1 }], payment_method: 'CASH', amount_paid: 500 });
    assert.equal(posSale.status, 201);
    assert.equal(posSale.body.order_source, 'POS');

    const dash = await request(app)
      .get('/api/v1/analytics/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(dash.status, 200);
    assert.ok(dash.body.total_orders >= 2);
    assert.ok(dash.body.revenue > 0);
  });
});
