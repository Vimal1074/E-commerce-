const express = require('express');
const crypto = require('crypto');
const { getDb, runTransaction } = require('../../database/db');
const { authenticateToken } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');
const { validateOrderInput } = require('../utils/validators');

const router = express.Router();

const FREE_SHIPPING_THRESHOLD = 100;
const STANDARD_SHIPPING_FEE = 9.99;

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `CA-${datePart}-${randomPart}`;
}

function hydrateOrderItems(db, orders) {
  if (!orders.length) return [];
  const itemStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC');
  return orders.map((order) => ({
    ...order,
    items: itemStmt.all(order.id)
  }));
}

router.post('/', authenticateToken, (req, res, next) => {
  try {
    const { valid, errors, data } = validateOrderInput(req.body);
    if (!valid) {
      return res.status(400).json({ error: errors[0], details: errors });
    }

    // Aggregate quantities for duplicate product IDs
    const quantityByProductId = new Map();
    for (const item of data.items) {
      quantityByProductId.set(
        item.productId,
        (quantityByProductId.get(item.productId) || 0) + item.quantity
      );
    }

    const createdOrder = runTransaction((db) => {
      const getProductStmt = db.prepare(
        'SELECT id, name, price, stock, image_url FROM products WHERE id = ?'
      );
      const deductStockStmt = db.prepare(
        'UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?'
      );

      let subtotal = 0;
      const lineItems = [];

      for (const [productId, quantity] of quantityByProductId.entries()) {
        const product = getProductStmt.get(productId);
        if (!product) {
          throw new AppError(`Product #${productId} no longer exists.`, 404);
        }
        if (product.stock < quantity) {
          throw new AppError(
            product.stock === 0
              ? `"${product.name}" is currently out of stock.`
              : `Only ${product.stock} unit(s) of "${product.name}" remain in stock.`,
            409
          );
        }

        const updateResult = deductStockStmt.run(quantity, product.id, quantity);
        if (updateResult.changes === 0) {
          throw new AppError(`Insufficient stock for "${product.name}".`, 409);
        }

        const lineTotal = Number((product.price * quantity).toFixed(2));
        subtotal += lineTotal;
        lineItems.push({
          productId: product.id,
          productName: product.name,
          productImage: product.image_url,
          unitPrice: product.price,
          quantity,
          lineTotal
        });
      }

      subtotal = Number(subtotal.toFixed(2));
      const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
      const totalAmount = Number((subtotal + shippingFee).toFixed(2));
      const orderNumber = generateOrderNumber();

      const insertOrderResult = db
        .prepare(`
          INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, phone,
            shipping_address, city, postal_code, country, payment_method,
            subtotal, shipping_fee, total_amount, status, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
        `)
        .run(
          orderNumber,
          req.user.id,
          data.customerName,
          data.customerEmail,
          data.phone,
          data.shippingAddress,
          data.city,
          data.postalCode,
          data.country,
          data.paymentMethod,
          subtotal,
          shippingFee,
          totalAmount,
          data.notes || null
        );

      const orderId = insertOrderResult.lastInsertRowid;
      const insertItemStmt = db.prepare(`
        INSERT INTO order_items (
          order_id, product_id, product_name, product_image, unit_price, quantity, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of lineItems) {
        insertItemStmt.run(
          orderId,
          item.productId,
          item.productName,
          item.productImage,
          item.unitPrice,
          item.quantity,
          item.lineTotal
        );
      }

      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
      return { ...order, items };
    });

    res.status(201).json({
      message: 'Order placed successfully.',
      order: createdOrder
    });
  } catch (err) {
    next(err);
  }
});

router.get('/my-orders', authenticateToken, (req, res, next) => {
  try {
    const db = getDb();
    const orders = db
      .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY datetime(created_at) DESC, id DESC')
      .all(req.user.id);

    const hydrated = hydrateOrderItems(db, orders);
    res.json({ orders: hydrated });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticateToken, (req, res, next) => {
  try {
    const db = getDb();
    const orderId = Number(req.params.id);
    const order = Number.isInteger(orderId) && orderId > 0
      ? db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(orderId, req.user.id)
      : db.prepare('SELECT * FROM orders WHERE order_number = ? AND user_id = ?').get(req.params.id, req.user.id);

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const [hydrated] = hydrateOrderItems(db, [order]);
    res.json({ order: hydrated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
