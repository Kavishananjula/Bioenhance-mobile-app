// src/database/invoiceDB.js
// Invoice creation, retrieval, and atomic stock deduction — fully offline

import { getDB } from './db';
import { generateId } from '../utils/helpers';
import { deductStockForSale } from './productDB';
import { updateCustomerStats } from './customerDB';
import { syncInvoiceToCloud } from '../services/firebaseSyncService';

// ─────────────────────────────────────────────────────────────────────────────
// INVOICE NUMBER GENERATION
// ─────────────────────────────────────────────────────────────────────────────

const generateInvoiceNumber = async (db) => {
  const currentYear = new Date().getFullYear(); // e.g. 2026
  const yearPrefix = `INV-${currentYear}-`;

  // Query existing invoices to find highest sequence for current year
  const rows = await db.getAllAsync(
    `SELECT invoice_number FROM invoices 
     WHERE invoice_number LIKE ?
     ORDER BY id DESC`,
    [`${yearPrefix}%`]
  );

  let maxSeq = 0;
  if (rows && rows.length > 0) {
    for (const row of rows) {
      const invNum = row.invoice_number || '';
      const parts = invNum.split('-');
      const lastPart = parts[parts.length - 1];
      const parsed = parseInt(lastPart, 10);
      if (!isNaN(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  // Count total invoices for this year as baseline
  const yearCount = await db.getFirstAsync(
    `SELECT COUNT(*) as c FROM invoices 
     WHERE sale_date >= date('now', 'start of year')`
  );
  const baselineCount = yearCount?.c || 0;
  const nextSeq = Math.max(maxSeq, baselineCount) + 1;
  const seqStr = String(nextSeq).padStart(4, '0');

  return `${yearPrefix}${seqStr}`;
};

// ─────────────────────────────────────────────────────────────────────────────
// CREATE INVOICE (ATOMIC TRANSACTION)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Create a complete invoice with line items, deducting stock atomically.
 *
 * @param {object} invoiceData
 *   customer_id, customer_name, customer_phone, customer_nic,
 *   items: [{product_id, product_name, weight_grams, unit_price, quantity, total_price}],
 *   subtotal, discount_amount, total_amount, payment_method, created_by, notes
 *
 * @returns {object} Created invoice with items array.
 */
export const createInvoice = async (invoiceData) => {
  const db = getDB();

  const {
    customer_id = null,
    customer_name,
    customer_phone = null,
    customer_nic = null,
    customer_address = null,
    items = [],
    subtotal,
    discount_amount = 0,
    total_amount,
    paid_amount = null,
    due_amount = null,
    payment_method = 'cash',
    payment_status = null,
    created_by = null,
    notes = null,
  } = invoiceData;

  if (!customer_name?.trim()) throw new Error('Customer name is required');
  if (!items || items.length === 0) throw new Error('At least one item is required');

  // Run everything inside a single SQLite transaction
  // so stock deduction and invoice creation are atomic.
  let createdInvoice = null;

  await db.withTransactionAsync(async () => {
    const invoiceId = generateId('inv');
    const invoiceNumber = await generateInvoiceNumber(db);

    const finalPaidAmount =
      paid_amount !== null && paid_amount !== undefined
        ? parseFloat(paid_amount)
        : total_amount;
    const finalDueAmount =
      due_amount !== null && due_amount !== undefined
        ? parseFloat(due_amount)
        : Math.max(0, total_amount - finalPaidAmount);
    const finalPaymentStatus =
      payment_status ||
      (finalDueAmount === 0 ? 'paid' : finalPaidAmount > 0 ? 'partial' : 'due');

    // 1. Insert the invoice header
    await db.runAsync(
      `INSERT INTO invoices
         (id, invoice_number, customer_id, customer_name, customer_phone,
          customer_nic, customer_address, created_by, payment_method, payment_status,
          subtotal, discount_amount, total_amount, paid_amount, due_amount, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [invoiceId, invoiceNumber, customer_id, customer_name.trim(),
       customer_phone, customer_nic, customer_address, created_by,
       payment_method, finalPaymentStatus, subtotal, discount_amount, total_amount,
       finalPaidAmount, finalDueAmount, notes]
    );

    // 2. Insert line items and deduct stock for each
    for (const item of items) {
      const itemId = generateId('item');
      await db.runAsync(
        `INSERT INTO invoice_items
           (id, invoice_id, product_id, product_name, weight_grams,
            unit_price, quantity, total_price)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [itemId, invoiceId, item.product_id || null, item.product_name,
         item.weight_grams || 0, item.unit_price, item.quantity, item.total_price]
      );

      // Deduct stock (throws if insufficient — rolls back the whole transaction)
      if (item.product_id) {
        await deductStockForSale(db, item.product_id, item.quantity, invoiceId);
      }
    }

    // 3. Update customer purchase stats
    if (customer_id) {
      await updateCustomerStats(db, customer_id, total_amount);
    }

    // 4. Update today's daily summary cache
    await _upsertDailySummary(db, items, total_amount, payment_method);

    // Fetch the created invoice for return
    createdInvoice = await db.getFirstAsync(
      'SELECT * FROM invoices WHERE id = ?', [invoiceId]
    );
    const createdItems = await db.getAllAsync(
      'SELECT * FROM invoice_items WHERE invoice_id = ?', [invoiceId]
    );
    createdInvoice.items = createdItems;
  });

  if (createdInvoice) {
    syncInvoiceToCloud(createdInvoice).catch(() => {});
  }

  return createdInvoice;
};

// ─────────────────────────────────────────────────────────────────────────────
// READ OPERATIONS
// ─────────────────────────────────────────────────────────────────────────────

/** Get a single invoice with its line items */
export const getInvoiceById = async (id) => {
  const db = getDB();
  const invoice = await db.getFirstAsync(
    'SELECT * FROM invoices WHERE id = ?', [id]
  );
  if (!invoice) return null;
  invoice.items = await db.getAllAsync(
    'SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY rowid ASC', [id]
  );
  return invoice;
};

/** Get today's invoices (most recent first) */
export const getTodayInvoices = async (userId = null) => {
  const db = getDB();
  const params = [];
  let userFilter = '';
  if (userId) {
    userFilter = ' AND i.created_by = ?';
    params.push(userId);
  }

  return await db.getAllAsync(
    `SELECT i.*, COUNT(ii.id) as item_count
     FROM invoices i
     LEFT JOIN invoice_items ii ON ii.invoice_id = i.id
     WHERE date(i.sale_date) = date('now', 'localtime')
       ${userFilter}
     GROUP BY i.id
     ORDER BY i.created_at DESC`,
    params
  );
};

/** Get invoices filtered by period: 'today' | 'week' | 'month' | 'all' */
export const getInvoices = async ({ period = 'today', userId = null, limit = 100 } = {}) => {
  const db = getDB();
  const params = [];
  let dateFilter = '';

  switch (period) {
    case 'today':
      dateFilter = `AND (date(i.sale_date) = date('now', 'localtime') OR date(i.sale_date) = date('now') OR substr(i.sale_date, 1, 10) = strftime('%Y-%m-%d', 'now', 'localtime'))`;
      break;
    case 'week':
      dateFilter = `AND i.sale_date >= datetime('now', 'localtime', '-7 days')`;
      break;
    case 'month':
      dateFilter = `AND i.sale_date >= datetime('now', 'localtime', '-30 days')`;
      break;
    default:
      dateFilter = '';
  }

  let userFilter = '';
  if (userId) {
    userFilter = 'AND i.created_by = ?';
    params.push(userId);
  }

  params.push(limit);

  return await db.getAllAsync(
    `SELECT i.*, COUNT(ii.id) as item_count
     FROM invoices i
     LEFT JOIN invoice_items ii ON ii.invoice_id = i.id
     WHERE 1=1 ${dateFilter} ${userFilter}
     GROUP BY i.id
     ORDER BY i.created_at DESC
     LIMIT ?`,
    params
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// DAILY SUMMARY (CACHE)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Upsert the daily_summary row for today based on the invoice just saved.
 * Called inside the createInvoice transaction.
 */
const _upsertDailySummary = async (db, items, totalAmount, paymentMethod) => {
  const today = new Date().toISOString().slice(0, 10);
  const totalPackages = items.reduce((s, i) => s + (i.quantity || 0), 0);
  const cashCollected = paymentMethod === 'cash' ? totalAmount : 0;

  const existing = await db.getFirstAsync(
    'SELECT id FROM daily_summary WHERE date = ?', [today]
  );

  if (existing) {
    await db.runAsync(
      `UPDATE daily_summary
       SET total_sales_lkr      = total_sales_lkr + ?,
           total_invoices        = total_invoices + 1,
           total_packages_sold   = total_packages_sold + ?,
           total_cash_collected  = total_cash_collected + ?,
           updated_at            = datetime('now','localtime')
       WHERE date = ?`,
      [totalAmount, totalPackages, cashCollected, today]
    );
  } else {
    const summaryId = generateId('ds');
    // Fetch daily target from settings
    const targetRow = await db.getFirstAsync(
      "SELECT value FROM app_settings WHERE key = 'daily_target'"
    );
    const target = parseFloat(targetRow?.value || '50000');

    await db.runAsync(
      `INSERT INTO daily_summary
         (id, date, total_sales_lkr, total_invoices,
          total_packages_sold, total_cash_collected, daily_target_lkr)
       VALUES (?, ?, ?, 1, ?, ?, ?)`,
      [summaryId, today, totalAmount, totalPackages, cashCollected, target]
    );
  }
};

/**
 * Admin: Master invoices list with joins to creator user and full search filters
 */
export const getAllInvoicesMaster = async ({
  search = '',
  status = 'all',
  repId = 'all',
  paymentMethod = 'all',
  limit = 200,
} = {}) => {
  const db = getDB();
  const conditions = [];
  const params = [];

  if (search.trim()) {
    conditions.push('(i.invoice_number LIKE ? OR i.customer_name LIKE ?)');
    const q = `%${search.trim()}%`;
    params.push(q, q);
  }

  if (status !== 'all') {
    conditions.push('i.payment_status = ?');
    params.push(status);
  }

  if (repId !== 'all') {
    conditions.push('i.created_by = ?');
    params.push(repId);
  }

  if (paymentMethod !== 'all') {
    conditions.push('i.payment_method = ?');
    params.push(paymentMethod);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(limit);

  return await db.getAllAsync(
    `SELECT i.*, COALESCE(u.full_name, 'Charith') AS rep_name,
            COUNT(ii.id) AS item_count
     FROM invoices i
     LEFT JOIN users u ON u.id = i.created_by
     LEFT JOIN invoice_items ii ON ii.invoice_id = i.id
     ${whereClause}
     GROUP BY i.id
     ORDER BY i.created_at DESC
     LIMIT ?`,
    params
  );
};

/**
 * Admin: Void / Cancel an invoice and reverse stock deductions atomically
 */
export const voidInvoice = async (invoiceId, reason = 'Admin Void') => {
  const db = getDB();
  const invoice = await getInvoiceById(invoiceId);
  if (!invoice) throw new Error('Invoice not found');
  if (invoice.payment_status === 'voided') throw new Error('Invoice is already voided');

  await db.withTransactionAsync(async () => {
    // 1. Return stock for each item
    for (const item of invoice.items) {
      if (item.product_id) {
        const prod = await db.getFirstAsync(
          'SELECT stock_quantity, name FROM products WHERE id = ?',
          [item.product_id]
        );
        if (prod) {
          const newQty = prod.stock_quantity + item.quantity;
          await db.runAsync(
            `UPDATE products SET stock_quantity = ?, updated_at = datetime('now','localtime') WHERE id = ?`,
            [newQty, item.product_id]
          );

          const movId = generateId('mov');
          await db.runAsync(
            `INSERT INTO stock_movements
               (id, product_id, product_name, type, quantity, quantity_before, quantity_after, reference_id, notes)
             VALUES (?, ?, ?, 'restock', ?, ?, ?, ?, ?)`,
            [movId, item.product_id, prod.name, item.quantity, prod.stock_quantity, newQty, invoiceId, `Void reversal: ${reason}`]
          );
        }
      }
    }

    // 2. Update invoice status
    const noteText = invoice.notes ? `${invoice.notes} | Void: ${reason}` : `Void: ${reason}`;
    await db.runAsync(
      `UPDATE invoices SET payment_status = 'voided', notes = ? WHERE id = ?`,
      [noteText, invoiceId]
    );
  });

  return await getInvoiceById(invoiceId);
};

/**
 * Record a payment against an invoice's outstanding credit / due amount.
 * Can be called repeatedly until the full balance is settled.
 *
 * @param {string} invoiceId
 * @param {number} additionalPaymentAmount
 * @param {string} note (optional payment method or note)
 */
export const recordDuePayment = async (invoiceId, additionalPaymentAmount, note = '') => {
  const db = getDB();
  const amt = parseFloat(additionalPaymentAmount);
  if (isNaN(amt) || amt <= 0) {
    throw new Error('Valid payment amount is required');
  }

  const invoice = await getInvoiceById(invoiceId);
  if (!invoice) throw new Error('Invoice not found');

  const currentPaid = parseFloat(invoice.paid_amount || 0);
  const totalAmount = parseFloat(invoice.total_amount || 0);
  const currentDue = parseFloat(invoice.due_amount !== undefined ? invoice.due_amount : Math.max(0, totalAmount - currentPaid));

  if (currentDue <= 0) {
    throw new Error('This invoice is already fully paid');
  }

  const payAmt = Math.min(amt, currentDue);
  const newPaid = Math.round((currentPaid + payAmt) * 100) / 100;
  const newDue = Math.round(Math.max(0, totalAmount - newPaid) * 100) / 100;
  const newStatus = newDue <= 0 ? 'paid' : 'partial';

  const dateStamp = new Date().toLocaleDateString('en-GB');
  const paymentEntry = `[${dateStamp}] +${payAmt} LKR paid${note ? ` (${note})` : ''}`;
  const updatedNotes = invoice.notes ? `${invoice.notes} | ${paymentEntry}` : paymentEntry;

  await db.runAsync(
    `UPDATE invoices 
     SET paid_amount = ?, due_amount = ?, payment_status = ?, notes = ?
     WHERE id = ?`,
    [newPaid, newDue, newStatus, updatedNotes, invoiceId]
  );

  const updatedInvoice = await getInvoiceById(invoiceId);
  if (updatedInvoice) {
    syncInvoiceToCloud(updatedInvoice).catch(() => {});
  }
  return updatedInvoice;
};

export const invoiceDB = {
  createInvoice, getInvoiceById, getTodayInvoices, getInvoices,
  getAllInvoicesMaster, voidInvoice, recordDuePayment,
};
export default invoiceDB;
