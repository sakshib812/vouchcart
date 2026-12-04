const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db');
const inventoryService = require('../services/inventory.service');
const { requireRetailerAuth, requireOwner, verifyCsrf } = require('../middleware/auth');

const router = express.Router();

// All /api/retailer/* routes require authenticated active user
router.use(requireRetailerAuth);
router.use(verifyCsrf);

// Multer setup for phone image uploads (jpg/png/webp, max 2MB)
const uploadDir = path.join(__dirname, '..', '..', 'public', 'images', 'mobiles', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const extMap = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp'
    };
    const ext = extMap[file.mimetype] || '.jpg';
    cb(null, `phone-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, and WebP images are allowed (max 2 MB).'));
    }
    cb(null, true);
  }
});

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// POST /api/retailer/variants/:id/restock
router.post('/variants/:id/restock', (req, res) => {
  try {
    const variantId = parseInt(req.params.id, 10);
    const qty = parseInt(req.body.quantity, 10);
    const note = String(req.body.note || '').trim() || 'Manual restock';

    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ success: false, message: 'Restock quantity must be a positive number.' });
    }

    const newStock = inventoryService.changeStock(variantId, qty, 'restock', note, req.user.id);
    res.json({ success: true, stock_quantity: newStock });
  } catch (err) {
    console.error('[api/retailer/restock] Error:', err);
    res.status(400).json({ success: false, message: err.message || 'Failed to restock.' });
  }
});

// POST /api/retailer/variants/:id/adjust
router.post('/variants/:id/adjust', (req, res) => {
  try {
    const variantId = parseInt(req.params.id, 10);
    const targetQty = parseInt(req.body.targetQuantity, 10);
    const reason = String(req.body.reason || '').trim();

    if (!Number.isFinite(targetQty) || targetQty < 0) {
      return res.status(400).json({ success: false, message: 'Stock quantity must be 0 or greater.' });
    }
    if (!reason) {
      return res.status(400).json({ success: false, message: 'A reason is required for stock adjustment.' });
    }

    const newStock = inventoryService.setStockQuantity(variantId, targetQty, reason, req.user.id);
    res.json({ success: true, stock_quantity: newStock });
  } catch (err) {
    console.error('[api/retailer/adjust] Error:', err);
    res.status(400).json({ success: false, message: err.message || 'Failed to adjust stock.' });
  }
});

// GET /api/retailer/variants/:id/history
router.get('/variants/:id/history', (req, res) => {
  try {
    const db = getDb();
    const variantId = parseInt(req.params.id, 10);
    const variant = db.prepare(`
      SELECT v.*, p.name AS model_name, b.name AS brand_name
      FROM variants v
      JOIN products p ON p.id = v.product_id
      JOIN brands b ON b.id = p.brand_id
      WHERE v.id = ?
    `).get(variantId);

    if (!variant) {
      return res.status(404).json({ success: false, message: 'Variant not found' });
    }

    const ascMovements = db.prepare(`
      SELECT sm.*, u.name AS user_name, o.order_number
      FROM stock_movements sm
      LEFT JOIN users u ON u.id = sm.created_by
      LEFT JOIN orders o ON o.id = sm.order_id
      WHERE sm.variant_id = ?
      ORDER BY sm.id ASC
    `).all(variantId);

    let running = 0;
    const withBalance = ascMovements.map(m => {
      running += m.quantity_change;
      return { ...m, balance_after: running };
    }).reverse();

    res.json({ success: true, variant, movements: withBalance });
  } catch (err) {
    console.error('[api/retailer/history] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to load stock history.' });
  }
});

// PATCH /api/retailer/variants/:id (JSON or multipart with image)
router.patch('/variants/:id', (req, res, next) => {
  if ((req.get('content-type') || '').includes('multipart/form-data')) {
    return upload.single('image')(req, res, (err) => {
      if (err) return res.status(400).json({ success: false, message: err.message });
      next();
    });
  }
  next();
}, (req, res) => {
  try {
    const variantId = parseInt(req.params.id, 10);
    const price = parseInt(req.body.price, 10);
    const mrp = parseInt(req.body.mrp, 10);
    const storageVal = String(req.body.storage || '').trim();
    const ramVal = String(req.body.ram || '').trim();
    const colourVal = String(req.body.colour || '').trim();
    const threshold = parseInt(req.body.low_stock_threshold, 10);

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ success: false, message: 'Selling price must be greater than 0.' });
    }
    if (!Number.isFinite(mrp) || mrp < price) {
      return res.status(400).json({ success: false, message: 'MRP must be greater than or equal to selling price.' });
    }

    const db = getDb();
    const existing = db.prepare('SELECT id, product_id FROM variants WHERE id = ?').get(variantId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Variant not found.' });
    }

    const tx = db.transaction(() => {
      db.prepare(`
        UPDATE variants
        SET mrp = ?, price = ?, storage = ?, ram = ?, colour = ?, low_stock_threshold = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(mrp, price, storageVal, ramVal, colourVal, Number.isFinite(threshold) && threshold >= 0 ? threshold : 3, variantId);

      if (req.body.model !== undefined || req.body.description !== undefined || req.body.brandId !== undefined || req.body.is_active !== undefined || req.file) {
        const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(existing.product_id);
        if (prod) {
          const nextModel = req.body.model !== undefined ? String(req.body.model).trim() || prod.name : prod.name;
          const nextDesc = req.body.description !== undefined ? String(req.body.description).trim() : prod.description;
          const nextBrandId = req.body.brandId ? parseInt(req.body.brandId, 10) : prod.brand_id;
          const nextImage = req.file ? `/images/mobiles/uploads/${req.file.filename}` : prod.image_path;
          const nextActive = req.body.is_active !== undefined
            ? (req.body.is_active === '1' || req.body.is_active === 'true' || req.body.is_active === true ? 1 : 0)
            : prod.is_active;

          db.prepare(`
            UPDATE products
            SET brand_id = ?, name = ?, description = ?, image_path = ?, is_active = ?, updated_at = datetime('now')
            WHERE id = ?
          `).run(nextBrandId, nextModel, nextDesc, nextImage, nextActive, prod.id);
        }
      }
    });

    tx();
    inventoryService.emitStockUpdate({ variantId });
    res.json({ success: true });
  } catch (err) {
    console.error('[api/retailer/variants PATCH] Error:', err);
    res.status(400).json({ success: false, message: 'Failed to update variant.' });
  }
});

