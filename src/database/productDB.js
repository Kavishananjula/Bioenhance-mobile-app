// src/database/productDB.js
// Product CRUD, QR/barcode lookup, stock management — fully offline

import { getDB } from './db';
import { generateId } from '../utils/helpers';
import { syncProductToCloud } from '../services/firebaseSyncService';

// ─────────────────────────────────────────────────────────────────────────────
// READ OPERATIONS
// ─────────────────────────────────────────────────────────────────────────────

/** Return all active products ordered by name */
export const getAllProducts = async () => {
  const db = getDB();
  return await db.getAllAsync(
    `SELECT * FROM products WHERE is_active = 1 ORDER BY name ASC`
  );
};

/** Return a product by its internal ID */
export const getProductById = async (id) => {
  const db = getDB();
  return await db.getFirstAsync('SELECT * FROM products WHERE id = ?', [id]);
};

/**
 * Lookup a product by its QR code string (exact match).
 * Used by the scanner screen after barcode/QR scan.
 */
export const getProductByQR = async (qrValue) => {
  const db = getDB();
  const product = await db.getFirstAsync(
    `SELECT * FROM products WHERE (qr_code = ? OR barcode = ?) AND is_active = 1`,
    [qrValue, qrValue]
  );
  if (!product) throw new Error('Product not found for this QR/barcode');
  return product;
};

/** Full-text search by name, batch_no, or qr_code */
export const searchProducts = async (query) => {
  const db = getDB();
  const q = `%${query}%`;
  return await db.getAllAsync(
    `SELECT * FROM products
     WHERE is_active = 1
       AND (name LIKE ? OR batch_no LIKE ? OR qr_code LIKE ? OR barcode LIKE ?)
     ORDER BY name ASC
     LIMIT 30`,
    [q, q, q, q]
  );
};

/** Return low-stock products (stock_quantity <= low_stock_threshold) */
export const getLowStockProducts = async () => {
  const db = getDB();
  return await db.getAllAsync(
    `SELECT * FROM products
     WHERE is_active = 1 AND stock_quantity <= low_stock_threshold
     ORDER BY stock_quantity ASC`
  );
};

