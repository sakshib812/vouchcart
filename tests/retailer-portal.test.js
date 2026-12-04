const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');

const testDbPath = path.join(__dirname, '..', 'data', 'test-store.db');
if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

process.env.DB_PATH = testDbPath;
process.env.SESSION_SECRET = 'test-secret-key';
process.env.OWNER_EMAIL = 'owner@vouchcart.test';
process.env.OWNER_PASSWORD = 'TestPassword123!';

const { getDb, closeDb } = require('../server/db');
const inventoryService = require('../server/services/inventory.service');
const app = require('../server/app');

let server;
let baseUrl;

test.before(async () => {
  // Seed test DB
  const db = getDb();
  const bcrypt = require('bcryptjs');
  const hash = await bcrypt.hash(process.env.OWNER_PASSWORD, 10);
  db.prepare("INSERT INTO users (name, email, password_hash, role, is_active) VALUES ('Owner', ?, ?, 'owner', 1)")
    .run(process.env.OWNER_EMAIL, hash);
  const bRes = db.prepare("INSERT INTO brands (name, slug, sort_order, is_active) VALUES ('Apple', 'apple', 1, 1)").run();
  const pRes = db.prepare("INSERT INTO products (product_type, brand_id, name, slug, description, image_path, is_active) VALUES ('mobile', ?, 'iPhone 15', 'apple-iphone-15', 'Test phone', '/images/mobiles/11.jpg', 1)")
    .run(bRes.lastInsertRowid);
  const vRes = db.prepare("INSERT INTO variants (product_id, sku, storage, ram, colour, price, stock_quantity, low_stock_threshold, is_active) VALUES (?, 'APPL-15-1', '128GB', '8GB', 'Black', 0, 0, 3, 1)")
    .run(pRes.lastInsertRowid);
  inventoryService.changeStock(vRes.lastInsertRowid, 1, 'opening', 'Test opening');

  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  closeDb();
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
});

test('1. Logged-out visitor opening /retailer or /api/retailer/* is redirected/denied', async () => {
  const resPage = await fetch(`${baseUrl}/retailer`, { redirect: 'manual' });
  assert.equal(resPage.status, 302);
  assert.ok(resPage.headers.get('location').includes('/retailer/login'));

  const resApi = await fetch(`${baseUrl}/api/retailer/reports/export?type=stock`);
  assert.equal(resApi.status, 401);
});

test('2. Wrong password is rejected and 6th rapid attempt is rate-limited', async () => {
  // Get CSRF token & cookie from login page
  const loginPage = await fetch(`${baseUrl}/retailer/login`);
  const cookie = loginPage.headers.get('set-cookie').split(';')[0];
  const html = await loginPage.text();
  const csrfMatch = html.match(/name="_csrf" value="([^"]+)"/);
  const csrf = csrfMatch[1];

  for (let i = 0; i < 5; i++) {
    const res = await fetch(`${baseUrl}/retailer/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookie },
      body: new URLSearchParams({ _csrf: csrf, email: 'owner@vouchcart.test', password: 'wrong' })
    });
    assert.equal(res.status, 401);
  }

  const res6 = await fetch(`${baseUrl}/retailer/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookie },
    body: new URLSearchParams({ _csrf: csrf, email: 'owner@vouchcart.test', password: 'wrong' })
  });
  assert.equal(res6.status, 429);
});

test('3 & 4. Public /api/products reflects stock changes and out-of-stock state', async () => {
  const res1 = await fetch(`${baseUrl}/api/products`);
  const data1 = await res1.json();
  assert.equal(data1.success, true);
  assert.equal(data1.products[0].stockStatus, 'low_stock');
  assert.equal(data1.products[0].stockLabel, 'Only 1 left');

  const variantId = data1.products[0].variants[0].id;
  inventoryService.setStockQuantity(variantId, 0, 'Test zero stock');

  const res2 = await fetch(`${baseUrl}/api/products`);
  const data2 = await res2.json();
  assert.equal(data2.products[0].stockStatus, 'out_of_stock');
  assert.equal(data2.products[0].stockLabel, 'Out of stock');

  // Restore to 1 for next test
  inventoryService.setStockQuantity(variantId, 1, 'Restore for concurrency test');
});

test('5 & 6. Two simultaneous orders for the last unit: exactly one succeeds, stock never < 0', async () => {
  const prodRes = await fetch(`${baseUrl}/api/products`);
  const prodData = await prodRes.json();
  const variantId = prodData.products[0].variants[0].id;

  const orderBody = JSON.stringify({
    variantId,
    quantity: 1,
    name: 'Test Buyer',
    phone: '9876543210',
    address: '123 MG Road, Pune'
  });

  const [r1, r2] = await Promise.all([
    fetch(`${baseUrl}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: orderBody }),
    fetch(`${baseUrl}/api/orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: orderBody })
  ]);

  const statuses = [r1.status, r2.status].sort();
  assert.deepEqual(statuses, [201, 409]);

  const db = getDb();
  const v = db.prepare('SELECT stock_quantity FROM variants WHERE id = ?').get(variantId);
  assert.equal(v.stock_quantity, 0);

  const sales = db.prepare("SELECT COUNT(*) AS cnt FROM stock_movements WHERE variant_id = ? AND type = 'sale'").get(variantId);
  assert.equal(sales.cnt, 1);
});

test('7 & 8. Cancelling an order restores stock once and matches stock_movements', async () => {
  const db = getDb();
  const order = db.prepare('SELECT id FROM orders LIMIT 1').get();
  const res1 = inventoryService.updateOrderStatus(order.id, 'cancelled', null);
  assert.equal(res1.changed, true);

  // Cancelling again does nothing
  const res2 = inventoryService.updateOrderStatus(order.id, 'cancelled', null);
  assert.equal(res2.changed, false);

  const returns = db.prepare("SELECT COUNT(*) AS cnt FROM stock_movements WHERE order_id = ? AND type = 'cancel_return'").get(order.id);
  assert.equal(returns.cnt, 1);

  const v = db.prepare('SELECT stock_quantity FROM variants LIMIT 1').get();
  assert.equal(v.stock_quantity, 1);
});

test('9 & 10. Public pages load with 200', async () => {
  const home = await fetch(`${baseUrl}/`);
  assert.equal(home.status, 200);
  const mobile = await fetch(`${baseUrl}/mobile`);
  assert.equal(mobile.status, 200);
  const detail = await fetch(`${baseUrl}/mobile/apple-iphone-15`);
  assert.equal(detail.status, 200);
});