// PATCH /api/retailer/products/:id/toggle
router.patch('/products/:id/toggle', (req, res) => {
  try {
    const db = getDb();
    const prod = db.prepare('SELECT id, is_active FROM products WHERE id = ?').get(req.params.id);
    if (!prod) return res.status(404).json({ success: false, message: 'Product not found' });

    const nextActive = prod.is_active ? 0 : 1;
    db.prepare("UPDATE products SET is_active = ?, updated_at = datetime('now') WHERE id = ?").run(nextActive, prod.id);
    inventoryService.emitStockUpdate({ productId: prod.id, is_active: nextActive });
    res.json({ success: true, is_active: nextActive });
  } catch (err) {
    console.error('[api/retailer/products toggle] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to toggle visibility.' });
  }
});

// DELETE /api/retailer/products/:id (Owner only)
router.delete('/products/:id', requireOwner, (req, res) => {
  try {
    const db = getDb();
    const resDel = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    if (resDel.changes === 0) return res.status(404).json({ success: false, message: 'Product not found' });
    inventoryService.emitStockUpdate({ deletedProductId: req.params.id });
    res.json({ success: true });
  } catch (err) {
    console.error('[api/retailer/products DELETE] Error:', err);
    res.status(400).json({ success: false, message: 'Cannot delete product (it may have existing orders). Hide it instead.' });
  }
});

