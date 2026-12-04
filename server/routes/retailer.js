const express = require('express');
const bcrypt = require('bcryptjs');
const { getDb } = require('../db');
const {
  loginRateLimiter,
  verifyCsrf,
  requireRetailerAuth,
  requireOwner
} = require('../middleware/auth');

const router = express.Router();

// GET /retailer/login
router.get('/login', (req, res) => {
  if (req.session && req.session.userId) {
    return res.redirect('/retailer');
  }
  res.render('retailer/login', {
    layout: 'layouts/retailer',
    pageTitle: 'Retailer Login',
    error: null,
    email: ''
  });
});

// POST /retailer/login
router.post('/login', loginRateLimiter, verifyCsrf, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).render('retailer/login', {
        layout: 'layouts/retailer',
        pageTitle: 'Retailer Login',
        error: 'Invalid email or password',
        email
      });
    }

    const db = getDb();
    const user = db.prepare('SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = ?').get(email);

    if (!user || !user.is_active) {
      return res.status(401).render('retailer/login', {
        layout: 'layouts/retailer',
        pageTitle: 'Retailer Login',
        error: 'Invalid email or password',
        email
      });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).render('retailer/login', {
        layout: 'layouts/retailer',
        pageTitle: 'Retailer Login',
        error: 'Invalid email or password',
        email
      });
    }

    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).render('retailer/login', {
          layout: 'layouts/retailer',
          pageTitle: 'Retailer Login',
          error: 'Unable to start session. Please try again.',
          email
        });
      }
      req.session.userId = user.id;
      req.session.userRole = user.role;
      return res.redirect('/retailer');
    });
  } catch (err) {
    console.error('[retailer/login] Error:', err);
    return res.status(500).render('retailer/login', {
      layout: 'layouts/retailer',
      pageTitle: 'Retailer Login',
      error: 'An error occurred. Please try again.',
      email: req.body?.email || ''
    });
  }
});

// POST /retailer/logout
router.post('/logout', verifyCsrf, (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('vouchcart.sid');
    res.redirect('/retailer/login');
  });
});

// All routes below require authenticated active user
router.use(requireRetailerAuth);

// GET /retailer (Dashboard)
router.get('/', (req, res) => {
  const db = getDb();

  const stats = db.prepare(`
    SELECT
      COALESCE(SUM(v.stock_quantity), 0) AS totalStock,
      COUNT(DISTINCT CASE WHEN p.is_active = 1 THEN p.id END) AS modelsListed,
      SUM(CASE WHEN v.stock_quantity = 0 AND v.is_active = 1 AND p.is_active = 1 THEN 1 ELSE 0 END) AS outOfStockVariants,
      SUM(CASE WHEN v.stock_quantity > 0 AND v.stock_quantity <= v.low_stock_threshold AND v.is_active = 1 AND p.is_active = 1 THEN 1 ELSE 0 END) AS lowStockVariants
    FROM variants v
    JOIN products p ON p.id = v.product_id
    WHERE p.product_type = 'mobile'
  `).get();

  const soldToday = db.prepare(`
    SELECT COALESCE(SUM(oi.quantity), 0) AS cnt
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE o.status != 'cancelled' AND date(o.created_at) = date('now')
  `).get().cnt;

  const soldThisMonth = db.prepare(`
    SELECT COALESCE(SUM(oi.quantity), 0) AS cnt
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE o.status != 'cancelled' AND strftime('%Y-%m', o.created_at) = strftime('%Y-%m', 'now')
  `).get().cnt;

  const newOrdersWaiting = db.prepare(`
    SELECT COUNT(*) AS cnt FROM orders WHERE status = 'new'
  `).get().cnt;

  const lowStockRows = db.prepare(`
    SELECT v.id AS variant_id, v.sku, v.storage, v.ram, v.colour, v.stock_quantity, v.low_stock_threshold,
           p.name AS model_name, p.image_path, b.name AS brand_name
    FROM variants v
    JOIN products p ON p.id = v.product_id
    JOIN brands b ON b.id = p.brand_id
    WHERE p.product_type = 'mobile' AND p.is_active = 1 AND v.is_active = 1
      AND v.stock_quantity <= v.low_stock_threshold
    ORDER BY v.stock_quantity ASC, b.sort_order ASC, p.name ASC
    LIMIT 6
  `).all();

  const recentOrders = db.prepare(`
    SELECT o.id, o.order_number, o.total_amount, o.status, c.name AS customer_name
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    ORDER BY o.id DESC
    LIMIT 5
  `).all();

  const brandWise = db.prepare(`
    SELECT b.name AS brand_name,
           COALESCE(SUM(v.stock_quantity), 0) AS remaining,
           COALESCE((
             SELECT SUM(-sm.quantity_change)
             FROM stock_movements sm
             JOIN variants v2 ON v2.id = sm.variant_id
             JOIN products p2 ON p2.id = v2.product_id
             WHERE p2.brand_id = b.id AND sm.type = 'sale'
           ), 0) - COALESCE((
             SELECT SUM(sm.quantity_change)
             FROM stock_movements sm
             JOIN variants v2 ON v2.id = sm.variant_id
             JOIN products p2 ON p2.id = v2.product_id
             WHERE p2.brand_id = b.id AND sm.type = 'cancel_return'
           ), 0) AS sold
    FROM brands b
    LEFT JOIN products p ON p.brand_id = b.id AND p.product_type = 'mobile'
    LEFT JOIN variants v ON v.product_id = p.id
    WHERE b.is_active = 1
    GROUP BY b.id
    ORDER BY b.sort_order ASC, b.name ASC
  `).all();

  res.render('retailer/dashboard', {
    layout: 'layouts/retailer',
    pageTitle: 'Dashboard',
    stats: {
      totalStock: stats.totalStock || 0,
      modelsListed: stats.modelsListed || 0,
      soldToday: soldToday || 0,
      soldThisMonth: soldThisMonth || 0,
      outOfStockVariants: stats.outOfStockVariants || 0,
      lowStockVariants: stats.lowStockVariants || 0,
      newOrdersWaiting: newOrdersWaiting || 0
    },
    lowStockRows,
    brandWise,
    recentOrders
  });
});

