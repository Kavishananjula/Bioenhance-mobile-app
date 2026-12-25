// src/api/invoiceAPI.js

import api from './axiosConfig';

export const invoiceAPI = {
  createInvoice: (invoiceData) =>
    api.post('/invoices', invoiceData),

  getMyTodayInvoices: () =>
    api.get('/invoices/my-today'),

  getMyInvoices: (params) =>
    api.get('/invoices/my-history', { params }),

  getInvoiceById: (id) =>
    api.get(`/invoices/${id}`),

  reprintInvoice: (id) =>
    api.post(`/invoices/${id}/reprint`),
};