require('dotenv').config();
const bcrypt = require('bcryptjs');
const { getDb, closeDb } = require('./index');
const { applyStockChange } = require('../services/inventory.service');
const mobileBrandsData = require('../../data/mobileBrands.json');
const phonesData = require('../../data/phones.json');

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function seed() {
  const db = getDb();

  // 1. Seed Owner from environment variables
  const ownerEmail = (process.env.OWNER_EMAIL || '').trim().toLowerCase();
  const ownerPassword = process.env.OWNER_PASSWORD || '';

  if (!ownerEmail || !ownerPassword) {
    console.warn('[seed] OWNER_EMAIL or OWNER_PASSWORD not set in environment. Skipping owner user creation.');
  } else {
    const existingOwner = db.prepare('SELECT id FROM users WHERE email = ?').get(ownerEmail);
    if (!existingOwner) {
      const hash = await bcrypt.hash(ownerPassword, 12);
      db.prepare(`
        INSERT INTO users (name, email, password_hash, role, is_active)
        VALUES (?, ?, ?, 'owner', 1)
      `).run('Store Owner', ownerEmail, hash);
      console.log(`[seed] Created owner account: ${ownerEmail}`);
    } else {
      console.log(`[seed] Owner account already exists: ${ownerEmail}`);
    }
  }

  // 2. Seed Brands
  const brandOrder = ['Apple', 'Samsung', 'OnePlus', 'Vivo', 'Oppo', 'Realme', 'Redmi (Xiaomi)'];
  const upsertBrand = db.prepare(`
    INSERT INTO brands (name, slug, sort_order, is_active)
    VALUES (?, ?, ?, 1)
    ON CONFLICT(name) DO UPDATE SET sort_order = excluded.sort_order
  `);

  const allBrandNames = new Set([
    ...brandOrder,
    ...mobileBrandsData.map(b => b.name),
    ...phonesData.map(p => p.brand)
  ]);

  for (const name of allBrandNames) {
    if (!name) continue;
    const idx = brandOrder.indexOf(name);
    const sortOrder = idx !== -1 ? idx + 1 : 99;
    upsertBrand.run(name, slugify(name), sortOrder);
  }
  console.log(`[seed] Seeded ${allBrandNames.size} brands.`);

  // 3. Seed sample products & variants (up to 3 per brand from phones.json) if products table is empty
  const existingProductCount = db.prepare('SELECT COUNT(*) AS cnt FROM products').get().cnt;
  if (existingProductCount > 0) {
    console.log(`[seed] Products already exist (${existingProductCount}). Skipping sample product seed.`);
    closeDb();
    return;
  }

  const perBrandCount = new Map();
  const samplePhones = [];
  for (const phone of phonesData) {
    const count = perBrandCount.get(phone.brand) || 0;
    if (count < 3) {
      samplePhones.push(phone);
      perBrandCount.set(phone.brand, count + 1);
    }
  }

  const insertProduct = db.prepare(`
    INSERT INTO products (product_type, brand_id, name, slug, description, specs_json, image_path, is_active)
    VALUES ('mobile', ?, ?, ?, ?, ?, ?, 1)
  `);

  const insertVariant = db.prepare(`
    INSERT INTO variants (product_id, sku, storage, ram, colour, price, stock_quantity, low_stock_threshold, is_active)
    VALUES (?, ?, ?, ?, ?, 0, 0, 3, 1)
  `);

  const seedProductsTx = db.transaction(() => {
    let productCount = 0;
    let variantCount = 0;

    for (const phone of samplePhones) {
      const brand = db.prepare('SELECT id FROM brands WHERE name = ?').get(phone.brand);
      if (!brand) continue;

      const specs = JSON.stringify({ is5G: Boolean(phone.is5G) });
      const description = `${phone.brand} ${phone.model}${phone.is5G ? ' 5G' : ''} smartphone.`;
      const prodRes = insertProduct.run(
        brand.id,
        phone.model,
        phone.slug || slugify(`${phone.brand}-${phone.model}`),
        description,
        specs,
        phone.image || ''
      );
      const productId = prodRes.lastInsertRowid;
      productCount++;

      const variants = Array.isArray(phone.variants) && phone.variants.length > 0
        ? phone.variants
        : [{ storage: '128GB', ram: '8GB' }];

      variants.forEach((v, idx) => {
        const storage = v.storage || '128GB';
        const ram = v.ram || '8GB';
        const colour = v.colour || 'Standard';
        const sku = `${slugify(phone.brand).toUpperCase().slice(0, 4)}-${productId}-${idx + 1}`;
        const varRes = insertVariant.run(productId, sku, storage, ram, colour);
        const variantId = varRes.lastInsertRowid;
        variantCount++;

        // Give varied opening stock (5, 2 for low-stock demo, 0 for out-of-stock demo)
        const openingQty = (variantCount % 7 === 0) ? 0 : (variantCount % 4 === 0 ? 2 : 5);
        if (openingQty > 0) {
          applyStockChange(db, {
            variantId,
            delta: openingQty,
            type: 'opening',
            note: 'Initial seed stock'
          });
        }
      });
    }

    return { productCount, variantCount };
  });

  const { productCount, variantCount } = seedProductsTx();
  console.log(`[seed] Seeded ${productCount} products and ${variantCount} variants (price set to 0 / [CONFIRM]).`);
  closeDb();
}

seed().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
