// src/utils/formatters.js

// Format weight display
export const formatWeight = (grams) => {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(1)}kg`;
  }
  return `${grams}g`;
};

// Format percentage with color
export const getPercentageColor = (percentage) => {
  if (percentage >= 90) return '#10B981'; // Green
  if (percentage >= 70) return '#F59E0B'; // Amber
  if (percentage >= 50) return '#F97316'; // Orange
  return '#EF4444'; // Red
};

// Format status badge
export const getStatusConfig = (status) => {
  const configs = {
    paid: { label: 'Paid (සම්පූර්ණයි)', color: '#10B981', bg: '#D1FAE5' },
    pending: { label: 'Pending', color: '#F59E0B', bg: '#FEF3C7' },
    partial: { label: 'Partial Due (අර්ධ/ණය)', color: '#D97706', bg: '#FEF3C7' },
    due: { label: 'Credit (ණය)', color: '#EF4444', bg: '#FEE2E2' },
    credit: { label: 'Credit (ණය)', color: '#EF4444', bg: '#FEE2E2' },
    verified: { label: 'Verified', color: '#10B981', bg: '#D1FAE5' },
    rejected: { label: 'Rejected', color: '#EF4444', bg: '#FEE2E2' },
    settled: { label: 'Settled', color: '#10B981', bg: '#D1FAE5' },
    active: { label: 'Active', color: '#10B981', bg: '#D1FAE5' },
    inactive: { label: 'Inactive', color: '#9CA3AF', bg: '#F3F4F6' },
  };
  return configs[status] || { label: status, color: '#6B7280', bg: '#F3F4F6' };
};

// Format transaction type
export const getTransactionConfig = (type) => {
  const configs = {
    commission_credit: { label: 'Commission', icon: 'trending-up', color: '#10B981', prefix: '+' },
    profit_share_credit: { label: 'Profit Share', icon: 'gift', color: '#10B981', prefix: '+' },
    purchase_deduction: { label: 'Purchase', icon: 'shopping-cart', color: '#EF4444', prefix: '-' },
    withdrawal: { label: 'Withdrawal', icon: 'arrow-down-circle', color: '#EF4444', prefix: '-' },
    adjustment: { label: 'Adjustment', icon: 'edit', color: '#3B82F6', prefix: '' },
    bonus: { label: 'Bonus', icon: 'star', color: '#F59E0B', prefix: '+' },
  };
  return configs[type] || { label: type, icon: 'circle', color: '#6B7280', prefix: '' };
};