// src/utils/helpers.js

import moment from 'moment';

// ─────────────────────────────────────────────────────────────────────────────
// ID GENERATION — used by all database modules
// ─────────────────────────────────────────────────────────────────────────────

/** Generate a unique ID string with an optional prefix (e.g. 'prod', 'inv') */
export const generateId = (prefix = 'id') => {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${timestamp}-${random}`;
};

// Format currency
export const formatCurrency = (amount) => {
  if (!amount) return 'Rs. 0.00';
  return `Rs. ${parseFloat(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

// Format number with commas
export const formatNumber = (num) => {
  if (!num) return '0';
  return parseFloat(num).toLocaleString('en-US');
};

// Format date
export const formatDate = (date, format = 'YYYY-MM-DD') => {
  return moment(date).format(format);
};

// Format date time
export const formatDateTime = (date) => {
  return moment(date).format('YYYY-MM-DD hh:mm A');
};

// Get relative time
export const getRelativeTime = (date) => {
  return moment(date).fromNow();
};

// Calculate percentage
export const calculatePercentage = (value, total) => {
  if (!total || total === 0) return 0;
  return Math.round((value / total) * 100);
};

// Generate invoice number
export const generateInvoiceNumber = () => {
  const year = moment().format('YYYY');
  const random = Math.floor(1 + Math.random() * 99).toString().padStart(4, '0');
  return `INV-${year}-${random}`;
};

// Truncate text
export const truncateText = (text, maxLength = 20) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

// Validate phone number
export const isValidPhone = (phone) => {
  const phoneRegex = /^(?:\+94|0)?[0-9]{9,10}$/;
  return phoneRegex.test(phone.replace(/[\s-]/g, ''));
};

// Validate NIC
export const isValidNIC = (nic) => {
  const oldNic = /^[0-9]{9}[vVxX]$/;
  const newNic = /^[0-9]{12}$/;
  return oldNic.test(nic) || newNic.test(nic);
};

// Get greeting based on time
export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

// Format weight (grams to human readable)
export const formatWeight = (grams) => {
  if (!grams && grams !== 0) return '';
  if (grams >= 1000) return `${(grams / 1000).toFixed(grams % 1000 === 0 ? 0 : 1)}kg`;
  return `${grams}g`;
};

// Get week dates
export const getCurrentWeekDates = () => {
  const start = moment().startOf('isoWeek');
  const end = moment().endOf('isoWeek');
  return {
    start: start.format('YYYY-MM-DD'),
    end: end.format('YYYY-MM-DD'),
    display: `${start.format('MMM DD')} - ${end.format('MMM DD, YYYY')}`,
  };
};

// Get month dates
export const getCurrentMonthDates = () => {
  const start = moment().startOf('month');
  const end = moment().endOf('month');
  return {
    start: start.format('YYYY-MM-DD'),
    end: end.format('YYYY-MM-DD'),
    display: moment().format('MMMM YYYY'),
  };
};