/**
 * Vouchcart - Route, Catalog & Enquiry Verification Tests
 */

process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server/app');

let server;
let baseUrl;

test.before((t, done) => {
  server = http.createServer(app);
  server.listen(0, () => {
    const port = server.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
    done();
  });
});

test.after((t, done) => {
  server.close(done);
});

async function fetchRoute(routePath) {
  const res = await fetch(`${baseUrl}${routePath}`);
  const text = await res.text();
  return { status: res.status, headers: res.headers, text };
}

test('GET /api/health returns 200 OK for Vouchcart Core', async () => {
  const { status, text } = await fetchRoute('/api/health');
  assert.equal(status, 200);
  const data = JSON.parse(text);
  assert.equal(data.status, 'ok');
  assert.equal(data.service, 'Vouchcart Core');
});

test('GET / renders home page with status 200 and Vouchcart branding', async () => {
  const { status, text, headers } = await fetchRoute('/');
  assert.equal(status, 200);
  assert.ok(text.includes('Vouchcart'));
  assert.ok(text.includes('vc-animatic-stage'));
  assert.ok(text.includes('Top Mobile Brand Phones'));
  assert.ok((text.match(/class="vc-phone-card/g) || []).length >= 10);
  assert.ok(text.includes('/mobile?brand=Apple'));
  assert.ok(!text.includes('Balaji Mobile'));
  assert.ok(!text.includes('श्री Bala Ji'));
  assert.ok(text.includes('Preet Choudhary'));
  assert.ok(text.includes('Preet.c@vouchcart.in'));
  assert.ok(text.includes('9324139662'));
  assert.ok(text.includes('Hanumangarh'));
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
});

test('Every navigation route returns 200 OK (no 404s)', async () => {
  const navRoutes = [
    '/',
    '/brands',
    '/services',
    '/mobile',
    '/utilities',
    '/gift-cards',
    '/contact',
    '/faq'
  ];

  for (const route of navRoutes) {
    const { status, text } = await fetchRoute(route);
    assert.equal(status, 200, `Route ${route} returned status ${status}`);
    assert.ok(text.includes('Vouchcart'), `Route ${route} missing Vouchcart brand`);
    assert.ok(!text.includes('Page Not Found'), `Route ${route} rendered 404`);
  }
});

test('Every footer policy & quick link returns 200 OK', async () => {
  const footerRoutes = [
    '/privacy-policy',
    '/refund-policy',
    '/terms'
  ];

  for (const route of footerRoutes) {
    const { status, text } = await fetchRoute(route);
    assert.equal(status, 200, `Route ${route} returned status ${status}`);
    assert.ok(text.includes('Vouchcart'), `Route ${route} missing Vouchcart brand`);
  }
});

test('Non-existent route renders branded 404 page with status 404', async () => {
  const { status, text } = await fetchRoute('/non-existent-page-test');
  assert.equal(status, 404);
  assert.ok(text.includes('Page Not Found'));
  assert.ok(text.includes('Vouchcart'));
});

test('GET /mobile renders SS Mobile-style catalog with provided phone list and no prices or wishlist', async () => {
  const { status, text } = await fetchRoute('/mobile');
  assert.equal(status, 200);
  assert.ok(text.includes('iPhone 16 Pro'));
  assert.ok(text.includes('Galaxy S24'));
  assert.ok(text.includes('Nord CE 3 5G'));
  assert.ok(text.includes('Oppo Reno10 Pro+ 5G'));
  assert.ok(text.includes('Realme P4x 5G'));
  assert.ok(text.includes('Redmi Note 12 Pro+ 5G'));
  assert.ok(text.includes('Vivo V27 Pro'));
  assert.ok(text.includes('/images/mobiles/'));
  assert.ok(!text.includes('Wishlist'));
  assert.ok(!text.includes('priceDisplay'));
  assert.ok(text.includes('data-brand-filter="Apple"'));
  assert.ok(text.includes('data-brand-filter="Samsung"'));
});

test('GET /gift-cards renders vertical sidebar categories and brand grid', async () => {
  const { status, text } = await fetchRoute('/gift-cards');
  assert.equal(status, 200);
  assert.ok(text.includes('vc-gc-sidebar'));
  assert.ok(text.includes('aria-orientation="vertical"'));
  assert.ok(text.includes('Amazon Pay Gift Card'));
  assert.ok(text.includes('Flipkart'));
});

test('GET /gift-cards/:slug renders gift card detail page with enquiry CTA', async () => {
  const { status, text } = await fetchRoute('/gift-cards/amazon-pay');
  assert.equal(status, 200);
  assert.ok(text.includes('Amazon Pay'));
  assert.ok(text.includes('Enquire for This Card'));
  assert.ok(text.includes('amount-chips-group'));
});

test('POST /api/enquiries validates input and creates VC tracking reference', async () => {
  const res1 = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: '', customerPhone: '9417024178' })
  });
  assert.equal(res1.status, 400);

  const res2 = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ customerName: 'Tester', customerPhone: '123' })
  });
  assert.equal(res2.status, 400);

  const res3 = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'mobile',
      customerName: 'Aarav Sharma',
      customerPhone: '9876543210',
      itemTitle: 'iPhone 16 Pro',
      brand: 'Apple',
      variant: '128GB'
    })
  });
  assert.equal(res3.status, 201);
  const data3 = await res3.json();
  assert.equal(data3.success, true);
  assert.ok(data3.reference.startsWith('VC-MOB-'));

  const res4 = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'voucher',
      customerName: 'Neha Verma',
      customerPhone: '9876543211',
      itemTitle: 'Amazon Pay Gift Card',
      denomination: '1000'
    })
  });
  assert.equal(res4.status, 201);
  const data4 = await res4.json();
  assert.equal(data4.success, true);
  assert.ok(data4.reference.startsWith('VC-GC-'));
});
