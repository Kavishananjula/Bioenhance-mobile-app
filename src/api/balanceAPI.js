// src/api/balanceAPI.js

import api from './axiosConfig';

export const balanceAPI = {
  getMyBalance: () =>
    api.get('/user-balance/my'),

  getMyTransactions: (params) =>
    api.get('/user-balance/my/transactions', { params }),

  getMyPurchaseShares: () =>
    api.get('/purchase-orders/my'),
};