// POST /api/retailer/products (Add new phone with image upload & variants)
router.post('/products', (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}, (req, res) => {
  try {
    const db = getDb();
    const brandIdInput = req.body.brandId;
    const newBrandName = String(req.body.newBrandName || '').trim();
    const modelName = String(req.body.model || '').trim();
    const description = String(req.body.description || '').trim();
    const is5G = req.body.is5G === 'true' || req.body.is5G === '1' || req.body.is5G === 'on';

    if (!modelName) {
      return res.status(400).json({ success: false, message: 'Model name is required.' });
    }

    let variants = [];
    try {
      variants = JSON.parse(req.body.variants || '[]');
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid variants data.' });
    }
    if (!Array.isArray(variants) || variants.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one variant is required.' });
    }

    const imagePath = req.file
      ? `/images/mobiles/uploads/${req.file.filename}`
      : '/images/mobiles/11.jpg';

    const tx = db.transaction(() => {
      let brandId = parseInt(brandIdInput, 10);
      let brandName = '';

      if (newBrandName) {
        const existingBrand = db.prepare('SELECT id, name FROM brands WHERE LOWER(name) = LOWER(?)').get(newBrandName);
        if (existingBrand) {
          brandId = existingBrand.id;
          brandName = existingBrand.name;
        } else {
          const bRes = db.prepare('INSERT INTO brands (name, slug, sort_order, is_active) VALUES (?, ?, 50, 1)')
            .run(newBrandName, slugify(newBrandName));
          brandId = bRes.lastInsertRowid;
          brandName = newBrandName;
        }
      } else {
        const b = db.prepare('SELECT id, name FROM brands WHERE id = ?').get(brandId);
        if (!b) throw new Error('Selected brand not found.');
        brandName = b.name;
      }

      const baseSlug = slugify(`${brandName}-${modelName}`);
      let slug = baseSlug;
      let suffix = 1;
      while (db.prepare('SELECT id FROM products WHERE slug = ?').get(slug)) {
        slug = `${baseSlug}-${suffix++}`;
      }

      const prodRes = db.prepare(`
        INSERT INTO products (product_type, brand_id, name, slug, description, specs_json, image_path, is_active)
        VALUES ('mobile', ?, ?, ?, ?, ?, ?, 1)
      `).run(brandId, modelName, slug, description, JSON.stringify({ is5G }), imagePath);

      const productId = prodRes.lastInsertRowid;

      variants.forEach((v, idx) => {
        const storageVal = String(v.storage || '128GB').trim();
        const ramVal = String(v.ram || '8GB').trim();
        const colourVal = String(v.colour || 'Standard').trim();
        const price = Math.max(0, parseInt(v.price, 10) || 0);
        const openingStock = Math.max(0, parseInt(v.openingStock, 10) || 0);
        const threshold = Math.max(0, parseInt(v.lowStockThreshold, 10) || 3);
        const sku = `${slugify(brandName).toUpperCase().slice(0, 4)}-${productId}-${idx + 1}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

        const varRes = db.prepare(`
          INSERT INTO variants (product_id, sku, storage, ram, colour, price, stock_quantity, low_stock_threshold, is_active)
          VALUES (?, ?, ?, ?, ?, ?, 0, ?, 1)
        `).run(productId, sku, storageVal, ramVal, colourVal, price, threshold);

        if (openingStock > 0) {
          inventoryService.applyStockChange(db, {
            variantId: varRes.lastInsertRowid,
            delta: openingStock,
            type: 'opening',
            note: 'Opening stock on product creation',
            userId: req.user.id
          });
        }
      });

      return { productId, slug };
    });

    const created = tx();
    inventoryService.emitStockUpdate({ productId: created.productId });
    res.status(201).json({ success: true, ...created });
  } catch (err) {
    console.error('[api/retailer/products POST] Error:', err);
    res.status(400).json({ success: false, message: err.message || 'Failed to add phone.' });
  }
});

// PATCH /api/retailer/orders/:id
router.patch('/orders/:id', (req, res) => {
  try {
    const orderId = parseInt(req.params.id, 10);
    const { status, payment_status, notes } = req.body;
    const db = getDb();

    if (status) {
      inventoryService.updateOrderStatus(orderId, status, req.user.id);
    }

    if (payment_status && ['unpaid', 'paid', 'refunded'].includes(payment_status)) {
      db.prepare("UPDATE orders SET payment_status = ?, updated_at = datetime('now') WHERE id = ?")
        .run(payment_status, orderId);
    }

    if (typeof notes === 'string') {
      db.prepare("UPDATE orders SET notes = ?, updated_at = datetime('now') WHERE id = ?")
        .run(notes.trim(), orderId);
    }

    res.json({ success: true });
  } catch (err) {
    console.error('[api/retailer/orders PATCH] Error:', err);
    res.status(400).json({ success: false, message: err.message || 'Failed to update order.' });
  }
});

// GET /api/retailer/reports/export
router.get('/reports/export', (req, res) => {
  try {
    const db = getDb();
    const type = req.query.type || 'stock';
    const fromDate = req.query.from || '';
    const toDate = req.query.to || '';

    let dateWhere = "AND o.status != 'cancelled'";
    const params = [];
    if (fromDate) {
      dateWhere += ' AND date(o.created_at) >= ?';
      params.push(fromDate);
    }
    if (toDate) {
      dateWhere += ' AND date(o.created_at) <= ?';
      params.push(toDate);
    }

    const escapeCsv = (val) => {
      const s = String(val ?? '');
      if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    let rows = [];
    let headers = [];
    let filename = 'report.csv';

    if (type === 'brand') {
      filename = 'sales-by-brand.csv';
      headers = ['Brand', 'Units Sold', 'Revenue (INR)'];
      const data = db.prepare(`
        SELECT b.name AS brand_name,
               COALESCE(SUM(oi.quantity), 0) AS units_sold,
               COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS revenue
        FROM brands b
        LEFT JOIN products p ON p.brand_id = b.id
        LEFT JOIN variants v ON v.product_id = p.id
        LEFT JOIN order_items oi ON oi.variant_id = v.id
        LEFT JOIN orders o ON o.id = oi.order_id ${dateWhere}
        WHERE b.is_active = 1
        GROUP BY b.id
        ORDER BY units_sold DESC, b.name ASC
      `).all(...params);
      rows = data.map(r => [r.brand_name, r.units_sold, r.revenue]);
    } else if (type === 'model') {
      filename = 'sales-by-model.csv';
      headers = ['Brand', 'Model', 'Units Sold', 'Revenue (INR)'];
      const data = db.prepare(`
        SELECT b.name AS brand_name, p.name AS model_name,
               COALESCE(SUM(oi.quantity), 0) AS units_sold,
               COALESCE(SUM(oi.quantity * oi.unit_price), 0) AS revenue
        FROM products p
        JOIN brands b ON b.id = p.brand_id
        JOIN variants v ON v.product_id = p.id
        LEFT JOIN order_items oi ON oi.variant_id = v.id
        LEFT JOIN orders o ON o.id = oi.order_id ${dateWhere}
        WHERE p.product_type = 'mobile'
        GROUP BY p.id
        ORDER BY units_sold DESC, b.name ASC, p.name ASC
      `).all(...params);
      rows = data.map(r => [r.brand_name, r.model_name, r.units_sold, r.revenue]);
    } else {
      filename = 'current-stock.csv';
      headers = ['Brand', 'Model', 'SKU', 'Storage', 'RAM', 'Colour', 'Price (INR)', 'Remaining Stock', 'Low Stock Threshold'];
      const data = db.prepare(`
        SELECT b.name AS brand_name, p.name AS model_name, v.sku, v.storage, v.ram, v.colour,
               v.price, v.stock_quantity, v.low_stock_threshold
        FROM variants v
        JOIN products p ON p.id = v.product_id
        JOIN brands b ON b.id = p.brand_id
        WHERE p.product_type = 'mobile'
        ORDER BY b.sort_order ASC, p.name ASC, v.id ASC
      `).all();
      rows = data.map(r => [r.brand_name, r.model_name, r.sku, r.storage, r.ram, r.colour, r.price, r.stock_quantity, r.low_stock_threshold]);
    }

    const csvContent = '\uFEFF' + [headers, ...rows].map(r => r.map(escapeCsv).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (err) {
    console.error('[api/retailer/reports/export] Error:', err);
    res.status(500).send('Failed to export CSV');
  }
});

// Owner-only user management endpoints
router.post('/users', requireOwner, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = req.body.role === 'owner' ? 'owner' : 'staff';

    if (!name || !email || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Name, valid email, and password (min 6 chars) are required.' });
    }

    const db = getDb();
    const hash = await bcrypt.hash(password, 12);
    db.prepare(`
      INSERT INTO users (name, email, password_hash, role, is_active)
      VALUES (?, ?, ?, ?, 1)
    `).run(name, email, hash, role);

    res.status(201).json({ success: true });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ success: false, message: 'A user with this email already exists.' });
    }
    res.status(500).json({ success: false, message: 'Failed to create user.' });
  }
});

router.patch('/users/:id/toggle', requireOwner, (req, res) => {
  const userId = parseInt(req.params.id, 10);
  if (userId === req.user.id) {
    return res.status(400).json({ success: false, message: 'You cannot disable your own account.' });
  }
  const db = getDb();
  const u = db.prepare('SELECT id, is_active FROM users WHERE id = ?').get(userId);
  if (!u) return res.status(404).json({ success: false, message: 'User not found' });
  const nextActive = u.is_active ? 0 : 1;
  db.prepare("UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?").run(nextActive, userId);
  res.json({ success: true, is_active: nextActive });
});

router.post('/users/:id/reset-password', requireOwner, async (req, res) => {
  const userId = parseInt(req.params.id, 10);
  const password = String(req.body.password || '');
  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
  }
  const db = getDb();
  const hash = await bcrypt.hash(password, 12);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hash, userId);
  res.json({ success: true });
});

module.exports = router;
