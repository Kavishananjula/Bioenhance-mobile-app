// src/database/customerDB.js
// Customer management — search, create, update — fully offline

import { getDB } from './db';
import { generateId } from '../utils/helpers';
import { syncCustomerToCloud } from '../services/firebaseSyncService';

// ─────────────────────────────────────────────────────────────────────────────
// READ OPERATIONS
// ─────────────────────────────────────────────────────────────────────────────

/** Search customers by mobile number, name or NIC */
export const searchCustomer = async ({ phone, name, nic } = {}) => {
  const db = getDB();
  const conditions = [];
  const params = [];

  if (phone) {
    conditions.push('mobile_number LIKE ?');
    params.push(`%${phone}%`);
  }
  if (name) {
    conditions.push('full_name LIKE ?');
    params.push(`%${name}%`);
  }
  if (nic) {
    conditions.push('nic_number LIKE ?');
    params.push(`%${nic}%`);
  }

  if (conditions.length === 0) return [];

  return await db.getAllAsync(
    `SELECT * FROM customers WHERE ${conditions.join(' OR ')} ORDER BY total_purchases DESC LIMIT 20`,
    params
  );
};

/** Get a single customer by ID */
export const getCustomerById = async (id) => {
  const db = getDB();
  return await db.getFirstAsync('SELECT * FROM customers WHERE id = ?', [id]);
};

/** Get all invoices for a customer */
export const getCustomerInvoices = async (customerId) => {
  const db = getDB();
  return await db.getAllAsync(
    `SELECT i.*, COUNT(ii.id) as item_count
     FROM invoices i
     LEFT JOIN invoice_items ii ON ii.invoice_id = i.id
     WHERE i.customer_id = ?
     GROUP BY i.id
     ORDER BY i.created_at DESC`,
    [customerId]
  );
};

/** Get all customers (for admin/report views) */
export const getAllCustomers = async () => {
  const db = getDB();
  return await db.getAllAsync(
    'SELECT * FROM customers ORDER BY total_purchases DESC'
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// CREATE / UPDATE
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Create a new customer. Returns the created customer row.
 * If a customer with the same mobile already exists, returns existing.
 */
export const createCustomer = async ({
  full_name, mobile_number, nic_number, id_type = 'nic', address,
}) => {
  if (!full_name?.trim()) throw new Error('Customer name is required');

  const db = getDB();

  // Return existing customer if mobile matches
  if (mobile_number) {
    const existing = await db.getFirstAsync(
      'SELECT * FROM customers WHERE mobile_number = ?',
      [mobile_number.trim()]
    );
    if (existing) return existing;
  }

  const id = generateId('cust');
  await db.runAsync(
    `INSERT INTO customers (id, full_name, mobile_number, nic_number, id_type, address)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, full_name.trim(), mobile_number?.trim() || null,
     nic_number?.trim() || null, id_type, address?.trim() || null]
  );
  const created = await getCustomerById(id);
  if (created) syncCustomerToCloud(created).catch(() => {});
  return created;
};

/**
 * Update customer's purchase stats after a sale.
 * Called automatically by invoiceDB.createInvoice().
 */
export const updateCustomerStats = async (db, customerId, totalAmount) => {
  if (!customerId) return;
  await db.runAsync(
    `UPDATE customers
     SET total_purchases = total_purchases + 1,
         total_spent = total_spent + ?,
         updated_at = datetime('now','localtime')
     WHERE id = ?`,
    [totalAmount, customerId]
  );
  getCustomerById(customerId).then(c => {
    if (c) syncCustomerToCloud(c).catch(() => {});
  }).catch(() => {});
};

export const customerDB = {
  searchCustomer, getCustomerById, getCustomerInvoices,
  getAllCustomers, createCustomer, updateCustomerStats,
};
export default customerDB;
