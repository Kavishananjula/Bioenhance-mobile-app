// src/api/customerAPI.js

import api from './axiosConfig';

export const customerAPI = {
  searchCustomer: (query) =>
    api.get(`/customers/search`, { params: query }),

  createCustomer: (customerData) =>
    api.post('/customers', customerData),

  getCustomerById: (id) =>
    api.get(`/customers/${id}`),

  getCustomerInvoices: (id) =>
    api.get(`/customers/${id}/invoices`),
};