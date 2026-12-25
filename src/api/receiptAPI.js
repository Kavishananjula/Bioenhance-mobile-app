// src/api/receiptAPI.js

import api from './axiosConfig';

export const receiptAPI = {
  uploadReceipt: (formData) =>
    api.post('/receipts/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  getMyReceipts: (params) =>
    api.get('/receipts/my', { params }),

  getReceiptById: (id) =>
    api.get(`/receipts/${id}`),
};