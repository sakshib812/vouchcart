const express = require('express');
const { getDb } = require('../db');
const inventoryService = require('../services/inventory.service');
const { orderRateLimiter } = require('../middleware/auth');

const router = express.Router();

function formatProductRow(product, variants) {
  let specs = {};
  try {
    specs = product.specs_json ? JSON.parse(product.specs_json) : {};
  } catch {
    specs = {};
  }

  const totalStock = variants.reduce((sum, v) => sum + (v.stock_quantity || 0), 0);
  const minThreshold = variants.length > 0
    ? Math.min(...variants.map(v => v.low_stock_threshold ?? 3))
    : 3;

  let stockStatus = 'in_stock';
  let stockLabel = 'In stock';
  if (totalStock <= 0) {
    stockStatus = 'out_of_stock';
    stockLabel = 'Out of stock';
  } else if (totalStock <= minThreshold) {
    stockStatus = 'low_stock';
    stockLabel = `Only ${totalStock} left`;
  }

  const formattedVariants = variants.map(v => {
    const mrp = v.mrp || 0;
    const price = v.price || 0;
    const discountPercent = (mrp > price && price > 0) ? Math.round(((mrp - price) / mrp) * 100) : null;
    return {
      id: v.id,
      sku: v.sku,
      storage: v.storage,
      ram: v.ram,
      colour: v.colour,
      mrp,
      price,
      discountPercent,
      stock_quantity: v.stock_quantity,
      low_stock_threshold: v.low_stock_threshold
    };
  });

  const primaryVariant = formattedVariants[0] || { mrp: 0, price: 0, discountPercent: null };

  return {
    id: product.id,
    slug: product.slug,
    brand: product.brand_name,
    brandSlug: product.brand_slug,
    model: product.name,
    description: product.description,
    is5G: Boolean(specs.is5G),
    image: product.image_path || '/images/mobiles/11.jpg',
    totalStock,
    stockStatus,
    stockLabel,
    displayPrice: primaryVariant.price,
    displayMrp: primaryVariant.mrp,
    displayDiscountPercent: primaryVariant.discountPercent,
    variants: formattedVariants
  };
}

// GET /api/products
router.get('/products', (req, res) => {
  try {
    const db = getDb();
    const products = db.prepare(`
      SELECT p.*, b.name AS brand_name, b.slug AS brand_slug, b.sort_order
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      WHERE p.product_type = 'mobile' AND p.is_active = 1 AND b.is_active = 1
      ORDER BY b.sort_order ASC, p.name ASC
    `).all();

    const variantsStmt = db.prepare(`
      SELECT * FROM variants WHERE product_id = ? AND is_active = 1 ORDER BY id ASC
    `);

    const data = products.map(p => formatProductRow(p, variantsStmt.all(p.id)));
    res.json({ success: true, products: data });
  } catch (err) {
    console.error('[api/products] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to load products' });
  }
});

// GET /api/products/:slug
router.get('/products/:slug', (req, res) => {
  try {
    const db = getDb();
    const product = db.prepare(`
      SELECT p.*, b.name AS brand_name, b.slug AS brand_slug
      FROM products p
      JOIN brands b ON b.id = p.brand_id
      WHERE p.slug = ? AND p.product_type = 'mobile' AND p.is_active = 1 AND b.is_active = 1
    `).get(req.params.slug);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const variants = db.prepare(`
      SELECT * FROM variants WHERE product_id = ? AND is_active = 1 ORDER BY id ASC
    `).all(product.id);

    res.json({ success: true, product: formatProductRow(product, variants) });
  } catch (err) {
    console.error('[api/products/:slug] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to load product' });
  }
});

// GET /api/events (Server-Sent Events for live stock updates)
router.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: 'connected', timestamp: Date.now() })}\n\n`);

  const onUpdate = (payload) => {
    res.write(`event: stock_update\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  inventoryService.stockEvents.on('stock_update', onUpdate);

  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    inventoryService.stockEvents.off('stock_update', onUpdate);
  });
});

// POST /api/orders (Public Buy Now flow - pay_at_shop)
router.post('/orders', orderRateLimiter, (req, res) => {
  try {
    // Honeypot spam check
    if (req.body.website && String(req.body.website).trim() !== '') {
      return res.status(200).json({ success: true, orderNumber: 'ORD-RECEIVED' });
    }

    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').replace(/\D/g, '');
    const email = String(req.body.email || '').trim();
    const address = String(req.body.address || '').trim();
    const notes = String(req.body.notes || '').trim();
    const variantId = parseInt(req.body.variantId, 10);
    const quantity = parseInt(req.body.quantity, 10);

    if (!name || name.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter your full name.' });
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (!address || address.length < 5) {
      return res.status(400).json({ success: false, message: 'Please enter your delivery address.' });
    }
    if (!Number.isFinite(variantId) || !Number.isFinite(quantity) || quantity < 1) {
      return res.status(400).json({ success: false, message: 'Please select a valid variant and quantity.' });
    }

    const result = inventoryService.createOrder({
      customer: { name, phone, email, address },
      items: [{ variantId, quantity }],
      notes,
      paymentMode: 'pay_at_shop'
    });

    return res.status(201).json({
      success: true,
      orderNumber: result.orderNumber,
      totalAmount: result.totalAmount,
      message: `Order ${result.orderNumber} placed successfully! Pay at shop / on delivery.`
    });
  } catch (err) {
    if (err.code === 'INSUFFICIENT_STOCK') {
      const msg = err.available > 0
        ? `Only ${err.available} left in stock.`
        : 'Sorry, this phone just went out of stock.';
      return res.status(409).json({
        success: false,
        code: 'INSUFFICIENT_STOCK',
        available: err.available ?? 0,
        message: msg
      });
    }
    if (err.code === 'VARIANT_UNAVAILABLE' || err.code === 'VARIANT_NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Selected phone variant is no longer available.' });
    }
    console.error('[api/orders] Error:', err);
    return res.status(500).json({ success: false, message: 'Unable to place order right now. Please try again.' });
  }
});

module.exports = router;
