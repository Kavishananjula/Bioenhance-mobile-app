// src/api/authAPI.js

import api from './axiosConfig';

export const authAPI = {
  login: (employeeId, password) =>
    api.post('/auth/login', { employee_id: employeeId, password }),

  logout: () =>
    api.post('/auth/logout'),

  getMe: () =>
    api.get('/auth/me'),

  changePassword: (currentPassword, newPassword) =>
    api.post('/auth/change-password', { currentPassword, newPassword }),

  forgotPassword: (employeeId) =>
    api.post('/auth/forgot-password', { employee_id: employeeId }),
};