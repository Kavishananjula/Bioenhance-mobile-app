// src/screens/admin/AdminDashboardScreen.js
// Executive Admin Dashboard: Web UI-inspired management center optimized for mobile

import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Image,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions, useFocusEffect } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { AuthContext } from '../../context/AuthContext';
import { reportDB } from '../../database/reportDB';
import { productDB } from '../../database/productDB';
import { invoiceDB } from '../../database/invoiceDB';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency } from '../../utils/helpers';
import CustomCard from '../../components/common/CustomCard';
import Badge from '../../components/common/Badge';
import { pullInvoicesFromCloud } from '../../services/firebaseSyncService';
import Toast from 'react-native-toast-message';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const AdminDashboardScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { user, logout } = useContext(AuthContext);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const [recentInvoices, setRecentInvoices] = useState([]);

  const loadDashboardData = useCallback(async (shouldPullCloud = true) => {
    try {
      // 1. If online and Firebase configured, auto-pull any recent sales made by users on their phones
      if (shouldPullCloud) {
        try {
          await Promise.race([
            pullInvoicesFromCloud(),
            new Promise((resolve) => setTimeout(resolve, 2500)),
          ]);
        } catch (_) {}
      }

      // 2. Fetch fresh live SQLite metrics
      const [daily, allProds, lowStock, invoices] = await Promise.all([
        reportDB.getDailySummary(),
        productDB.getAllProductsAdmin(),
        productDB.getLowStockProducts(),
        invoiceDB.getInvoices({ limit: 5 }),
      ]);
      setSummary(daily);
      setProducts(allProds || []);
      setLowStockProducts(lowStock || []);
      setRecentInvoices(invoices || []);
    } catch (error) {
      console.log('Admin dashboard load error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setSyncingCloud(false);
    }
  }, []);

  const handleManualCloudSync = async () => {
    try {
      setSyncingCloud(true);
      Toast.show({
        type: 'info',
        text1: '☁️ Online Syncing...',
        text2: 'Checking for sales made on user phones...',
      });
      const res = await pullInvoicesFromCloud();
      await loadDashboardData(false);
      Toast.show({
        type: 'success',
        text1: 'Online Data Updated',
        text2: res.message || 'Latest sales data synced from cloud!',
      });
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Sync Note', text2: 'Working offline' });
    } finally {
      setSyncingCloud(false);
    }
  };

  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  useEffect(() => {
    loadDashboardData(true);
  }, [loadDashboardData]);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData(true);
    }, [loadDashboardData])
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDateTime = (date) => {
    try {
      const options = { day: '2-digit', month: 'short', year: 'numeric' };
      const dateStr = date.toLocaleDateString('en-GB', options);
      const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `${dateStr} • ${timeStr}`;
    } catch {
      return date.toLocaleDateString();
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData(true);
  };

  const totalStockPackets = products.reduce(
    (sum, p) => sum + (p.stock_quantity || 0),
    0
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1B5E20" />

      {/* Header Banner */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <View style={styles.headerTop}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFFFFF' }}
              resizeMode="contain"
            />
            <View style={{ flex: 1 }}>
              <View style={styles.badgeRow}>
                <Text style={styles.appTitle}>BioEnhance</Text>
                <View style={styles.adminPill}>
                  <Text style={styles.adminPillText}>ADMIN CONSOLE</Text>
                </View>
              </View>
              <Text style={styles.welcomeSubtitle}>
                Offline Business Management System
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={() => {
                Alert.alert(
                  'Log Out',
                  'Are you sure you want to log out from Admin Console?',
                  [
                    { text: 'No', style: 'cancel' },
                    { text: 'OK', style: 'destructive', onPress: logout },
                  ]
                );
              }}
              activeOpacity={0.8}>
              <Icon name="log-out" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Summary Pill Bar */}
        <View style={styles.quickBar}>
          <View style={styles.quickBarItem}>
            <Text style={styles.quickBarLabel}>Operator</Text>
            <Text style={styles.quickBarVal}>{user?.full_name || 'Admin'}</Text>
          </View>
          <View style={styles.quickDivider} />
          <View style={styles.quickBarItem}>
            <Text style={styles.quickBarLabel}>Today's Date & Time</Text>
            <Text style={styles.quickBarVal}>
              📅 {formatDateTime(currentDateTime)}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 80 },
        ]}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled={true}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#2E7D32']}
          />
        }>
        {/* Section 1: Overview & Metrics (Udama Section) */}
        <Text style={styles.sectionTitle}>Overview & Metrics</Text>
        <View style={styles.metricsGrid}>
          {/* Card 1: Sales */}
          <View style={[styles.metricCard, { borderLeftColor: '#10B981' }]}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>TODAY'S SALES</Text>
              <View style={[styles.metricIconBox, { backgroundColor: '#D1FAE5' }]}>
                <Icon name="trending-up" size={18} color="#10B981" />
              </View>
            </View>
            <Text style={styles.metricValue}>
              {formatCurrency(summary?.today_sales_lkr !== undefined ? summary.today_sales_lkr : (summary?.total_sales_lkr || 0))}
            </Text>
            <Text style={styles.metricSub}>
              Target: {formatCurrency(summary?.daily_target_lkr || 50000)}
            </Text>
          </View>

          {/* Card 2: Invoices */}
          <View style={[styles.metricCard, { borderLeftColor: '#3B82F6' }]}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>INVOICES ISSUED</Text>
              <View style={[styles.metricIconBox, { backgroundColor: '#DBEAFE' }]}>
                <Icon name="file-text" size={18} color="#3B82F6" />
              </View>
            </View>
            <Text style={styles.metricValue}>{summary?.total_invoices || 0}</Text>
            <Text style={styles.metricSub}>
              {summary?.total_packages_sold || 0} packets sold
            </Text>
          </View>

          {/* Card 3: Products */}
          <View style={[styles.metricCard, { borderLeftColor: '#8B5CF6' }]}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>TOTAL PRODUCTS</Text>
              <View style={[styles.metricIconBox, { backgroundColor: '#EDE9FE' }]}>
                <Icon name="package" size={18} color="#8B5CF6" />
              </View>
            </View>
            <Text style={styles.metricValue}>{products.length}</Text>
            <Text style={styles.metricSub}>{totalStockPackets} units in stock</Text>
          </View>

          {/* Card 4: Low Stock Alert */}
          <View
            style={[
              styles.metricCard,
              {
                borderLeftColor:
                  lowStockProducts.length > 0 ? '#EF4444' : '#10B981',
              },
            ]}>
            <View style={styles.metricHeader}>
              <Text style={styles.metricLabel}>STOCK ALERTS</Text>
              <View
                style={[
                  styles.metricIconBox,
                  {
                    backgroundColor:
                      lowStockProducts.length > 0 ? '#FEE2E2' : '#D1FAE5',
                  },
                ]}>
                <Icon
                  name={lowStockProducts.length > 0 ? 'alert-triangle' : 'check'}
                  size={18}
                  color={lowStockProducts.length > 0 ? '#EF4444' : '#10B981'}
                />
              </View>
            </View>
            <Text
              style={[
                styles.metricValue,
                lowStockProducts.length > 0 && { color: '#DC2626' },
              ]}>
              {lowStockProducts.length}
            </Text>
            <Text style={styles.metricSub}>
              {lowStockProducts.length > 0 ? 'Items need restock' : 'All stocks healthy'}
            </Text>
          </View>
        </View>

        {/* Section 2: Admin Controls & Operations (2-Column Grid - 2 Peththata) */}
        <View style={styles.catSectionHeader}>
          <Text style={styles.sectionTitleNoMargin}>Admin Controls & Operations</Text>
          <TouchableOpacity onPress={() => navigation.navigate('AdminHubTab')}>
            <Text style={styles.viewAllText}>All Modules →</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.operationsGrid}>
          {/* Action 1: Add Product & QR */}
          <TouchableOpacity
            style={[styles.opCard, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}
            onPress={() => navigation.navigate('ProductsTab', { screen: 'AddProduct' })}
            activeOpacity={0.85}>
            <View style={[styles.opIconCircle, { backgroundColor: '#22C55E' }]}>
              <Icon name="plus-circle" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.opCardContent}>
              <Text style={styles.opTitle}>Add Item & QR</Text>
              <Text style={styles.opDesc} numberOfLines={2}>
                Create item & print QR code
              </Text>
            </View>
          </TouchableOpacity>

          {/* Action 2: Stock Management */}
          <TouchableOpacity
            style={[styles.opCard, { backgroundColor: '#FAF5FF', borderColor: '#E9D5FF' }]}
            onPress={() => navigation.navigate('StockTab')}
            activeOpacity={0.85}>
            <View style={[styles.opIconCircle, { backgroundColor: '#A855F7' }]}>
              <Icon name="layers" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.opCardContent}>
              <Text style={styles.opTitle}>Stock Control</Text>
              <Text style={styles.opDesc} numberOfLines={2}>
                Restock & audit batches
              </Text>
            </View>
          </TouchableOpacity>

          {/* Action 3: Products Catalog */}
          <TouchableOpacity
            style={[styles.opCard, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
            onPress={() => navigation.navigate('ProductsTab', { screen: 'Products' })}
            activeOpacity={0.85}>
            <View style={[styles.opIconCircle, { backgroundColor: '#3B82F6' }]}>
              <Icon name="grid" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.opCardContent}>
              <Text style={styles.opTitle}>Product Catalog</Text>
              <Text style={styles.opDesc} numberOfLines={2}>
                View all items & pricing
              </Text>
            </View>
          </TouchableOpacity>

          {/* Action 4: Billing POS Terminal */}
          <TouchableOpacity
            style={[styles.opCard, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}
            onPress={() => navigation.navigate('BillingTab')}
            activeOpacity={0.85}>
            <View style={[styles.opIconCircle, { backgroundColor: '#F59E0B' }]}>
              <Icon name="shopping-cart" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.opCardContent}>
              <Text style={styles.opTitle}>Billing POS</Text>
              <Text style={styles.opDesc} numberOfLines={2}>
                Scan QR & instant bill
              </Text>
            </View>
          </TouchableOpacity>

          {/* Action 5: Master Invoices */}
          <TouchableOpacity
            style={[styles.opCard, { backgroundColor: '#FFF7ED', borderColor: '#FED7AA' }]}
            onPress={() => navigation.navigate('AdminHubTab', { screen: 'AdminInvoices' })}
            activeOpacity={0.85}>
            <View style={[styles.opIconCircle, { backgroundColor: '#F97316' }]}>
              <Icon name="file-text" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.opCardContent}>
              <Text style={styles.opTitle}>Master Invoices</Text>
              <Text style={styles.opDesc} numberOfLines={2}>
                Bills history & reprint
              </Text>
            </View>
          </TouchableOpacity>

          {/* Action 6: Sales Analytics & Reports */}
          <TouchableOpacity
            style={[styles.opCard, { backgroundColor: '#ECFEFF', borderColor: '#A5F3FC' }]}
            onPress={() => navigation.navigate('AdminHubTab', { screen: 'AdminReports' })}
            activeOpacity={0.85}>
            <View style={[styles.opIconCircle, { backgroundColor: '#06B6D4' }]}>
              <Icon name="pie-chart" size={18} color="#FFFFFF" />
            </View>
            <View style={styles.opCardContent}>
              <Text style={styles.opTitle}>Reports & Sales</Text>
              <Text style={styles.opDesc} numberOfLines={2}>
                Analytics & performance
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Section 3: Executive Admin Categories - Matching Web Admin Panel */}
        <View style={styles.catSectionHeader}>
          <Text style={styles.sectionTitleNoMargin}>Executive Control Categories</Text>
          <TouchableOpacity onPress={() => navigation.navigate('AdminHubTab')}>
            <Text style={styles.viewAllText}>View All Hub →</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.adminCategoriesGrid}>
          {/* Category: MAIN */}
          <TouchableOpacity
            style={[styles.catCard, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}
            onPress={() => navigation.navigate('ProductsTab')}
            activeOpacity={0.85}>
            <View style={[styles.catIconPill, { backgroundColor: '#DCFCE7' }]}>
              <Icon name="package" size={16} color="#16A34A" />
            </View>
            <Text style={[styles.catTitle, { color: '#15803D' }]}>MAIN</Text>
            <Text style={styles.catItemsText}>Products • Stock • QR</Text>
          </TouchableOpacity>

          {/* Category: SALES */}
          <TouchableOpacity
            style={[styles.catCard, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
            onPress={() => navigation.navigate('AdminHubTab', { screen: 'AdminSales' })}
            activeOpacity={0.85}>
            <View style={[styles.catIconPill, { backgroundColor: '#DBEAFE' }]}>
              <Icon name="trending-up" size={16} color="#2563EB" />
            </View>
            <Text style={[styles.catTitle, { color: '#1D4ED8' }]}>SALES</Text>
            <Text style={styles.catItemsText}>Sales • Invoices • Orders • Returns</Text>
          </TouchableOpacity>

          {/* Category: FINANCE */}
          <TouchableOpacity
            style={[styles.catCard, { backgroundColor: '#FAF5FF', borderColor: '#E9D5FF' }]}
            onPress={() => navigation.navigate('AdminHubTab', { screen: 'AdminWallets' })}
            activeOpacity={0.85}>
            <View style={[styles.catIconPill, { backgroundColor: '#F3E8FF' }]}>
              <Icon name="credit-card" size={16} color="#9333EA" />
            </View>
            <Text style={[styles.catTitle, { color: '#7E22CE' }]}>FINANCE</Text>
            <Text style={styles.catItemsText}>Wallets • Profit • Receipts • Expenses</Text>
          </TouchableOpacity>

          {/* Category: PEOPLE & OPERATIONS */}
          <TouchableOpacity
            style={[styles.catCard, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}
            onPress={() => navigation.navigate('AdminHubTab', { screen: 'AdminCustomers' })}
            activeOpacity={0.85}>
            <View style={[styles.catIconPill, { backgroundColor: '#FEF3C7' }]}>
              <Icon name="users" size={16} color="#D97706" />
            </View>
            <Text style={[styles.catTitle, { color: '#B45309' }]}>PEOPLE & OPS</Text>
            <Text style={styles.catItemsText}>Users • Clients • Sourcing • Packing</Text>
          </TouchableOpacity>
        </View>

        {/* Low Stock Warning Banner */}
        {lowStockProducts.length > 0 && (
          <View style={styles.warningContainer}>
            <View style={styles.warningHeader}>
              <Icon name="alert-circle" size={20} color="#DC2626" />
              <Text style={styles.warningTitle}>
                Low Stock Warnings ({lowStockProducts.length} items)
              </Text>
            </View>
            {lowStockProducts.map((p) => (
              <View key={p.id} style={styles.lowStockRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lowStockName}>{p.name}</Text>
                  <Text style={styles.lowStockSub}>
                    Batch: {p.batch_no || 'N/A'} • Threshold: {p.low_stock_threshold}
                  </Text>
                </View>
                <Badge
                  text={`${p.stock_quantity} left`}
                  type="danger"
                  size="small"
                />
                <TouchableOpacity
                  style={styles.miniRestockBtn}
                  onPress={() => navigation.navigate('StockTab')}>
                  <Text style={styles.miniRestockText}>Restock</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Recent Invoices List */}
        <View style={styles.recentSection}>
          <View style={styles.recentHeader}>
            <Text style={styles.sectionTitleNoMargin}>Recent Transactions</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('AdminHubTab', { screen: 'AdminInvoices' })}>
              <Text style={styles.viewAllText}>View All →</Text>
            </TouchableOpacity>
          </View>

          {recentInvoices.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No invoices issued yet today.</Text>
            </View>
          ) : (
            recentInvoices.map((inv) => (
              <View key={inv.id} style={styles.invoiceItem}>
                <View style={styles.invoiceIconBox}>
                  <Icon name="check-circle" size={16} color="#10B981" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.invoiceNum}>{inv.invoice_number}</Text>
                  <Text style={styles.invoiceCust}>
                    {inv.customer_name} • {inv.payment_method?.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.invoiceAmount}>
                  {formatCurrency(inv.total_amount)}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  header: {
    backgroundColor: '#1E6F2B',
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  adminPill: {
    backgroundColor: '#FFD54F',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  adminPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1B5E20',
  },
  welcomeSubtitle: {
    fontSize: 13,
    color: '#E8F5E9',
    marginTop: 2,
    fontWeight: '500',
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  quickBarItem: {
    flex: 1,
  },
  quickBarLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.75)',
    fontWeight: '500',
  },
  quickBarVal: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
    marginTop: 1,
  },
  quickDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    marginHorizontal: 12,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F2937',
    marginTop: 8,
    marginBottom: 12,
  },
  sectionTitleNoMargin: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1F2937',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  metricCard: {
    width: (SCREEN_WIDTH - 44) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  metricIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  metricSub: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 4,
    fontWeight: '500',
  },
  operationsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  opCard: {
    width: '48.5%',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    minHeight: 125,
    justifyContent: 'space-between',
  },
  opIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  opCardContent: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  opTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 3,
    lineHeight: 17,
  },
  opDesc: {
    fontSize: 10.5,
    color: '#4B5563',
    lineHeight: 14,
  },
  warningContainer: {
    backgroundColor: '#FEF2F2',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    marginBottom: 20,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  warningTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DC2626',
  },
  lowStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#FEE2E2',
    gap: 8,
  },
  lowStockName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  lowStockSub: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  miniRestockBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  miniRestockText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  recentSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewAllText: {
    fontSize: 13,
    color: '#1E6F2B',
    fontWeight: '700',
  },
  emptyBox: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  invoiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  invoiceIconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  invoiceNum: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111827',
  },
  invoiceCust: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 1,
  },
  invoiceAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E6F2B',
  },
  backupCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    elevation: 1,
  },
  backupIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  backupDesc: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 2,
  },
  catSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 10,
  },
  adminCategoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  catCard: {
    width: '48.5%',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  catIconPill: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  catTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  catItemsText: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 2,
    lineHeight: 14,
  },
});

export default AdminDashboardScreen;