// GET /retailer/inventory
router.get('/inventory', (req, res) => {
  const db = getDb();
  const brands = db.prepare('SELECT id, name FROM brands WHERE is_active = 1 ORDER BY sort_order ASC, name ASC').all();
  const variants = db.prepare(`
    SELECT v.*, p.name AS model_name, p.slug AS product_slug, p.description AS product_description, p.image_path, p.is_active AS product_active,
           b.id AS brand_id, b.name AS brand_name,
           COALESCE((
             SELECT SUM(CASE WHEN sm.type = 'sale' THEN -sm.quantity_change WHEN sm.type = 'cancel_return' THEN -sm.quantity_change ELSE 0 END)
             FROM stock_movements sm WHERE sm.variant_id = v.id
           ), 0) AS sold_count
    FROM variants v
    JOIN products p ON p.id = v.product_id
    JOIN brands b ON b.id = p.brand_id
    WHERE p.product_type = 'mobile'
    ORDER BY b.sort_order ASC, p.name ASC, v.id ASC
  `).all();

  res.render('retailer/inventory', {
    layout: 'layouts/retailer',
    pageTitle: 'Inventory',
    brands,
    variants
  });
});

// GET /retailer/inventory/variant/:id/history
router.get('/inventory/variant/:id/history', (req, res) => {
  const db = getDb();
  const variant = db.prepare(`
    SELECT v.*, p.name AS model_name, b.name AS brand_name
    FROM variants v
    JOIN products p ON p.id = v.product_id
    JOIN brands b ON b.id = p.brand_id
    WHERE v.id = ?
  `).get(req.params.id);

  if (!variant) {
    return res.status(404).send('Variant not found');
  }

  const movements = db.prepare(`
    SELECT sm.*, u.name AS user_name, o.order_number
    FROM stock_movements sm
    LEFT JOIN users u ON u.id = sm.created_by
    LEFT JOIN orders o ON o.id = sm.order_id
    WHERE sm.variant_id = ?
    ORDER BY sm.id DESC
  `).all(variant.id);

  res.render('retailer/stock-history', {
    layout: 'layouts/retailer',
    pageTitle: `Stock History - ${variant.brand_name} ${variant.model_name}`,
    variant,
    movements
  });
});

// GET /retailer/orders
router.get('/orders', (req, res) => {
  const db = getDb();
  const statusFilter = req.query.status || '';
  const dateFilter = req.query.date || '';

  let where = 'WHERE 1=1';
  const params = [];
  if (statusFilter) {
    where += ' AND o.status = ?';
    params.push(statusFilter);
  }
  if (dateFilter) {
    where += ' AND date(o.created_at) = ?';
    params.push(dateFilter);
  }

  const orders = db.prepare(`
    SELECT o.*, c.name AS customer_name, c.phone AS customer_phone,
           (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS item_count
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    ${where}
    ORDER BY o.id DESC
  `).all(...params);

  res.render('retailer/orders', {
    layout: 'layouts/retailer',
    pageTitle: 'Orders',
    orders,
    statusFilter,
    dateFilter
  });
});

// GET /retailer/orders/:id
router.get('/orders/:id', (req, res) => {
  const db = getDb();
  const order = db.prepare(`
    SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email, c.address AS customer_address
    FROM orders o
    JOIN customers c ON c.id = o.customer_id
    WHERE o.id = ?
  `).get(req.params.id);

  if (!order) {
    return res.status(404).send('Order not found');
  }

  const items = db.prepare(`
    SELECT oi.*, v.sku, v.storage, v.ram, v.colour, p.name AS model_name, b.name AS brand_name
    FROM order_items oi
    JOIN variants v ON v.id = oi.variant_id
    JOIN products p ON p.id = v.product_id
    JOIN brands b ON b.id = p.brand_id
    WHERE oi.order_id = ?
  `).all(order.id);

  res.render('retailer/order-detail', {
    layout: 'layouts/retailer',
    pageTitle: `Order ${order.order_number}`,
    order,
    items
  });
});

// GET /retailer/reports
router.get('/reports', (req, res) => {
  const db = getDb();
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

  const salesByBrand = db.prepare(`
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

  const salesByModel = db.prepare(`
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

  const currentStock = db.prepare(`
    SELECT b.name AS brand_name, p.name AS model_name, v.sku, v.storage, v.ram, v.colour,
           v.price, v.stock_quantity, v.low_stock_threshold
    FROM variants v
    JOIN products p ON p.id = v.product_id
    JOIN brands b ON b.id = p.brand_id
    WHERE p.product_type = 'mobile'
    ORDER BY b.sort_order ASC, p.name ASC, v.id ASC
  `).all();

  res.render('retailer/reports', {
    layout: 'layouts/retailer',
    pageTitle: 'Reports',
    fromDate,
    toDate,
    salesByBrand,
    salesByModel,
    currentStock
  });
});

// GET /retailer/users (Owner only)
router.get('/users', requireOwner, (req, res) => {
  const db = getDb();
  const users = db.prepare('SELECT id, name, email, role, is_active, created_at FROM users ORDER BY id ASC').all();

  res.render('retailer/users', {
    layout: 'layouts/retailer',
    pageTitle: 'Staff & Users',
    users
  });
});

module.exports = router;
