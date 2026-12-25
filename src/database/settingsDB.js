// src/database/settingsDB.js
// App settings read/write and database backup/restore

import { getDB } from './db';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// ─────────────────────────────────────────────────────────────────────────────
// APP SETTINGS
// ─────────────────────────────────────────────────────────────────────────────

export const getSetting = async (key, defaultValue = null) => {
  const db = getDB();
  const row = await db.getFirstAsync(
    'SELECT value FROM app_settings WHERE key = ?', [key]
  );
  return row?.value ?? defaultValue;
};

export const setSetting = async (key, value) => {
  const db = getDB();
  await db.runAsync(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES (?, ?, datetime('now','localtime'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, String(value)]
  );
};

export const getAllSettings = async () => {
  const db = getDB();
  const rows = await db.getAllAsync('SELECT key, value FROM app_settings');
  const result = {};
  for (const r of rows) result[r.key] = r.value;
  return result;
};

// ─────────────────────────────────────────────────────────────────────────────
// DATABASE BACKUP (Export as JSON)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Exports the entire database as a JSON file and opens the share sheet.
 * The user can save it to Google Drive, send by email, etc.
 * Network is NOT required — uses Android's share intent.
 */
export const exportDatabaseBackup = async () => {
  const db = getDB();

  // Collect all tables
  const tables = ['products', 'customers', 'invoices', 'invoice_items',
                  'stock_movements', 'app_settings', 'daily_summary', 'users'];

  const backup = {
    version: 1,
    exported_at: new Date().toISOString(),
    app: 'BioEnhanceApp',
    data: {},
  };

  for (const table of tables) {
    if (table === 'users') {
      // Export users without password hashes for security
      backup.data[table] = await db.getAllAsync(
        'SELECT id, employee_id, full_name, role, created_at FROM users'
      );
    } else {
      backup.data[table] = await db.getAllAsync(`SELECT * FROM ${table}`);
    }
  }

  const jsonString = JSON.stringify(backup, null, 2);
  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = `BioEnhance_Backup_${dateStr}.json`;
  const filePath = `${FileSystem.documentDirectory}${fileName}`;

  await FileSystem.writeAsStringAsync(filePath, jsonString, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error('Sharing is not available on this device');
  }

  await Sharing.shareAsync(filePath, {
    mimeType: 'application/json',
    dialogTitle: 'Save BioEnhance Backup',
  });

  return { success: true, fileName, path: filePath };
};

/**
 * Import/restore from a JSON backup file.
 * WARNING: This replaces existing data for matching records (INSERT OR REPLACE).
 * Users table is skipped for safety (passwords would be missing from backup).
 */
export const importDatabaseBackup = async (jsonString) => {
  const db = getDB();

  let backup;
  try {
    backup = JSON.parse(jsonString);
  } catch {
    throw new Error('Invalid backup file — could not parse JSON');
  }

  if (!backup.data || backup.app !== 'BioEnhanceApp') {
    throw new Error('Invalid backup file — not a BioEnhanceApp backup');
  }

  const importableTables = [
    'products', 'customers', 'invoices', 'invoice_items',
    'stock_movements', 'app_settings', 'daily_summary',
  ];

  let importedCount = 0;

  await db.withTransactionAsync(async () => {
    for (const table of importableTables) {
      const rows = backup.data[table];
      if (!Array.isArray(rows) || rows.length === 0) continue;

      for (const row of rows) {
        const cols = Object.keys(row);
        const placeholders = cols.map(() => '?').join(', ');
        const values = cols.map(c => row[c]);
        await db.runAsync(
          `INSERT OR REPLACE INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`,
          values
        );
        importedCount++;
      }
    }
  });

  return { success: true, importedCount };
};

export const settingsDB = {
  getSetting, setSetting, getAllSettings,
  exportDatabaseBackup, importDatabaseBackup,
};
export default settingsDB;
