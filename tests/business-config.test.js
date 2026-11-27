/**
 * Vouchcart - Business Config Tests
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const business = require('../data/business.json');

test('business.json contains Vouchcart configuration', () => {
  assert.equal(business.brandName, 'Vouchcart');
  assert.equal(business.legalName, 'Vouchcart');
  assert.equal(business.contactPerson.name, 'Preet Choudhary');
  assert.equal(business.contactPerson.role, 'Chief Executive Officer');
  assert.equal(business.phone.display, '+91 9324139662');
  assert.equal(business.phone.tel, '+919324139662');
  assert.equal(business.email, 'Preet.c@vouchcart.in');
  assert.equal(business.address.line1, 'Plot-14, Vagish Colony');
  assert.equal(business.address.city, 'Hanumangarh');
  assert.equal(business.address.state, 'Rajasthan');
  assert.equal(business.address.postalCode, '335512');
  assert.ok(Array.isArray(business.dealsIn));
  assert.ok(business.dealsIn.includes('Smartphones'));
  assert.ok(business.dealsIn.includes('Digital gift cards'));
});

test('unprovided fields remain empty and are not fabricated', () => {
  assert.equal(business.legal.gst, '');
  assert.equal(business.legal.registration, '');
  assert.deepEqual(business.social, {});
});
