// src/api/reportAPI.js

import api from './axiosConfig';

export const reportAPI = {
  getMyDailySummary: () =>
    api.get('/daily-summary/my-today'),

  getMyDailyHistory: (params) =>
    api.get('/daily-summary/my-history', { params }),

  getMyWeeklyReports: () =>
    api.get('/reports/weekly/my'),

  getMyMonthlyReports: () =>
    api.get('/reports/monthly/my'),

  getMyPaymentDue: () =>
    api.get('/payments/my-due'),
};