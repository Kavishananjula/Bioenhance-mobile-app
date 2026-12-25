// src/utils/constants.js

const DEFAULT_API_BASE_URL = 'https://api.bioenhanceinfo.lk/api';
const DEFAULT_SOCKET_URL = 'https://api.bioenhanceinfo.lk';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL;

export const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL || DEFAULT_SOCKET_URL;

export const STORAGE_KEYS = {
  AUTH_TOKEN: '@auth_token',
  REFRESH_TOKEN: '@refresh_token',
  USER_DATA: '@user_data',
  PRINTER_TYPE: '@printer_type',
  PRINTER_NAME: '@printer_name',
  PRINTER_PAPER_SIZE: '@printer_paper_size',
  PRINTER_METHOD: '@printer_method',
  PRINTER_AUTO_PRINT: '@printer_auto_print',
  PRINTER_IP: '@printer_ip',
  PRINTER_PORT: '@printer_port',
  CART_DATA: '@cart_data',
  REMEMBER_ME: '@remember_me',
};

export const PAYMENT_METHODS = [
  { label: 'Cash', value: 'cash' },
  { label: 'Card', value: 'card' },
  { label: 'Bank Transfer', value: 'bank_transfer' },
  { label: 'Credit', value: 'credit' },
];

export const RECEIPT_PAYMENT_METHODS = [
  { label: 'Cash Deposit', value: 'cash_deposit' },
  { label: 'Bank Transfer', value: 'bank_transfer' },
  { label: 'Cheque', value: 'cheque' },
  { label: 'Online Payment', value: 'online' },
];

export const ID_TYPES = [
  { label: 'NIC', value: 'nic' },
  { label: 'Passport', value: 'passport' },
  { label: 'Driving License', value: 'driving_license' },
  { label: 'Other', value: 'other' },
];

export const PACKAGE_WEIGHTS = [
  { label: '50g', value: 50 },
  { label: '100g', value: 100 },
  { label: '250g', value: 250 },
  { label: '350g', value: 350 },
  { label: '500g', value: 500 },
  { label: '1kg', value: 1000 },
];
