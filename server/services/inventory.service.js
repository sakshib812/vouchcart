const EventEmitter = require('events');
const { getDb } = require('../db');
const payments = require('../payments');

const stockEvents = new EventEmitter();
stockEvents.setMaxListeners(100);

function emitStockUpdate(payload = {}) {
  stockEvents.emit('stock_update', {
    timestamp: Date.now(),
    ...payload
  });
}

/**
 * Single source of truth for all stock quantity changes.
 * Must be called inside a transaction or will create one.
 */
function applyStockChange(db, { variantId, delta, type, note = '', userId = null, orderId = null }) {
  const validTypes = ['opening', 'restock', 'sale', 'cancel_return', 'adjustment'];
  if (!validTypes.includes(type)) {
    throw new Error(`Invalid stock movement type: ${type}`);
  }
  const intDelta = parseInt(delta, 10);
  if (!Number.isFinite(intDelta)) {
    throw new Error('Invalid quantity delta');
  }

  const existing = db.prepare('SELECT id, stock_quantity FROM variants WHERE id = ?').get(variantId);
  if (!existing) {
    const err = new Error('Variant not found');
    err.code = 'VARIANT_NOT_FOUND';
    throw err;
  }

  if (intDelta < 0) {
    const res = db.prepare(`
      UPDATE variants
      SET stock_quantity = stock_quantity + ?, updated_at = datetime('now')
      WHERE id = ? AND stock_quantity + ? >= 0
    `).run(intDelta, variantId, intDelta);

    if (res.changes === 0) {
      const err = new Error('Insufficient stock');
      err.code = 'INSUFFICIENT_STOCK';
      err.available = existing.stock_quantity;
      throw err;
    }
  } else {
    db.prepare(`
      UPDATE variants
      SET stock_quantity = stock_quantity + ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(intDelta, variantId);
  }

  db.prepare(`
    INSERT INTO stock_movements (variant_id, type, quantity_change, note, order_id, created_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(variantId, type, intDelta, note || '', orderId || null, userId || null);

  const updated = db.prepare('SELECT stock_quantity FROM variants WHERE id = ?').get(variantId);
  return updated.stock_quantity;
}

function changeStock(variantId, delta, type, note = '', userId = null, orderId = null) {
  const db = getDb();
  const tx = db.transaction(() => {
    return applyStockChange(db, { variantId, delta, type, note, userId, orderId });
  });
  const newQty = tx();
  emitStockUpdate({ variantId, stock_quantity: newQty });
  return newQty;
}

function setStockQuantity(variantId, targetQty, reason, userId = null) {
  const db = getDb();
  const qty = parseInt(targetQty, 10);
  if (!Number.isFinite(qty) || qty < 0) {
    throw new Error('Target stock quantity must be 0 or greater');
  }
  if (!reason || !String(reason).trim()) {
    throw new Error('Reason is required for stock adjustment');
  }

  const tx = db.transaction(() => {
    const row = db.prepare('SELECT stock_quantity FROM variants WHERE id = ?').get(variantId);
    if (!row) {
      const err = new Error('Variant not found');
      err.code = 'VARIANT_NOT_FOUND';
      throw err;
    }
    const delta = qty - row.stock_quantity;
    return applyStockChange(db, {
      variantId,
      delta,
      type: 'adjustment',
      note: String(reason).trim(),
      userId
    });
  });

  const newQty = tx();
  emitStockUpdate({ variantId, stock_quantity: newQty });
  return newQty;
}

function generateOrderNumber(db) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const datePart = `${y}${m}${d}`;
  const prefix = `ORD-${datePart}-`;

  const last = db.prepare(`
    SELECT order_number FROM orders
    WHERE order_number LIKE ?
    ORDER BY id DESC LIMIT 1
  `).get(`${prefix}%`);

  let seq = 1;
  if (last && last.order_number) {
    const tail = parseInt(last.order_number.slice(prefix.length), 10);
    if (Number.isFinite(tail)) seq = tail + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

function createOrder({ customer, items, notes = '', paymentMode = 'pay_at_shop' }) {
  const db = getDb();
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Order must contain at least one item');
  }

  const mode = payments.getPaymentMode(paymentMode).code;
  const paymentStatus = payments.getDefaultPaymentStatus(mode);

  const tx = db.transaction(() => {
    // 1. Validate items and compute total from DB prices
    let totalAmount = 0;
    const resolvedItems = [];

    for (const item of items) {
      const variantId = parseInt(item.variantId, 10);
      const qty = parseInt(item.quantity, 10);
      if (!Number.isFinite(variantId) || !Number.isFinite(qty) || qty <= 0) {
        throw new Error('Invalid item or quantity');
      }

      const variant = db.prepare(`
        SELECT v.id, v.price, v.stock_quantity, v.is_active, p.is_active AS product_active, p.name AS product_name
        FROM variants v
        JOIN products p ON p.id = v.product_id
        WHERE v.id = ?
      `).get(variantId);

      if (!variant || !variant.is_active || !variant.product_active) {
        const err = new Error('Selected phone variant is not available');
        err.code = 'VARIANT_UNAVAILABLE';
        throw err;
      }

      totalAmount += variant.price * qty;
      resolvedItems.push({ variantId, qty, unitPrice: variant.price, available: variant.stock_quantity });
    }

    // 2. Insert customer
    const custRes = db.prepare(`
      INSERT INTO customers (name, phone, email, address)
      VALUES (?, ?, ?, ?)
    `).run(customer.name, customer.phone, customer.email || '', customer.address);
    const customerId = custRes.lastInsertRowid;

    // 3. Insert order
    const orderNumber = generateOrderNumber(db);
    const orderRes = db.prepare(`
      INSERT INTO orders (order_number, customer_id, status, payment_mode, payment_status, total_amount, notes)
      VALUES (?, ?, 'new', ?, ?, ?, ?)
    `).run(orderNumber, customerId, mode, paymentStatus, totalAmount, notes || '');
    const orderId = orderRes.lastInsertRowid;

    // 4. Deduct stock atomically and insert order_items + stock_movements
    for (const item of resolvedItems) {
      applyStockChange(db, {
        variantId: item.variantId,
        delta: -item.qty,
        type: 'sale',
        note: `Order ${orderNumber}`,
        userId: null,
        orderId
      });

      db.prepare(`
        INSERT INTO order_items (order_id, variant_id, quantity, unit_price)
        VALUES (?, ?, ?, ?)
      `).run(orderId, item.variantId, item.qty, item.unitPrice);
    }

    return { orderId, orderNumber, totalAmount };
  });

  const result = tx();
  emitStockUpdate({ orderNumber: result.orderNumber });
  return result;
}

function updateOrderStatus(orderId, newStatus, userId = null) {
  const validStatuses = ['new', 'confirmed', 'delivered', 'cancelled'];
  if (!validStatuses.includes(newStatus)) {
    throw new Error('Invalid order status');
  }

  const db = getDb();
  const tx = db.transaction(() => {
    const order = db.prepare('SELECT id, order_number, status FROM orders WHERE id = ?').get(orderId);
    if (!order) {
      const err = new Error('Order not found');
      err.code = 'ORDER_NOT_FOUND';
      throw err;
    }

    if (order.status === newStatus) {
      return { changed: false, status: order.status };
    }

    // If cancelling an order that wasn't already cancelled, restore stock once
    if (newStatus === 'cancelled' && order.status !== 'cancelled') {
      const items = db.prepare('SELECT variant_id, quantity FROM order_items WHERE order_id = ?').all(orderId);
      for (const item of items) {
        applyStockChange(db, {
          variantId: item.variant_id,
          delta: item.quantity,
          type: 'cancel_return',
          note: `Cancelled order ${order.order_number}`,
          userId,
          orderId
        });
      }
    }

    db.prepare(`
      UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?
    `).run(newStatus, orderId);

    return { changed: true, status: newStatus };
  });

  const res = tx();
  if (res.changed) {
    emitStockUpdate({ orderId, status: newStatus });
  }
  return res;
}

module.exports = {
  stockEvents,
  emitStockUpdate,
  applyStockChange,
  changeStock,
  setStockQuantity,
  createOrder,
  updateOrderStatus
};
