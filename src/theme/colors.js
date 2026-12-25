// src/theme/colors.js

const colors = {
  // Primary - Fresh Green (Turmeric/Herbal feel)
  primary: '#2E7D32',           // Dark Green
  primaryLight: '#4CAF50',      // Medium Green
  primaryLighter: '#81C784',    // Light Green
  primaryLightest: '#E8F5E9',   // Very Light Green BG

  // Secondary - Warm Gold (Turmeric color)
  secondary: '#F9A825',         // Gold/Turmeric
  secondaryLight: '#FFD54F',    // Light Gold
  secondaryLightest: '#FFF8E1', // Very Light Gold BG

  // Background
  background: '#F5F7FA',        // Light Gray BG
  surface: '#FFFFFF',           // White cards
  surfaceLight: '#FAFBFC',      // Slightly off-white

  // Text
  textPrimary: '#1A1A2E',       // Dark Navy (main text)
  textSecondary: '#6B7280',     // Gray text
  textLight: '#9CA3AF',         // Light gray text
  textWhite: '#FFFFFF',         // White text
  textOnPrimary: '#FFFFFF',     // Text on green BG
  white: '#FFFFFF',             // Pure White

  // Status Colors
  success: '#10B981',           // Green
  successLight: '#D1FAE5',      // Light Green BG
  warning: '#F59E0B',           // Amber
  warningLight: '#FEF3C7',      // Light Amber BG
  error: '#EF4444',             // Red
  errorLight: '#FEE2E2',        // Light Red BG
  info: '#3B82F6',              // Blue
  infoLight: '#DBEAFE',         // Light Blue BG

  // Borders & Dividers
  border: '#E5E7EB',            // Light gray border
  borderLight: '#F3F4F6',       // Very light border
  divider: '#E5E7EB',

  // Special
  shadow: 'rgba(0, 0, 0, 0.08)',
  overlay: 'rgba(0, 0, 0, 0.5)',
  ripple: 'rgba(46, 125, 50, 0.1)',

  // Card shadows
  cardShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },

  // Tab Bar
  tabActive: '#2E7D32',
  tabInactive: '#9CA3AF',
  tabBackground: '#FFFFFF',
};

export default colors;