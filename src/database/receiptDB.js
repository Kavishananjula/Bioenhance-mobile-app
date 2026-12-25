// src/database/receiptDB.js
// Receipts management for offline bank slips, cash deposits, and payment proofs

import { getDB } from './db';
import { generateId } from '../utils/helpers';

export const saveReceipt = async ({
  amount,
  payment_method = 'bank_transfer',
  bank_name = '',
  reference_number = '',
  payment_date = null,
  image_uri = null,
  notes = '',
}) => {
  const db = getDB();
  const id = generateId('rcpt');
  const dateVal = payment_date || new Date().toISOString().split('T')[0];

  await db.runAsync(
    `INSERT INTO receipts
       (id, amount, payment_method, bank_name, reference_number, payment_date, image_uri, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      parseFloat(amount),
      payment_method,
      bank_name || null,
      reference_number || null,
      dateVal,
      image_uri || null,
      notes || null,
    ]
  );

  return await getReceiptById(id);
};

export const getAllReceipts = async (limit = 100) => {
  const db = getDB();
  return await db.getAllAsync(
    `SELECT * FROM receipts ORDER BY created_at DESC LIMIT ?`,
    [limit]
  );
};

export const getReceiptById = async (id) => {
  const db = getDB();
  return await db.getFirstAsync('SELECT * FROM receipts WHERE id = ?', [id]);
};

export const deleteReceipt = async (id) => {
  const db = getDB();
  await db.runAsync('DELETE FROM receipts WHERE id = ?', [id]);
};

export const receiptDB = {
  saveReceipt,
  getAllReceipts,
  getReceiptById,
  deleteReceipt,
};

export default receiptDB;
