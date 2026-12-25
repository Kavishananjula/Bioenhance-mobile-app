// src/screens/admin/AdminHubScreen.js
// Executive Admin Hub: 1-to-1 Mobile layout of Web Admin Panel modules

import React, { useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Image,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { AuthContext } from '../../context/AuthContext';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import { colors, fonts, spacing } from '../../theme';

const ADMIN_SECTIONS = [
  {
    category: 'MAIN',
    description: 'Core inventory and operations',
    items: [
      {
        id: 'dashboard',
        title: 'Dashboard',
        subtitle: 'Executive overview, charts & KPIs',
        icon: 'activity',
        screen: 'AdminDashboard',
        color: '#1E6F2B',
        bgColor: '#ECFDF5',
        borderColor: '#A7F3D0',
      },
      {
        id: 'products',
        title: 'Products',
        subtitle: 'Manage catalog, prices & QR codes',
        icon: 'package',
        screen: 'Products',
        color: '#0284C7',
        bgColor: '#F0F9FF',
        borderColor: '#BAE6FD',
      },
      {
        id: 'stock',
        title: 'Stock',
        subtitle: 'Inventory levels, restock & movements',
        icon: 'layers',
        screen: 'StockManagement',
        color: '#7C3AED',
        bgColor: '#F5F3FF',
        borderColor: '#DDD6FE',
      },
    ],
  },
  {
    category: 'SALES',
    description: 'Orders, billing & field distribution',
    items: [
      {
        id: 'sales',
        title: 'Sales',
        subtitle: 'Daily transactions & rep leaderboards',
        icon: 'trending-up',
        screen: 'AdminSales',
        color: '#059669',
        bgColor: '#ECFDF5',
        borderColor: '#A7F3D0',
      },
      {
        id: 'invoices',
        title: 'Invoices',
        subtitle: 'All customer bills & PDF reprints',
        icon: 'file-text',
        screen: 'AdminInvoices',
        color: '#2563EB',
        bgColor: '#EFF6FF',
        borderColor: '#BFDBFE',
      },
      {
        id: 'orders',
        title: 'Orders',
        subtitle: 'Purchase orders & stock requests',
        icon: 'shopping-cart',
        screen: 'AdminPurchaseOrders',
        color: '#D97706',
        bgColor: '#FFFBEB',
        borderColor: '#FDE68A',
      },
      {
        id: 'returns',
        title: 'Returns',
        subtitle: 'Shelf returns & damaged goods',
        icon: 'rotate-ccw',
        screen: 'AdminReturns',
        color: '#DC2626',
        bgColor: '#FEF2F2',
        borderColor: '#FECACA',
      },
    ],
  },
  {
    category: 'FINANCE',
    description: 'Wallets, profit sharing & expenses',
    items: [
      {
        id: 'wallets',
        title: 'Wallets',
        subtitle: 'Rep wallet balances & cash adjustments',
        icon: 'credit-card',
        screen: 'AdminWallets',
        color: '#7C3AED',
        bgColor: '#F5F3FF',
        borderColor: '#DDD6FE',
      },
      {
        id: 'profit',
        title: 'Profit',
        subtitle: 'Net profit calculation & partner equity',
        icon: 'pie-chart',
        screen: 'AdminProfitDistribution',
        color: '#059669',
        bgColor: '#ECFDF5',
        borderColor: '#A7F3D0',
      },
      {
        id: 'receipts',
        title: 'Receipts',
        subtitle: 'Bank slip verification & handover approval',
        icon: 'check-square',
        screen: 'AdminReceipts',
        color: '#0284C7',
        bgColor: '#F0F9FF',
        borderColor: '#BAE6FD',
      },
      {
        id: 'expenses',
        title: 'Expenses',
        subtitle: 'Operational costs, transport & overheads',
        icon: 'dollar-sign',
        screen: 'AdminExpenses',
        color: '#E11D48',
        bgColor: '#FFF1F2',
        borderColor: '#FECDD3',
      },
    ],
  },
  {
    category: 'PEOPLE & OPERATIONS',
    description: 'Team, clients, suppliers & packaging',
    items: [
      {
        id: 'users',
        title: 'Users',
        subtitle: 'Staff accounts, roles & pass resets',
        icon: 'users',
        screen: 'UserManagement',
        color: '#2563EB',
        bgColor: '#EFF6FF',
        borderColor: '#BFDBFE',
      },
      {
        id: 'customers',
        title: 'Customers',
        subtitle: 'Retail stores, credit limits & debts',
        icon: 'shopping-bag',
        screen: 'AdminCustomers',
        color: '#0D9488',
        bgColor: '#F0FDFA',
        borderColor: '#99F6E4',
      },
      {
        id: 'suppliers',
        title: 'Suppliers',
        subtitle: 'Raw turmeric & packaging vendors',
        icon: 'truck',
        screen: 'AdminSuppliers',
        color: '#D97706',
        bgColor: '#FFFBEB',
        borderColor: '#FDE68A',
      },
      {
        id: 'group_purchases',
        title: 'Group Purchases',
        subtitle: 'Bulk farmer harvests & allocations',
        icon: 'grid',
        screen: 'AdminGroupPurchases',
        color: '#059669',
        bgColor: '#ECFDF5',
        borderColor: '#A7F3D0',
      },
      {
        id: 'packing',
        title: 'Packing',
        subtitle: 'Bulk to pouch packing & batch codes',
        icon: 'box',
        screen: 'AdminPackingSessions',
        color: '#7C3AED',
        bgColor: '#F5F3FF',
        borderColor: '#DDD6FE',
      },
      {
        id: 'reports',
        title: 'Reports',
        subtitle: 'Periodic sales analytics & exports',
        icon: 'bar-chart-2',
        screen: 'AdminReports',
        color: '#0284C7',
        bgColor: '#F0F9FF',
        borderColor: '#BAE6FD',
      },
      {
        id: 'printer',
        title: 'Thermal Printer',
        subtitle: 'Goojprt MTP-3B (80mm) POS',
        icon: 'printer',
        screen: 'PrinterSetup',
        color: '#0D9488',
        bgColor: '#F0FDFA',
        borderColor: '#99F6E4',
      },
      {
        id: 'firebase',
        title: 'Firebase Cloud',
        subtitle: 'Firestore & Storage backup sync',
        icon: 'cloud',
        screen: 'AdminFirebase',
        color: '#EA580C',
        bgColor: '#FFF7ED',
        borderColor: '#FED7AA',
      },
      {
        id: 'settings',
        title: 'Settings',
        subtitle: 'System configs, password & backups',
        icon: 'settings',
        screen: 'AdminSettings',
        color: '#4B5563',
        bgColor: '#F9FAFB',
        borderColor: '#E5E7EB',
      },
    ],
  },
];

const AdminHubScreen = ({ navigation }) => {
  const { user } = useContext(AuthContext);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1E6F2B" />

      {/* Header Banner */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFFFFF' }}
            resizeMode="contain"
          />
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle}>BioEnhance</Text>
            <Text style={styles.headerSubtitle}>Executive Mobile Control Center</Text>
          </View>
        </View>
        <View style={styles.roleBadge}>
          <Text style={styles.roleBadgeText}>ADMIN</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled={true}
        contentContainerStyle={styles.scrollContent}>
        {ADMIN_SECTIONS.map((sec, idx) => (
          <View key={idx} style={styles.sectionWrap}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionHeading}>{sec.category}</Text>
              <Text style={styles.sectionDesc}>{sec.description}</Text>
            </View>

            <View style={styles.grid}>
              {sec.items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.78}
                  style={[styles.menuCard, { borderColor: item.borderColor }]}
                  onPress={() => navigation.navigate(item.screen)}>
                  <View style={[styles.iconWrap, { backgroundColor: item.bgColor }]}>
                    <Icon name={item.icon} size={20} color={item.color} />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardSub} numberOfLines={2}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={16} color="#9CA3AF" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <View style={{ height: 110 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: '#1E6F2B',
    paddingHorizontal: spacing.base,
    paddingTop: 45,
    paddingBottom: spacing.base,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTextCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.bold,
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: fonts.size.xs,
    color: '#D1FAE5',
    marginTop: 2,
  },
  roleBadge: {
    backgroundColor: '#FFD54F',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: spacing.radius.full,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1E6F2B',
  },
  scrollContent: {
    padding: spacing.base,
  },
  sectionWrap: {
    marginBottom: spacing.lg,
  },
  sectionTitleRow: {
    marginBottom: spacing.sm,
  },
  sectionHeading: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.extraBold,
    color: '#4B5563',
    letterSpacing: 1.1,
  },
  sectionDesc: {
    fontSize: 11,
    color: colors.textLight,
    marginTop: 1,
  },
  grid: {
    gap: 8,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: spacing.radius.lg,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1.5,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardInfo: {
    flex: 1,
    marginRight: 8,
  },
  cardTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  cardSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
    lineHeight: 15,
  },
});

export default AdminHubScreen;
