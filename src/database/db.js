// src/database/db.js
// Core SQLite database initialization for offline-first BioEnhanceApp

import * as SQLite from 'expo-sqlite';
import { hashPassword } from './crypto';

let _db = null;

/**
 * Open (or create) the SQLite database and run all migrations.
 * Call this once at app startup from App.js before rendering any screens.
 */
export const initDatabase = async () => {
  if (_db) return _db;

  _db = await SQLite.openDatabaseAsync('bioenhance.db');

  // Enable WAL mode for better concurrent read performance
  await _db.execAsync('PRAGMA journal_mode = WAL;');
  await _db.execAsync('PRAGMA foreign_keys = ON;');

  await createTables();
  await seedDefaultData();

  console.log('✅ BioEnhance DB initialized');
  return _db;
};

/**
 * Returns the open DB instance. Throws if initDatabase() hasn't been called.
 */
export const getDB = () => {
  if (!_db) throw new Error('Database not initialized. Call initDatabase() first.');
  return _db;
};

// ─────────────────────────────────────────────────────────────────────────────
// TABLE CREATION
// ─────────────────────────────────────────────────────────────────────────────

const createTables = async () => {
  const db = _db;

  // Users table (local auth — no plaintext passwords)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      employee_id TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'sales_rep',
      phone TEXT,
      assigned_route TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      pin TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // Safe migrations for existing databases
  try { await db.execAsync('ALTER TABLE users ADD COLUMN phone TEXT;'); } catch (_) {}
  try { await db.execAsync('ALTER TABLE users ADD COLUMN assigned_route TEXT;'); } catch (_) {}
  try { await db.execAsync('ALTER TABLE users ADD COLUMN is_active INTEGER DEFAULT 1;'); } catch (_) {}
  try { await db.execAsync('ALTER TABLE users ADD COLUMN must_change_password INTEGER DEFAULT 0;'); } catch (_) {}

  // Products / Packages table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      weight_grams INTEGER DEFAULT 0,
      selling_price REAL NOT NULL DEFAULT 0,
      cost_price REAL DEFAULT 0,
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER NOT NULL DEFAULT 10,
      qr_code TEXT UNIQUE,
      barcode TEXT,
      batch_no TEXT,
      category TEXT DEFAULT 'general',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // Customers table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      mobile_number TEXT,
      nic_number TEXT,
      id_type TEXT DEFAULT 'nic',
      address TEXT,
      total_purchases INTEGER DEFAULT 0,
      total_spent REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // Invoices (Sales Bills) table
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY,
      invoice_number TEXT UNIQUE NOT NULL,
      customer_id TEXT,
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      customer_nic TEXT,
      customer_address TEXT,
      created_by TEXT,
      payment_method TEXT NOT NULL DEFAULT 'cash',
      payment_status TEXT NOT NULL DEFAULT 'paid',
      subtotal REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      due_amount REAL DEFAULT 0,
      notes TEXT,
      sale_date TEXT DEFAULT (datetime('now', 'localtime')),
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  // Migration for paid_amount, due_amount and customer_address on existing databases
  try {
    await db.execAsync(`ALTER TABLE invoices ADD COLUMN paid_amount REAL DEFAULT NULL;`);
  } catch (_) {}
  try {
    await db.execAsync(`ALTER TABLE invoices ADD COLUMN due_amount REAL DEFAULT 0;`);
  } catch (_) {}
  try {
    await db.execAsync(`ALTER TABLE invoices ADD COLUMN customer_address TEXT;`);
  } catch (_) {}
  try {
    await db.runAsync(`UPDATE invoices SET paid_amount = total_amount, due_amount = 0 WHERE paid_amount IS NULL;`);
  } catch (_) {}

  // Invoice line items
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS invoice_items (
      id TEXT PRIMARY KEY,
      invoice_id TEXT NOT NULL,
      product_id TEXT,
      product_name TEXT NOT NULL,
      weight_grams INTEGER,
      unit_price REAL NOT NULL DEFAULT 0,
      quantity INTEGER NOT NULL DEFAULT 1,
      total_price REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );
  `);

  // Stock movements / audit trail
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS stock_movements (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT,
      type TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      quantity_before INTEGER,
      quantity_after INTEGER,
      reference_id TEXT,
      notes TEXT,
      created_by TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
  `);

  // App settings / preferences
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // Daily summary cache (computed from invoices)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS daily_summary (
      id TEXT PRIMARY KEY,
      date TEXT UNIQUE NOT NULL,
      created_by TEXT,
      total_sales_lkr REAL DEFAULT 0,
      total_invoices INTEGER DEFAULT 0,
      total_packages_sold INTEGER DEFAULT 0,
      total_cash_collected REAL DEFAULT 0,
      daily_target_lkr REAL DEFAULT 50000,
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // Receipts (offline payment and deposit proof records)
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS receipts (
      id TEXT PRIMARY KEY,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      bank_name TEXT,
      reference_number TEXT,
      payment_date TEXT,
      image_uri TEXT,
      status TEXT DEFAULT 'verified',
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  // Damaged items reported by sales reps or admins
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS damaged_items (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      weight_grams INTEGER DEFAULT 0,
      quantity INTEGER NOT NULL DEFAULT 1,
      qr_code TEXT,
      reported_by TEXT,
      notes TEXT,
      status TEXT DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      cleared_at TEXT,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
  `);

  // Create indexes for frequently queried columns
  await db.execAsync(`
    CREATE INDEX IF NOT EXISTS idx_invoices_sale_date ON invoices(sale_date);
    CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices(customer_id);
    CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
    CREATE INDEX IF NOT EXISTS idx_stock_movements_product_id ON stock_movements(product_id);
    CREATE INDEX IF NOT EXISTS idx_products_qr_code ON products(qr_code);
    CREATE INDEX IF NOT EXISTS idx_customers_mobile ON customers(mobile_number);
    CREATE INDEX IF NOT EXISTS idx_damaged_items_status ON damaged_items(status);
  `);

  console.log('✅ DB tables created/verified');
};

// ─────────────────────────────────────────────────────────────────────────────
// SEED DEFAULT DATA
// ─────────────────────────────────────────────────────────────────────────────

const seedDefaultData = async () => {
  const db = _db;

  // Ensure the sole admin 'charith' is configured with password 'Cha2001@#C'
  const charithHash = await hashPassword('Cha2001@#C');
  const existingCharith = await db.getFirstAsync(
    "SELECT id FROM users WHERE employee_id = 'charith'"
  );

  if (!existingCharith) {
    await db.runAsync(
      `INSERT INTO users (id, employee_id, full_name, password_hash, role, is_active, must_change_password)
       VALUES ('user-admin-charith', 'charith', 'Charith', ?, 'admin', 1, 0)`,
      [charithHash]
    );
  } else {
    await db.runAsync(
      `UPDATE users SET full_name = 'Charith', password_hash = ?, role = 'admin', is_active = 1, must_change_password = 0 WHERE employee_id = 'charith'`,
      [charithHash]
    );
  }

  // If there are existing invoices with created_by = 'admin' or null/direct, update them to Charith's ID
  try {
    const adminUser = await db.getFirstAsync("SELECT id FROM users WHERE employee_id = 'charith'");
    if (adminUser) {
      await db.runAsync(
        `UPDATE invoices SET created_by = ? WHERE created_by = 'admin' OR created_by = 'user-admin-alias' OR created_by IS NULL OR created_by = ''`,
        [adminUser.id]
      );
    }
  } catch (_) {}

  // Remove duplicate 'admin' alias user if present in users table (since 'charith' is the sole admin)
  try {
    await db.runAsync("DELETE FROM users WHERE employee_id = 'admin' OR id = 'user-admin-alias';");
  } catch (_) {}

  // Ensure sales rep 'kavishan' (kavi) exists and is always synced
  const kaviHash = await hashPassword('Kavi@123');
  const kaviRow = await db.getFirstAsync("SELECT id FROM users WHERE employee_id = 'kavishan' OR employee_id = 'kavi'");
  if (!kaviRow) {
    await db.runAsync(
      `INSERT INTO users (id, employee_id, full_name, password_hash, role, is_active, must_change_password)
       VALUES ('user-kavi-001', 'kavishan', 'Kavishan', ?, 'sales_rep', 1, 0)`,
      [kaviHash]
    );
  } else {
    await db.runAsync(
      `UPDATE users SET employee_id = 'kavishan', full_name = 'Kavishan', password_hash = ?, is_active = 1, must_change_password = 0 WHERE id = ?`,
      [kaviHash, kaviRow.id]
    );
  }

  // Clean up legacy English sample products
  try {
    await db.runAsync(`
      DELETE FROM products 
      WHERE name LIKE '%Turmeric%' 
         OR name LIKE '%Kasturi%' 
         OR name LIKE '%Organic%' 
         OR name LIKE '%Bulk%' 
         OR name LIKE '%Mini Pouch%'
    `);
  } catch (err) {
    console.log('Legacy cleanup note:', err.message);
  }

  // Migrate existing invoices to INV-YYYY-0001 format (e.g. INV-2026-0001)
  try {
    const existingInvs = await db.getAllAsync(
      `SELECT id, invoice_number, sale_date, created_at FROM invoices 
       ORDER BY datetime(created_at) ASC, id ASC`
    );
    if (existingInvs && existingInvs.length > 0) {
      let counter = 1;
      for (const inv of existingInvs) {
        // If not already in INV-YYYY-0001 format (e.g. INV-2026-0001)
        if (!/^INV-\d{4}-\d{4}$/.test(inv.invoice_number)) {
          const year = inv.sale_date ? inv.sale_date.substring(0, 4) : '2026';
          let candidate = `INV-${year}-${String(counter).padStart(4, '0')}`;
          
          while (existingInvs.some((other) => other.id !== inv.id && other.invoice_number === candidate)) {
            counter++;
            candidate = `INV-${year}-${String(counter).padStart(4, '0')}`;
          }

          await db.runAsync('UPDATE invoices SET invoice_number = ? WHERE id = ?', [
            candidate,
            inv.id,
          ]);
          inv.invoice_number = candidate;
          counter++;
        }
      }
    }
  } catch (err) {
    console.log('Invoice number format migration note:', err.message);
  }

  // Seed / update 50 BioEnhance spice products (10 items in each of 5 weight tiers: 50g, 100g, 250g, 500g, 1kg)
  const spiceCatalog = [
    { name: 'අමු තුනපහ', code: 'AMU-THUNA', prices: { 50: 160, 100: 300, 250: 700, 500: 1350, 1000: 2600 }, costs: { 50: 100, 100: 190, 250: 450, 500: 880, 1000: 1700 } },
    { name: 'බැදපු තුනපහ', code: 'BADAPU-THUNA', prices: { 50: 170, 100: 320, 250: 750, 500: 1450, 1000: 2800 }, costs: { 50: 110, 100: 200, 250: 480, 500: 950, 1000: 1850 } },
    { name: 'කළු කුඩු', code: 'KALU-KUDU', prices: { 50: 180, 100: 340, 250: 800, 500: 1550, 1000: 3000 }, costs: { 50: 115, 100: 215, 250: 510, 500: 1000, 1000: 1950 } },
    { name: 'කෑලි මිරිස්', code: 'KAELI-MIRIS', prices: { 50: 180, 100: 350, 250: 820, 500: 1600, 1000: 3100 }, costs: { 50: 120, 100: 230, 250: 540, 500: 1050, 1000: 2050 } },
    { name: 'අබ කුඩු', code: 'ABA-KUDU', prices: { 50: 150, 100: 280, 250: 650, 500: 1250, 1000: 2400 }, costs: { 50: 95, 100: 180, 250: 420, 500: 800, 1000: 1550 } },
    { name: 'ගම්මිරිස් කුඩු', code: 'GAMMIRIS-KUDU', prices: { 50: 290, 100: 550, 250: 1300, 500: 2500, 1000: 4900 }, costs: { 50: 190, 100: 380, 250: 890, 500: 1700, 1000: 3300 } },
    { name: 'කොත්තමල්ලි කුඩු', code: 'KOTHAMALLI-KUDU', prices: { 50: 140, 100: 260, 250: 600, 500: 1150, 1000: 2200 }, costs: { 50: 85, 100: 165, 250: 380, 500: 730, 1000: 1400 } },
    { name: 'කහ කුඩු', code: 'KAHA-KUDU', prices: { 50: 240, 100: 450, 250: 950, 500: 1850, 1000: 3600 }, costs: { 50: 155, 100: 300, 250: 650, 500: 1250, 1000: 2400 } },
    { name: 'මිරිස් කුඩු', code: 'MIRIS-KUDU', prices: { 50: 210, 100: 400, 250: 950, 500: 1850, 1000: 3600 }, costs: { 50: 140, 100: 280, 250: 660, 500: 1280, 1000: 2500 } },
    { name: 'කලු අබ', code: 'KALU-ABA', prices: { 50: 130, 100: 240, 250: 550, 500: 1050, 1000: 2000 }, costs: { 50: 80, 100: 150, 250: 350, 500: 670, 1000: 1300 } },
  ];

  const WEIGHT_TIERS = [
    { grams: 50, label: '50g', defaultStock: 10 },
    { grams: 100, label: '100g', defaultStock: 10 },
    { grams: 250, label: '250g', defaultStock: 10 },
    { grams: 500, label: '500g', defaultStock: 10 },
    { grams: 1000, label: '1kg', defaultStock: 10 },
  ];

  // Delete legacy products if not already migrated to the 50 products catalog
  try {
    const hasSeeded50 = await db.getFirstAsync(
      "SELECT value FROM app_settings WHERE key = 'seeded_50_spices_v3'"
    );
    if (!hasSeeded50) {
      await db.runAsync('DELETE FROM products;');
      await db.runAsync("DELETE FROM stock_movements;");
      await db.runAsync("DELETE FROM damaged_items;");
      await db.runAsync(
        "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('seeded_50_spices_v3', 'true')"
      );
      console.log('🗑️ Legacy products deleted, seeding 50 fresh spice products with 10 count each...');
    }
  } catch (err) {
    console.log('Product wipe note:', err.message);
  }

  // Full clean slate wipe: Reset today sold, invoices, receipts, payment summaries, damages, stock movements to 0
  try {
    const hasFreshStart = await db.getFirstAsync(
      "SELECT value FROM app_settings WHERE key = 'full_clean_slate_v1'"
    );
    if (!hasFreshStart) {
      await db.runAsync('DELETE FROM invoices;');
      await db.runAsync('DELETE FROM invoice_items;');
      await db.runAsync('DELETE FROM receipts;');
      await db.runAsync('DELETE FROM daily_summary;');
      await db.runAsync('DELETE FROM stock_movements;');
      await db.runAsync('DELETE FROM damaged_items;');
      await db.runAsync('UPDATE customers SET total_purchases = 0, total_spent = 0;');
      await db.runAsync(
        "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('full_clean_slate_v1', 'true')"
      );
      console.log('🧹 [DB FRESH START] Wiped all past invoices, receipts, and summaries to 0');
    }
  } catch (err) {
    console.log('Clean slate wipe error:', err.message);
  }

  // Clean up legacy mock/test users so only Charith (Admin) and Kavi (Sales Rep) remain
  try {
    await db.runAsync(`
      DELETE FROM users 
      WHERE LOWER(TRIM(employee_id)) NOT IN ('charith', 'admin', 'kavi');
    `);
    console.log('👥 Cleaned legacy users from users table');
  } catch (err) {
    console.log('Legacy user cleanup note:', err.message);
  }


  let itemCounter = 1;
  for (const spice of spiceCatalog) {
    for (const tier of WEIGHT_TIERS) {
      const prodId = `prod-${spice.code.toLowerCase()}-${tier.label}`;
      const prodName = spice.name;
      const desc = `පිරිසිදු ස්වාභාවික ${spice.name} (${tier.label})`;
      const price = spice.prices[tier.grams] || 100;
      const cost = spice.costs[tier.grams] || 50;
      const stock = 10;
      const qrCode = `BIO-${spice.name} ${tier.label}-${String(itemCounter).padStart(3, '0')}`;
      const barcode = `47900${String(itemCounter).padStart(5, '0')}`;
      const batchNo = `BATCH-${spice.name}-${tier.label}-2026`;

      await db.runAsync(
        `INSERT OR REPLACE INTO products
          (id, name, description, weight_grams, selling_price, cost_price, stock_quantity, low_stock_threshold, qr_code, barcode, batch_no, category, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [prodId, prodName, desc, tier.grams, price, cost, stock, 2, qrCode, barcode, batchNo, spice.name]
      );
      itemCounter++;
    }
  }

  // Force all existing products to stock_quantity = 10 and low_stock_threshold = 2
  await db.runAsync('UPDATE products SET stock_quantity = 10, low_stock_threshold = 2;');
  console.log(`✅ 50 Sinhala spice products seeded/updated successfully (${itemCounter - 1} items with 10 count each)`);

  // Default app settings
  const settings = [
    ['daily_target', '50000'],
    ['shop_name', 'BioEnhance'],
    ['shop_phone', ''],
    ['shop_address', ''],
    ['currency_symbol', 'Rs.'],
    ['db_version', '1'],
  ];
  for (const [key, value] of settings) {
    await db.runAsync(
      'INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)',
      [key, value]
    );
  }
};

export default { initDatabase, getDB };
