/**
 * Vouchcart - Express Application Initialization
 */

require('dotenv').config();
const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const helmet = require('helmet');
const { getDb } = require('./db');
const SQLiteSessionStore = require('./db/session-store');
const { ensureCsrfToken } = require('./middleware/auth');
const apiPublicRoutes = require('./routes/api.public');
const apiRetailerRoutes = require('./routes/api.retailer');
const retailerRoutes = require('./routes/retailer');
const businessConfig = require('../data/business.json');
const phonesData = require('../data/phones.json');
const servicesData = require('../data/services.json');
const vouchersData = require('../data/vouchers.json');
const giftCardsData = require('../data/giftCards');
const mobileBrandsData = require('../data/mobileBrands.json');
const heroTilesData = require('../data/heroTiles');
const emailService = require('./services/email.service');

const app = express();

// In-Memory Enquiry Reference Generator (VC-[TYPE]-[YEAR]-[NNNN])
let enquiryCounter = 1001;
function generateReference(type) {
  const prefixMap = {
    mobile: 'VC-MOB',
    utility: 'VC-UTL',
    voucher: 'VC-GC',
    contact: 'VC-CON',
    general: 'VC-GEN'
  };
  const prefix = prefixMap[type] || 'VC-REQ';
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${enquiryCounter++}`;
}

// Security Headers via Helmet
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

// View Engine Setup
app.set('views', path.join(__dirname, '..', 'views'));
app.set('view engine', 'ejs');
app.use(expressLayouts);
app.set('layout', 'layouts/base');

// Prevent caching on dynamic HTML pages
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.match(/\.(css|js|svg|png|jpg|jpeg|webp|ico|mp4|webm|woff2?|ttf|csv)$/i)) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
  }
  next();
});

// Static File Serving
app.use(express.static(path.join(__dirname, '..', 'public')));

// Parse form and JSON bodies
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Initialize SQLite database
getDb();

// Session middleware (httpOnly, SameSite=lax, Secure in production, rolling inactivity expiry)
const sessionSecret = process.env.SESSION_SECRET || 'dev-insecure-session-secret-change-in-env';
app.use(
  session({
    name: 'vouchcart.sid',
    store: new SQLiteSessionStore({ ttlMs: 30 * 60 * 1000 }),
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 30 * 60 * 1000
    }
  })
);
app.use(ensureCsrfToken);

// Global template locals
app.use((req, res, next) => {
  res.locals.business = businessConfig;
  res.locals.currentYear = new Date().getFullYear();
  res.locals.currentPath = req.path;

  res.locals.hasValue = (val) => {
    if (!val) return false;
    if (typeof val === 'string') return val.trim().length > 0;
    if (Array.isArray(val)) return val.length > 0;
    if (typeof val === 'object') return Object.keys(val).length > 0;
    return true;
  };

  res.locals.getAddressParts = () => {
    const addr = businessConfig.address || {};
    const parts = [];
    if (addr.line1 && addr.line1.trim()) parts.push(addr.line1.trim());
    if (addr.line2 && addr.line2.trim()) parts.push(addr.line2.trim());
    if (addr.area && addr.area.trim()) parts.push(addr.area.trim());
    const regionParts = [addr.city, addr.state].map(v => (v || '').trim()).filter(Boolean);
    const postal = (addr.postalCode || '').trim();
    if (regionParts.length > 0 || postal) {
      parts.push(`${regionParts.join(', ')}${postal ? (regionParts.length > 0 ? ` – ${postal}` : postal) : ''}`);
    }
    return parts;
  };

  next();
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    service: 'Vouchcart Core'
  });
});

// Home Page
app.get('/', (req, res) => {
  const topModelOrder = [
    'iPhone 16 Pro',
    'iPhone 16',
    'Galaxy S24',
    'Galaxy Z Fold6',
    'Galaxy Z Flip6',
    'OnePlus 11R / 12R 5G',
    'Nord CE 3 5G',
    'Vivo V27 Pro',
    'Vivo Y56 5G',
    'Oppo Reno10 Pro+ 5G',
    'Realme 11 Pro+ 5G',
    'Redmi Note 12 Pro+ 5G'
  ];

  const topPhones = topModelOrder
    .map(name => phonesData.find(p => p.model === name))
    .filter(Boolean);

  res.render('public/home', {
    pageTitle: `${businessConfig.brandName} | Smartphones, Gift Cards & Enquiries`,
    metaDescription: 'Vouchcart informational catalog for smartphones, digital brand gift cards, and utility enquiries.',
    featuredPhones: topPhones.length >= 10 ? topPhones : phonesData.slice(0, 12),
    totalPhonesCount: phonesData.length,
    services: servicesData,
    vouchers: vouchersData.slice(0, 4),
    mobileBrands: mobileBrandsData,
    heroTiles: heroTilesData
  });
});

// Mobile Catalog Page (/mobile) - backed by SQLite
app.get('/mobile', (req, res) => {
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

  const groupedPhones = products.map(p => {
    const variants = variantsStmt.all(p.id);
    const totalStock = variants.reduce((sum, v) => sum + (v.stock_quantity || 0), 0);
    const minThreshold = variants.length > 0 ? Math.min(...variants.map(v => v.low_stock_threshold ?? 3)) : 3;
    let specs = {};
    try { specs = p.specs_json ? JSON.parse(p.specs_json) : {}; } catch {}

    let stockStatus = 'in_stock';
    let stockLabel = 'In stock';
    if (totalStock <= 0) {
      stockStatus = 'out_of_stock';
      stockLabel = 'Out of stock';
    } else if (totalStock <= minThreshold) {
      stockStatus = 'low_stock';
      stockLabel = `Only ${totalStock} left`;
    }

    const primary = variants[0] || { mrp: 0, price: 0 };
    const displayPrice = primary.price || 0;
    const displayMrp = primary.mrp || 0;
    const displayDiscountPercent = (displayMrp > displayPrice && displayPrice > 0)
      ? Math.round(((displayMrp - displayPrice) / displayMrp) * 100)
      : null;

    return {
      id: p.id,
      slug: p.slug,
      brand: p.brand_name,
      model: p.name,
      is5G: Boolean(specs.is5G),
      image: p.image_path || '/images/mobiles/11.jpg',
      totalStock,
      stockStatus,
      stockLabel,
      displayPrice,
      displayMrp,
      displayDiscountPercent,
      variants
    };
  });

  const brandNames = [];
  for (const p of groupedPhones) {
    if (!brandNames.includes(p.brand)) brandNames.push(p.brand);
  }
  const brands = ['All', ...brandNames];

  res.render('public/mobile', {
    pageTitle: `Mobile Phones | ${businessConfig.brandName}`,
    metaDescription: 'Browse categorized mobile phones across Apple, Samsung, OnePlus, Vivo, Oppo, Realme, and Redmi (Xiaomi) on Vouchcart.',
    phones: groupedPhones,
    brands
  });
});

// Mobile Phone Detail Page (/mobile/:slug)
app.get('/mobile/:slug', (req, res) => {
  const db = getDb();
  const product = db.prepare(`
    SELECT p.*, b.name AS brand_name, b.slug AS brand_slug
    FROM products p
    JOIN brands b ON b.id = p.brand_id
    WHERE p.slug = ? AND p.product_type = 'mobile' AND p.is_active = 1 AND b.is_active = 1
  `).get(req.params.slug);

  if (!product) {
    return res.status(404).render('public/404', { pageTitle: 'Phone Not Found' });
  }

  const variants = db.prepare(`
    SELECT * FROM variants WHERE product_id = ? AND is_active = 1 ORDER BY id ASC
  `).all(product.id);

  let specs = {};
  try { specs = product.specs_json ? JSON.parse(product.specs_json) : {}; } catch {}

  res.render('public/mobile-detail', {
    pageTitle: `${product.brand_name} ${product.name} | ${businessConfig.brandName}`,
    metaDescription: product.description || `${product.brand_name} ${product.name} details and live stock.`,
    phone: {
      id: product.id,
      slug: product.slug,
      brand: product.brand_name,
      model: product.name,
      description: product.description,
      is5G: Boolean(specs.is5G),
      image: product.image_path || '/images/mobiles/11.jpg',
      variants
    }
  });
});

// Public & Retailer APIs and Portal Routes
app.use('/api/retailer', apiRetailerRoutes);
app.use('/api', apiPublicRoutes);
app.use('/retailer', retailerRoutes);

// Dedicated Product Enquiry Page (/enquiry)
app.get('/enquiry', (req, res) => {
  const { id, type = 'mobile' } = req.query;
  const selectedPhone = id ? phonesData.find(p => p.id === id || p.slug === id) : null;
  res.render('public/enquiry', {
    pageTitle: `Product Enquiry | ${businessConfig.brandName}`,
    metaDescription: `Submit a smartphone or brand voucher enquiry to ${businessConfig.brandName}.`,
    phones: phonesData,
    selectedPhone,
    initialType: type
  });
});

// Utility Services Directory Page (/utilities)
app.get('/utilities', (req, res) => {
  res.render('public/utilities', {
    pageTitle: `Utility Services Information | ${businessConfig.brandName}`,
    metaDescription: `Information and enquiry support for utility bill services at ${businessConfig.brandName}.`,
    services: servicesData
  });
});

// Anchor Aliases
app.get('/services', (req, res) => {
  res.redirect('/#services');
});

app.get('/brands', (req, res) => {
  res.redirect('/#brands');
});

app.get('/faq', (req, res) => {
  res.redirect('/#faq');
});

// Gift Cards & Vouchers Catalog Page (/gift-cards)
app.get('/gift-cards', (req, res) => {
  const { category = 'all' } = req.query;
  res.render('public/gift-cards', {
    pageTitle: `Gift Cards & Brand Vouchers | ${businessConfig.brandName}`,
    metaDescription: 'Browse over 200 digital brand gift cards organized by category and submit direct enquiries on Vouchcart.',
    giftCards: giftCardsData,
    vouchers: vouchersData,
    categories: giftCardsData.categories,
    activeCategory: category
  });
});

// Gift Card Detail Page (/gift-cards/:slug)
app.get('/gift-cards/:slug', (req, res) => {
  const { slug } = req.params;
  const cleanSlug = String(slug || '').toLowerCase();
  let matchedCard = giftCardsData.find(c => c.slug === cleanSlug || c.id === cleanSlug);
  if (!matchedCard && cleanSlug === 'amazon') {
    matchedCard = giftCardsData.find(c => c.slug === 'amazon-pay-gift-card');
  }
  if (!matchedCard) {
    matchedCard = giftCardsData.find(c => c.slug.toLowerCase().includes(cleanSlug) || cleanSlug.includes(c.slug.toLowerCase()));
  }

  if (!matchedCard) {
    return res.status(404).render('public/404', {
      pageTitle: `Gift Card Not Found | ${businessConfig.brandName}`,
      metaDescription: 'The requested brand gift card could not be found.',
      routePath: req.path
    });
  }

  const moreCards = giftCardsData.filter(c => c.slug !== matchedCard.slug && c.categorySlug === matchedCard.categorySlug).slice(0, 6);

  res.render('public/gift-card-detail', {
    pageTitle: `${matchedCard.name} Gift Card | ${businessConfig.brandName}`,
    metaDescription: `View ${matchedCard.name} gift card denominations and submit an enquiry on ${businessConfig.brandName}.`,
    giftCard: matchedCard,
    moreCards
  });
});

// Contact Page (/contact)
app.get('/contact', (req, res) => {
  res.render('public/contact', {
    pageTitle: `Contact & Enquiry Desk | ${businessConfig.brandName}`,
    metaDescription: `Submit an enquiry to ${businessConfig.brandName} for smartphones, digital gift cards, and utility services.`
  });
});

// Unified Enquiry API Endpoint (POST /api/enquiries)
app.post('/api/enquiries', async (req, res) => {
  const { customerName, customerPhone, type = 'general' } = req.body;

  if (!customerName || customerName.trim().length < 2) {
    return res.status(400).json({ success: false, message: 'Please provide a valid full name.' });
  }

  const phoneClean = (customerPhone || '').replace(/\D/g, '');
  if (phoneClean.length !== 10) {
    return res.status(400).json({ success: false, message: 'Please provide a valid 10-digit mobile number.' });
  }

  try {
    const reference = generateReference(type);
    const now = new Date().toISOString();

    const enquiryData = {
      reference,
      type,
      status: 'new',
      priority: req.body.priority || 'normal',
      customer_name: customerName.trim(),
      customer_phone: phoneClean,
      email: req.body.customerEmail || req.body.email || '',
      business_name: req.body.businessName || '',
      delivery_preference: req.body.deliveryPreference || 'email_callback',
      mobile_brand: req.body.brand || req.body.mobile_brand || '',
      mobile_model: req.body.itemTitle || req.body.mobile_model || '',
      mobile_variant: req.body.variant || req.body.mobile_variant || '',
      mobile_color: req.body.color || req.body.mobile_color || '',
      mobile_quantity: parseInt(req.body.quantity || req.body.mobile_quantity || 1, 10),
      utility_service: req.body.serviceTitle || req.body.utility_service || '',
      utility_biller: req.body.billerName || req.body.utility_biller || '',
      utility_consumer_number: req.body.consumerNumber || req.body.utility_consumer_number || '',
      gift_card_brand: type === 'voucher' ? (req.body.voucherBrand || req.body.gift_card_brand || req.body.brand || req.body.itemTitle || '') : (req.body.voucherBrand || req.body.gift_card_brand || ''),
      gift_card_quantity: parseInt(req.body.quantity || req.body.gift_card_quantity || 1, 10),
      gift_card_amount: req.body.denomination ? parseFloat(req.body.denomination) : (req.body.gift_card_amount ? parseFloat(req.body.gift_card_amount) : null),
      message: req.body.message || req.body.notes || '',
      source_page: req.body.sourcePage || req.headers.referer || '/',
      created_at: now,
      updated_at: now
    };

    console.log(`[Lead Received] Reference: ${reference} - ${enquiryData.customer_name} (${enquiryData.customer_phone})`);

    await emailService.dispatchEnquiryNotification(enquiryData).catch(err => {
      console.error('[Notification Dispatch Error]', err);
    });

    return res.status(201).json({
      success: true,
      reference,
      message: 'Your enquiry has been sent to our registered email.',
      data: {
        reference,
        status: enquiryData.status
      }
    });
  } catch (err) {
    console.error('[Enquiry Error]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to process enquiry. Please try again shortly.'
    });
  }
});

// Policy & Legal Pages
app.get('/privacy-policy', (req, res) => {
  res.render('public/privacy-policy', {
    pageTitle: `Privacy Policy | ${businessConfig.brandName}`,
    metaDescription: `Privacy Policy for ${businessConfig.brandName}.`
  });
});

app.get('/refund-policy', (req, res) => {
  res.render('public/refund-policy', {
    pageTitle: `Enquiry & Service Policy | ${businessConfig.brandName}`,
    metaDescription: `Enquiry and service policy for ${businessConfig.brandName}.`
  });
});

app.get('/terms', (req, res) => {
  res.render('public/terms', {
    pageTitle: `Terms of Use | ${businessConfig.brandName}`,
    metaDescription: `Terms of Use for ${businessConfig.brandName}.`
  });
});

// Styleguide (Non-production)
app.get('/dev/styleguide', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).render('public/404', {
      pageTitle: `404 Not Found | ${businessConfig.brandName}`,
      metaDescription: 'Page not found.',
      routePath: '/dev/styleguide'
    });
  }
  res.render('dev/styleguide', {
    pageTitle: `Design System Styleguide | ${businessConfig.brandName}`,
    metaDescription: `Design system showcase for ${businessConfig.brandName}.`
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).render('public/404', {
    pageTitle: `404 Not Found | ${businessConfig.brandName}`,
    metaDescription: 'The requested page could not be found.',
    routePath: req.path
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error('[Error]', err);
  res.status(500).render('public/500', {
    pageTitle: `500 Server Error | ${businessConfig.brandName}`,
    metaDescription: 'Internal server error occurred.',
    routePath: req.path
  });
});

module.exports = app;
