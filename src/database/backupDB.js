// src/database/backupDB.js
// Export and Restore local SQLite database for offline BioEnhanceApp

import { getDB } from './db';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/**
 * Returns summary stats about current database contents
 */
export const getDatabaseStats = async () => {
  const db = getDB();
  const [products, customers, invoices, items, movements, receipts] = await Promise.all([
    db.getFirstAsync('SELECT COUNT(*) as count FROM products'),
    db.getFirstAsync('SELECT COUNT(*) as count FROM customers'),
    db.getFirstAsync('SELECT COUNT(*) as count FROM invoices'),
    db.getFirstAsync('SELECT COUNT(*) as count FROM invoice_items'),
    db.getFirstAsync('SELECT COUNT(*) as count FROM stock_movements'),
    db.getFirstAsync('SELECT COUNT(*) as count FROM receipts'),
  ]);

  return {
    products: products?.count || 0,
    customers: customers?.count || 0,
    invoices: invoices?.count || 0,
    invoice_items: items?.count || 0,
    stock_movements: movements?.count || 0,
    receipts: receipts?.count || 0,
  };
};

/**
 * Exports all business data to a JSON backup file and opens Android share dialog.
 */
export const exportBackup = async () => {
  const db = getDB();

  const [products, customers, invoices, invoiceItems, stockMovements, receipts, settings] =
    await Promise.all([
      db.getAllAsync('SELECT * FROM products'),
      db.getAllAsync('SELECT * FROM customers'),
      db.getAllAsync('SELECT * FROM invoices'),
      db.getAllAsync('SELECT * FROM invoice_items'),
      db.getAllAsync('SELECT * FROM stock_movements'),
      db.getAllAsync('SELECT * FROM receipts'),
      db.getAllAsync('SELECT * FROM app_settings'),
    ]);

  const backupPayload = {
    app: 'BioEnhanceApp',
    version: '1.0.0',
    export_date: new Date().toISOString(),
    data: {
      products,
      customers,
      invoices,
      invoice_items: invoiceItems,
      stock_movements: stockMovements,
      receipts,
      app_settings: settings,
    },
  };

  const jsonString = JSON.stringify(backupPayload, null, 2);
  const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const fileName = `BioEnhance_Backup_${dateStr}.json`;
  const fileUri = `${FileSystem.documentDirectory}${fileName}`;

  await FileSystem.writeAsStringAsync(fileUri, jsonString, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'application/json',
      dialogTitle: 'Export BioEnhance Database Backup',
      UTI: 'public.json',
    });
  }

  return { fileUri, fileName, backupPayload };
};

/**
 * Restores data from a backup payload into local SQLite.
 */
