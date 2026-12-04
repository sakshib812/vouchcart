const crypto = require('crypto');
const { getDb } = require('../db');

// In-memory sliding window rate limiter
function createRateLimiter({ windowMs, max, keyFn, message }) {
  const hits = new Map();

  return function rateLimit(req, res, next) {
    const now = Date.now();
    const key = keyFn(req);
    const entry = hits.get(key) || [];
    const recent = entry.filter(ts => now - ts < windowMs);

    if (recent.length >= max) {
      hits.set(key, recent);
      if (req.path.startsWith('/api/') || req.accepts('json') === 'json') {
        return res.status(429).json({ success: false, message });
      }
      return res.status(429).render('retailer/login', {
        layout: 'layouts/retailer',
        pageTitle: 'Retailer Login',
        error: message,
        email: req.body?.email || '',
        csrfToken: req.session?.csrfToken || ''
      });
    }

    recent.push(now);
    hits.set(key, recent);
    return next();
  };
}

const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  keyFn: (req) => `${req.ip || 'unknown'}:${String(req.body?.email || '').trim().toLowerCase()}`,
  message: 'Too many login attempts. Please try again in 15 minutes.'
});

const orderRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  keyFn: (req) => `order:${req.ip || 'unknown'}`,
  message: 'Too many order requests. Please wait a few minutes and try again.'
});

function ensureCsrfToken(req, res, next) {
  if (req.session) {
    if (!req.session.csrfToken) {
      req.session.csrfToken = crypto.randomBytes(24).toString('hex');
    }
    res.locals.csrfToken = req.session.csrfToken;
  } else {
    res.locals.csrfToken = '';
  }
  next();
}

function verifyCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }
  const token = req.body?._csrf || req.get('x-csrf-token');
  if (!req.session || !req.session.csrfToken || !token || token !== req.session.csrfToken) {
    if (req.path.startsWith('/api/') || req.xhr || (req.get('accept') || '').includes('application/json')) {
      return res.status(403).json({ success: false, message: 'Invalid or missing CSRF token. Please refresh the page.' });
    }
    return res.status(403).send('Invalid or missing CSRF token. Please go back and refresh.');
  }
  return next();
}

function requireRetailerAuth(req, res, next) {
  const userId = req.session && req.session.userId;
  if (!userId) {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    return res.redirect('/retailer/login');
  }

  const db = getDb();
  const user = db.prepare('SELECT id, name, email, role, is_active FROM users WHERE id = ?').get(userId);
  if (!user || !user.is_active) {
    req.session.destroy(() => {});
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(401).json({ success: false, message: 'Account inactive or not found' });
    }
    return res.redirect('/retailer/login');
  }

  req.user = user;
  res.locals.currentUser = user;
  res.locals.newOrdersCount = db.prepare("SELECT COUNT(*) AS cnt FROM orders WHERE status = 'new'").get().cnt;
  return next();
}

function requireOwner(req, res, next) {
  if (!req.user || req.user.role !== 'owner') {
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(403).json({ success: false, message: 'Owner access required' });
    }
    return res.status(403).send('Forbidden: Owner access required.');
  }
  return next();
}

module.exports = {
  loginRateLimiter,
  orderRateLimiter,
  ensureCsrfToken,
  verifyCsrf,
  requireRetailerAuth,
  requireOwner
};
