// src/api/productAPI.js

import api from './axiosConfig';

export const productAPI = {
  getAllPackages: () =>
    api.get('/packages'),

  getPackageByQR: (qrValue) =>
    api.get(`/qr-codes/${qrValue}/scan`),

  getAvailableStock: () =>
    api.get('/packages/available-stock'),

  searchProduct: (query) =>
    api.get(`/packages/search?q=${query}`),
};