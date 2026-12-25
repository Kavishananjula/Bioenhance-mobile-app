// src/services/firebaseSyncService.js
// Cloud Firestore Two-Way Sync Service for BioEnhance (100% Free Spark Plan)

import {
  collection,
  doc,
  setDoc,
  getDocs,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { getDB } from '../database/db';

/**
 * Sync single invoice to Cloud Firestore
 */
export const syncInvoiceToCloud = async (invoice) => {
  if (!isFirebaseConfigured() || !db) return false;
  try {
    const invId = invoice.id || invoice.invoice_number;
    const invRef = doc(db, 'invoices', invId);
    await setDoc(
      invRef,
      {
        ...invoice,
        synced_at: serverTimestamp(),
        device_synced: true,
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Error syncing invoice to Firebase Firestore:', err.message);
    return false;
  }
};

/**
 * Sync single product to Cloud Firestore
 */
export const syncProductToCloud = async (product) => {
  if (!isFirebaseConfigured() || !db) return false;
  try {
    const prodRef = doc(db, 'products', product.id);
    await setDoc(
      prodRef,
      {
        ...product,
        updated_at: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Error syncing product to Firebase Firestore:', err.message);
    return false;
  }
};

/**
 * Sync single customer to Cloud Firestore
 */
export const syncCustomerToCloud = async (customer) => {
  if (!isFirebaseConfigured() || !db) return false;
  try {
    const custRef = doc(db, 'customers', customer.id);
    await setDoc(
      custRef,
      {
        ...customer,
        updated_at: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Error syncing customer to Firebase Firestore:', err.message);
    return false;
  }
};

/**
 * Full Bulk Sync: Push all SQLite offline data to Cloud Firestore
 */
export const syncAllDataToCloud = async () => {
  if (!isFirebaseConfigured() || !db) {
    return {
      success: false,
      message: 'Firebase is not yet configured.',
    };
  }

  const localDb = getDB();
  const summary = { invoices: 0, products: 0, customers: 0 };

  try {
    // 1. Sync Products
    const products = await localDb.getAllAsync('SELECT * FROM products');
    for (const prod of products || []) {
      const prodRef = doc(db, 'products', prod.id);
      await setDoc(prodRef, { ...prod, updated_at: serverTimestamp() }, { merge: true });
      summary.products++;
    }

    // 2. Sync Customers
    const customers = await localDb.getAllAsync('SELECT * FROM customers');
    for (const cust of customers || []) {
      const custRef = doc(db, 'customers', cust.id);
      await setDoc(custRef, { ...cust, updated_at: serverTimestamp() }, { merge: true });
      summary.customers++;
    }

    // 3. Sync Invoices with Line Items
    const invoices = await localDb.getAllAsync('SELECT * FROM invoices');
    for (const inv of invoices || []) {
      const items = await localDb.getAllAsync('SELECT * FROM invoice_items WHERE invoice_id = ?', [inv.id]);
      const invRef = doc(db, 'invoices', inv.id);
      await setDoc(
        invRef,
        {
          ...inv,
          items: items || [],
          synced_at: serverTimestamp(),
        },
        { merge: true }
      );
      summary.invoices++;
    }

    return {
      success: true,
      summary,
      message: `සාර්ථකව Invoices ${summary.invoices} ක්, Products ${summary.products} ක්, Customers ${summary.customers} ක් Firebase Cloud වෙත Sync කරන ලදී!`,
    };
  } catch (error) {
    console.error('Bulk Firebase sync error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Pull latest products & stock updates from Firestore into local SQLite
 */
export const pullProductsFromCloud = async () => {
  if (!isFirebaseConfigured() || !db) {
    return { success: false, message: 'Firebase not configured' };
  }

  try {
    const localDb = getDB();
    const querySnapshot = await getDocs(collection(db, 'products'));
    let count = 0;

    for (const docSnap of querySnapshot.docs) {
      const p = docSnap.data();
      if (p.id && p.name) {
        await localDb.runAsync(
          `INSERT OR REPLACE INTO products
            (id, name, description, weight_grams, selling_price, cost_price, stock_quantity, low_stock_threshold, qr_code, batch_no, category, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.id,
            p.name,
            p.description || '',
            p.weight_grams || 0,
            p.selling_price || 0,
            p.cost_price || 0,
            p.stock_quantity || 0,
            p.low_stock_threshold || 10,
            p.qr_code || null,
            p.batch_no || null,
            p.category || 'general',
            p.is_active !== undefined ? p.is_active : 1,
          ]
        );
        count++;
      }
    }

    return { success: true, count, message: `Cloud එකෙන් Products ${count} ක් update විය!` };
  } catch (error) {
    console.error('Error pulling products from Firebase:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Pull latest customer records from Firestore into local SQLite
 */
export const pullCustomersFromCloud = async () => {
  if (!isFirebaseConfigured() || !db) {
    return { success: false, message: 'Firebase not configured' };
  }

  try {
    const localDb = getDB();
    const querySnapshot = await getDocs(collection(db, 'customers'));
    let count = 0;

    for (const docSnap of querySnapshot.docs) {
      const c = docSnap.data();
      if (c.id && c.full_name) {
        await localDb.runAsync(
          `INSERT OR REPLACE INTO customers
             (id, full_name, mobile_number, nic_number, id_type, address, total_purchases, total_spent)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            c.id,
            c.full_name,
            c.mobile_number || '',
            c.nic_number || '',
            c.id_type || 'nic',
            c.address || '',
            c.total_purchases || 0,
            c.total_spent || 0,
          ]
        );
        count++;
      }
    }
    return { success: true, count, message: `Customers ${count} ක් Cloud එකෙන් sync විය!` };
  } catch (error) {
    console.error('Error pulling customers from Firebase:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Pull latest sales invoices from Cloud Firestore into local SQLite.
 * Ensures the Admin Dashboard and reports immediately show all sales made by users on their phones.
 */
export const pullInvoicesFromCloud = async () => {
  if (!isFirebaseConfigured() || !db) {
    return { success: false, message: 'Firebase not configured' };
  }

  try {
    const localDb = getDB();
    const querySnapshot = await getDocs(collection(db, 'invoices'));
    let newCount = 0;
    let updatedCount = 0;

    for (const docSnap of querySnapshot.docs) {
      const inv = docSnap.data();
      const invId = inv.id || docSnap.id;
      if (!invId) continue;

      const existing = await localDb.getFirstAsync(
        'SELECT id FROM invoices WHERE id = ? OR invoice_number = ?',
        [invId, inv.invoice_number || '']
      );

      const saleDate =
        inv.sale_date ||
        (inv.created_at ? inv.created_at : new Date().toISOString().replace('T', ' ').substring(0, 19));
      const createdAt = inv.created_at || saleDate;

      if (!existing) {
        // Validate Foreign Keys to prevent SQLite constraint failures
        let validCustomerId = null;
        if (inv.customer_id) {
          const custExists = await localDb.getFirstAsync('SELECT id FROM customers WHERE id = ?', [inv.customer_id]);
          if (custExists) validCustomerId = inv.customer_id;
        }

        let validCreatedBy = null;
        if (inv.created_by) {
          const userExists = await localDb.getFirstAsync('SELECT id FROM users WHERE id = ?', [inv.created_by]);
          if (userExists) {
            validCreatedBy = inv.created_by;
          } else {
            const userByEmp = await localDb.getFirstAsync('SELECT id FROM users WHERE employee_id = ?', [inv.created_by]);
            if (userByEmp) validCreatedBy = userByEmp.id;
          }
        }

        // Insert new invoice
        try {
          await localDb.runAsync(
            `INSERT OR REPLACE INTO invoices
               (id, invoice_number, customer_id, customer_name, customer_phone,
                customer_nic, customer_address, created_by, payment_method, payment_status,
                subtotal, discount_amount, total_amount, paid_amount, due_amount, notes,
                sale_date, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              invId,
              inv.invoice_number || `INV-${invId.substring(0, 8)}`,
              validCustomerId,
              inv.customer_name || 'Retail Customer',
              inv.customer_phone || null,
              inv.customer_nic || null,
              inv.customer_address || null,
              validCreatedBy,
              inv.payment_method || 'cash',
              inv.payment_status || 'paid',
              inv.subtotal || inv.total_amount || 0,
              inv.discount_amount || 0,
              inv.total_amount || 0,
              inv.paid_amount !== undefined ? inv.paid_amount : inv.total_amount,
              inv.due_amount || 0,
              inv.notes || null,
              saleDate,
              createdAt,
            ]
          );

          // Insert items and deduct stock
          if (Array.isArray(inv.items)) {
            for (const item of inv.items) {
              const itemId = item.id || `item-${Math.random().toString(36).substring(2, 9)}`;

              let validProductId = null;
              if (item.product_id) {
                const prodExists = await localDb.getFirstAsync('SELECT id FROM products WHERE id = ?', [item.product_id]);
                if (prodExists) validProductId = item.product_id;
              }

              await localDb.runAsync(
                `INSERT OR REPLACE INTO invoice_items
                   (id, invoice_id, product_id, product_name, weight_grams,
                    unit_price, quantity, total_price)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                  itemId,
                  invId,
                  validProductId,
                  item.product_name || 'Item',
                  item.weight_grams || 0,
                  item.unit_price || 0,
                  item.quantity || 1,
                  item.total_price || 0,
                ]
              );

              // Deduct stock for new incoming cloud sale if product exists
              if (validProductId) {
                await localDb.runAsync(
                  `UPDATE products SET stock_quantity = MAX(0, stock_quantity - ?) WHERE id = ?`,
                  [item.quantity || 1, validProductId]
                );
              }
            }
          }
          newCount++;
        } catch (insertErr) {
          console.warn('Skipping problematic cloud invoice:', invId, insertErr.message);
        }
      } else {
        // Update existing invoice status if changed
        await localDb.runAsync(
          `UPDATE invoices SET
             paid_amount = ?,
             due_amount = ?,
             payment_status = ?,
             customer_name = COALESCE(?, customer_name)
           WHERE id = ?`,
          [
            inv.paid_amount !== undefined ? inv.paid_amount : inv.total_amount,
            inv.due_amount || 0,
            inv.payment_status || 'paid',
            inv.customer_name || null,
            existing.id,
          ]
        );
        updatedCount++;
      }
    }

    return {
      success: true,
      newCount,
      updatedCount,
      total: querySnapshot.size,
      message: `Cloud එකෙන් Invoices ${newCount} ක් අලුතින් update විය! (මුළු Invoices: ${querySnapshot.size})`,
    };
  } catch (error) {
    console.error('Error pulling invoices from Firebase:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Full sync: Pulls all Products, Customers, and Invoices from Cloud Firestore into local SQLite
 */
export const pullAllFromCloud = async () => {
  const prods = await pullProductsFromCloud();
  const custs = await pullCustomersFromCloud();
  const invs = await pullInvoicesFromCloud();
  return {
    success: true,
    products: prods,
    customers: custs,
    invoices: invs,
    message: `Firebase Sync සාර්ථකයි! Invoices: ${invs.newCount || 0} අලුත්, Products: ${prods.count || 0}`,
  };
};