export const restoreBackup = async (backupPayload) => {
  if (!backupPayload || !backupPayload.data) {
    throw new Error('Invalid backup file format');
  }

  const db = getDB();
  const { data } = backupPayload;

  await db.withTransactionAsync(async () => {
    // Restore products (UPSERT)
    if (Array.isArray(data.products)) {
      for (const p of data.products) {
        await db.runAsync(
          `INSERT OR REPLACE INTO products
             (id, name, description, weight_grams, selling_price, cost_price,
              stock_quantity, low_stock_threshold, qr_code, barcode, batch_no,
              category, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.id, p.name, p.description || null, p.weight_grams,
            p.selling_price, p.cost_price || 0, p.stock_quantity,
            p.low_stock_threshold || 10, p.qr_code || null, p.barcode || null,
            p.batch_no || null, p.category || 'general', p.is_active ?? 1,
            p.created_at, p.updated_at,
          ]
        );
      }
    }

    // Restore customers
    if (Array.isArray(data.customers)) {
      for (const c of data.customers) {
        await db.runAsync(
          `INSERT OR REPLACE INTO customers
             (id, full_name, mobile_number, nic_number, id_type, address,
              total_purchases, total_spent, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            c.id, c.full_name, c.mobile_number || null, c.nic_number || null,
            c.id_type || 'nic', c.address || null, c.total_purchases || 0,
            c.total_spent || 0, c.created_at, c.updated_at,
          ]
        );
      }
    }

    // Restore invoices
    if (Array.isArray(data.invoices)) {
      for (const inv of data.invoices) {
        await db.runAsync(
          `INSERT OR REPLACE INTO invoices
             (id, invoice_number, customer_id, customer_name, customer_phone,
              customer_nic, created_by, payment_method, payment_status,
              subtotal, discount_amount, total_amount, notes, sale_date, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            inv.id, inv.invoice_number, inv.customer_id || null,
            inv.customer_name, inv.customer_phone || null, inv.customer_nic || null,
            inv.created_by || null, inv.payment_method || 'cash',
            inv.payment_status || 'paid', inv.subtotal, inv.discount_amount || 0,
            inv.total_amount, inv.notes || null, inv.sale_date, inv.created_at,
          ]
        );
      }
    }

    // Restore invoice items
    if (Array.isArray(data.invoice_items)) {
      for (const item of data.invoice_items) {
        await db.runAsync(
          `INSERT OR REPLACE INTO invoice_items
             (id, invoice_id, product_id, product_name, weight_grams,
              unit_price, quantity, total_price)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.id, item.invoice_id, item.product_id || null,
            item.product_name, item.weight_grams, item.unit_price,
            item.quantity, item.total_price,
          ]
        );
      }
    }

    // Restore receipts
    if (Array.isArray(data.receipts)) {
      for (const r of data.receipts) {
        await db.runAsync(
          `INSERT OR REPLACE INTO receipts
             (id, amount, payment_method, bank_name, reference_number,
              payment_date, image_uri, status, notes, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            r.id, r.amount, r.payment_method, r.bank_name || null,
            r.reference_number || null, r.payment_date || null,
            r.image_uri || null, r.status || 'verified', r.notes || null,
            r.created_at,
          ]
        );
      }
    }
  });

  return { success: true };
};

/**
 * Import products or customer data exported from Web Admin (flexible JSON array or object)
 */
export const importWebData = async (rawInput) => {
  const db = getDB();
  let parsed = typeof rawInput === 'string' ? JSON.parse(rawInput) : rawInput;

  if (Array.isArray(parsed)) {
    const first = parsed[0];
    if (first && (first.price !== undefined || first.selling_price !== undefined || first.weight_grams !== undefined)) {
      parsed = { products: parsed };
    } else if (first && (first.mobile_number !== undefined || first.phone !== undefined)) {
      parsed = { customers: parsed };
    }
  }

  const data = parsed.data || parsed;
  let importedCount = 0;

  await db.withTransactionAsync(async () => {
    // Import Products
    if (Array.isArray(data.products)) {
      for (const p of data.products) {
        const id = p.id || ('prod_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7));
        const name = p.name || p.package_name || 'Unnamed Product';
        const price = parseFloat(p.selling_price || p.price || 0);
        const weight = parseInt(p.weight_grams || p.grams || 0);
        const stock = parseInt(p.stock_quantity || p.stock || 0);
        const qr = p.qr_code || p.qr || null;
        const batch = p.batch_no || p.batch || null;

        await db.runAsync(
          `INSERT OR REPLACE INTO products
             (id, name, weight_grams, selling_price, stock_quantity, qr_code, batch_no, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
          [id, name, weight, price, stock, qr, batch]
        );
        importedCount++;
      }
    }

    // Import Customers
    if (Array.isArray(data.customers)) {
      for (const c of data.customers) {
        const id = c.id || ('cust_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7));
        const name = c.full_name || c.name || 'Unnamed Customer';
        const phone = c.mobile_number || c.phone || null;
        const address = c.address || null;

        await db.runAsync(
          `INSERT OR REPLACE INTO customers (id, full_name, mobile_number, address)
           VALUES (?, ?, ?, ?)`,
          [id, name, phone, address]
        );
        importedCount++;
      }
    }
  });

  return { importedCount };
};

/**
 * Resets all transaction data (invoices, items, receipts, damages, movements) to 0
 * and sets all product stocks back to 10 for a completely fresh start.
 */
export const cleanSlateReset = async () => {
  const db = getDB();
  await db.runAsync('DELETE FROM invoices;');
  await db.runAsync('DELETE FROM invoice_items;');
  await db.runAsync('DELETE FROM receipts;');
  await db.runAsync('DELETE FROM daily_summary;');
  await db.runAsync('DELETE FROM stock_movements;');
  await db.runAsync('DELETE FROM damaged_items;');
  await db.runAsync('UPDATE customers SET total_purchases = 0, total_spent = 0;');
  await db.runAsync('UPDATE products SET stock_quantity = 10, low_stock_threshold = 2;');
  return true;
};

export const backupDB = {
  getDatabaseStats,
  exportBackup,
  restoreBackup,
  importWebData,
  cleanSlateReset,
};

export default backupDB;