/** Return all products including inactive (admin view) */
export const getAllProductsAdmin = async () => {
  const db = getDB();
  return await db.getAllAsync(
    'SELECT * FROM products ORDER BY is_active DESC, name ASC'
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// CREATE / UPDATE / DELETE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Add a new product. Returns the created product row.
 * Validates required fields and uniqueness of qr_code.
 */
export const addProduct = async ({
  name, weight_grams, selling_price, cost_price = 0,
  stock_quantity = 0, low_stock_threshold = 10,
  qr_code, barcode, batch_no, description, category = 'general',
}) => {
  if (!name?.trim()) throw new Error('Product name is required');
  if (!selling_price || isNaN(selling_price) || selling_price < 0) {
    throw new Error('Valid selling price is required');
  }
  if (stock_quantity < 0) throw new Error('Stock quantity cannot be negative');

  const db = getDB();

  // Check for duplicate QR code
  if (qr_code) {
    const existing = await db.getFirstAsync(
      'SELECT id FROM products WHERE qr_code = ?', [qr_code]
    );
    if (existing) throw new Error('A product with this QR code already exists');
  }

  const id = generateId('prod');
  await db.runAsync(
    `INSERT INTO products
       (id, name, description, weight_grams, selling_price, cost_price,
        stock_quantity, low_stock_threshold, qr_code, barcode, batch_no, category)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, name.trim(), description || null, weight_grams || 0,
     parseFloat(selling_price), parseFloat(cost_price),
     parseInt(stock_quantity), parseInt(low_stock_threshold),
     qr_code || null, barcode || null, batch_no || null, category]
  );

  // Record initial stock movement
  if (stock_quantity > 0) {
    await _recordStockMovement({
      product_id: id, product_name: name, type: 'initial_stock',
      quantity: parseInt(stock_quantity), quantity_before: 0,
      quantity_after: parseInt(stock_quantity), notes: 'Initial stock on product creation',
    });
  }

  const created = await getProductById(id);
  syncProductToCloud(created).catch(() => {});
  return created;
};

/**
 * Update an existing product. Returns the updated row.
 */
export const updateProduct = async (id, updates) => {
  const db = getDB();
  const product = await getProductById(id);
  if (!product) throw new Error('Product not found');

  // Check QR uniqueness if being changed
  if (updates.qr_code && updates.qr_code !== product.qr_code) {
    const existing = await db.getFirstAsync(
      'SELECT id FROM products WHERE qr_code = ? AND id != ?', [updates.qr_code, id]
    );
    if (existing) throw new Error('A product with this QR code already exists');
  }

  const fields = [
    'name', 'description', 'weight_grams', 'selling_price', 'cost_price',
    'low_stock_threshold', 'qr_code', 'barcode', 'batch_no', 'category', 'is_active'
  ];
  const setClauses = [];
  const values = [];

  for (const field of fields) {
    if (updates[field] !== undefined) {
      setClauses.push(`${field} = ?`);
      values.push(updates[field]);
    }
  }

  if (setClauses.length === 0) return product;

  setClauses.push(`updated_at = datetime('now','localtime')`);
  values.push(id);

  await db.runAsync(
    `UPDATE products SET ${setClauses.join(', ')} WHERE id = ?`,
    values
  );
  const updated = await getProductById(id);
  syncProductToCloud(updated).catch(() => {});
  return updated;
};

/**
 * Soft-delete a product (sets is_active = 0).
 */
export const deleteProduct = async (id) => {
  const db = getDB();
  await db.runAsync(
    `UPDATE products SET is_active = 0, updated_at = datetime('now','localtime') WHERE id = ?`,
    [id]
  );
  const updated = await getProductById(id);
  if (updated) syncProductToCloud(updated).catch(() => {});
};

/**
 * Permanently delete a product from the database
 */
export const hardDeleteProduct = async (id) => {
  const db = getDB();
  await db.runAsync('DELETE FROM products WHERE id = ?', [id]);
};

// ─────────────────────────────────────────────────────────────────────────────
// STOCK MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Adjust stock (restock, correction, waste, etc.).
 * quantity > 0 = add stock, quantity < 0 = remove stock.
 * allowNegative: if false (default), throws if resulting stock < 0.
 */
export const adjustStock = async ({
  product_id, quantity, type = 'adjustment',
  notes = '', created_by = null, allowNegative = false,
}) => {
  const db = getDB();
  const product = await getProductById(product_id);
  if (!product) throw new Error('Product not found');

  const newStock = product.stock_quantity + parseInt(quantity);
  if (!allowNegative && newStock < 0) {
    throw new Error(
      `Insufficient stock. Available: ${product.stock_quantity}, Requested: ${Math.abs(quantity)}`
    );
  }

  await db.runAsync(
    `UPDATE products
     SET stock_quantity = ?, updated_at = datetime('now','localtime')
     WHERE id = ?`,
    [Math.max(0, newStock), product_id]
  );

  await _recordStockMovement({
    product_id, product_name: product.name, type,
    quantity: parseInt(quantity),
    quantity_before: product.stock_quantity,
    quantity_after: Math.max(0, newStock),
    notes, created_by,
  });

  getProductById(product_id).then((p) => { if (p) syncProductToCloud(p).catch(() => {}); }).catch(() => {});
  return { product_id, new_quantity: Math.max(0, newStock) };
};

/**
 * Deduct stock for a sale (called inside invoice transaction).
 * Always throws if stock insufficient.
 */
export const deductStockForSale = async (db, productId, quantity, invoiceId) => {
  const product = await db.getFirstAsync(
    'SELECT * FROM products WHERE id = ?', [productId]
  );
  if (!product) return; // Product may have been deleted — skip

  if (product.stock_quantity < quantity) {
    throw new Error(
      `Insufficient stock for "${product.name}". Available: ${product.stock_quantity}`
    );
  }

  const newQty = product.stock_quantity - quantity;
  await db.runAsync(
    `UPDATE products SET stock_quantity = ?, updated_at = datetime('now','localtime') WHERE id = ?`,
    [newQty, productId]
  );

  const movId = generateId('mov');
  await db.runAsync(
    `INSERT INTO stock_movements
       (id, product_id, product_name, type, quantity, quantity_before, quantity_after, reference_id, notes)
     VALUES (?, ?, ?, 'sale', ?, ?, ?, ?, 'Deducted for invoice')`,
    [movId, productId, product.name, -quantity, product.stock_quantity, newQty, invoiceId]
  );

  getProductById(productId).then((p) => { if (p) syncProductToCloud(p).catch(() => {}); }).catch(() => {});
};

/** Get stock movement history for a product */
export const getStockMovements = async (product_id, limit = 50) => {
  const db = getDB();
  return await db.getAllAsync(
    `SELECT * FROM stock_movements WHERE product_id = ?
     ORDER BY created_at DESC LIMIT ?`,
    [product_id, limit]
  );
};

/** Get recent stock restocks (admin restock movements) */
export const getRecentRestocks = async (limit = 20) => {
  const db = getDB();
  return await db.getAllAsync(
    `SELECT sm.*, p.name AS p_name, p.weight_grams
     FROM stock_movements sm
     LEFT JOIN products p ON sm.product_id = p.id
     WHERE sm.type IN ('in', 'restock', 'adjustment') AND sm.quantity > 0
     ORDER BY sm.created_at DESC LIMIT ?`,
    [limit]
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// DAMAGED ITEMS MANAGEMENT
// ─────────────────────────────────────────────────────────────────────────────

/** Record a damaged product reported by a user or admin */
export const recordDamagedItem = async ({
  product_id,
  quantity = 1,
  reported_by = null,
  notes = null,
}) => {
  const db = getDB();
  const product = await getProductById(product_id);
  if (!product) throw new Error('Product not found');

  const id = generateId('dmg');
  const qty = parseInt(quantity, 10) || 1;

  // 1. Insert into damaged_items table
  await db.runAsync(
    `INSERT INTO damaged_items
       (id, product_id, product_name, weight_grams, quantity, qr_code, reported_by, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      id,
      product.id,
      product.name,
      product.weight_grams,
      qty,
      product.qr_code || null,
      reported_by,
      notes || 'Damaged packet reported during scan/sales',
    ]
  );

  // 2. Deduct from available stock
  await adjustStock({
    product_id: product.id,
    quantity: -qty,
    type: 'damaged',
    notes: `Damaged item reported (${qty} pkts)`,
    created_by: reported_by,
    allowNegative: true,
  });

  return { id, product, quantity: qty };
};

/** Get damaged items (default pending only) */
export const getDamagedItems = async (onlyPending = true) => {
  const db = getDB();
  const sql = onlyPending
    ? `SELECT * FROM damaged_items WHERE status = 'pending' ORDER BY created_at DESC`
    : `SELECT * FROM damaged_items ORDER BY created_at DESC`;
  return await db.getAllAsync(sql);
};

/** Clear all pending damaged items (Admin only) to reset count to zero */
export const clearDamagedItems = async () => {
  const db = getDB();
  await db.runAsync(
    `UPDATE damaged_items
     SET status = 'cleared', cleared_at = datetime('now', 'localtime')
     WHERE status = 'pending'`
  );
  return true;
};

// ─────────────────────────────────────────────────────────────────────────────
// INTERNAL HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const _recordStockMovement = async ({ product_id, product_name, type, quantity,
  quantity_before, quantity_after, reference_id = null, notes = '', created_by = null }) => {
  const db = getDB();
  const id = generateId('mov');
  await db.runAsync(
    `INSERT INTO stock_movements
       (id, product_id, product_name, type, quantity, quantity_before, quantity_after, reference_id, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, product_id, product_name, type, quantity, quantity_before, quantity_after,
     reference_id, notes, created_by]
  );
};

export const productDB = {
  getAllProducts, getProductById, getProductByQR, searchProducts,
  getLowStockProducts, getAllProductsAdmin, addProduct, updateProduct,
  deleteProduct, hardDeleteProduct, adjustStock, deductStockForSale, getStockMovements,
  getRecentRestocks, recordDamagedItem, getDamagedItems, clearDamagedItems,
};
export default productDB;
