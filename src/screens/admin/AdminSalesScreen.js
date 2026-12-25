// src/screens/admin/AdminSalesScreen.js
// Executive Sales Analytics & Transactions Screen for Mobile Admin

import React, { useState, useEffect, useContext, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { AuthContext } from '../../context/AuthContext';
import { reportDB } from '../../database/reportDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

const AdminSalesScreen = ({ navigation }) => {
  const { isAdmin } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterPeriod, setFilterPeriod] = useState('today'); // 'today' | 'week' | 'month' | 'all'
  const [searchQuery, setSearchQuery] = useState('');

  // Live loaded metrics directly from SQLite
  const [salesMetrics, setSalesMetrics] = useState({
    totalSales: 0,
    totalOrders: 0,
    cashAmount: 0,
    bankTransfer: 0,
  });

  const [salesList, setSalesList] = useState([]);

  const loadSalesData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await reportDB.getAdminFilteredReports({ period: filterPeriod });
      if (res) {
        setSalesMetrics({
          totalSales: res.summary?.total_sales || 0,
          totalOrders: res.summary?.total_invoices || 0,
          cashAmount: res.summary?.cash_sales || 0,
          bankTransfer: res.summary?.bank_sales || 0,
        });
        setSalesList(res.invoices || []);
      }
    } catch (err) {
      console.log('Error loading admin sales data:', err);
      setSalesMetrics({
        totalSales: 0,
        totalOrders: 0,
        cashAmount: 0,
        bankTransfer: 0,
      });
      setSalesList([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filterPeriod]);

  useEffect(() => {
    loadSalesData();
  }, [loadSalesData]);

  useFocusEffect(
    useCallback(() => {
      loadSalesData();
    }, [loadSalesData])
  );

  const filteredSales = salesList.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    const cust = (item.customer_name || item.customerName || '').toLowerCase();
    const inv = (item.invoice_number || item.invoiceNumber || '').toLowerCase();
    const rep = (item.rep_name || item.repName || '').toLowerCase();
    return cust.includes(q) || inv.includes(q) || rep.includes(q);
  });

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Sales Overview"
        subtitle="Revenue & Field Sales Tracking"
        showBack
        onBack={() => navigation.goBack()}
        rightIcon="file-text"
        onRightPress={() => navigation.navigate('AdminInvoices')}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadSalesData();
            }}
            colors={[colors.primary]}
          />
        }>
        {/* Period Selector Tabs */}
        <View style={styles.tabContainer}>
          {[
            { key: 'today', label: "Today" },
            { key: 'week', label: 'This Week' },
            { key: 'month', label: 'This Month' },
            { key: 'all', label: 'All Time' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabButton, filterPeriod === tab.key && styles.tabButtonActive]}
              onPress={() => setFilterPeriod(tab.key)}>
              <Text
                style={[styles.tabButtonText, filterPeriod === tab.key && styles.tabButtonTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Executive Revenue Card */}
        <View style={styles.metricsContainer}>
          <CustomCard style={styles.mainRevenueCard}>
            <View style={styles.revenueHeader}>
              <View>
                <Text style={styles.revenueLabel}>Total Gross Sales (මුළු අලෙවිය)</Text>
                <Text style={styles.revenueAmount}>{formatCurrency(salesMetrics.totalSales)}</Text>
              </View>
              <View style={styles.invoiceCountBadge}>
                <Icon name="file-text" size={13} color="#059669" />
                <Text style={styles.invoiceCountBadgeText}>
                  {salesMetrics.totalOrders} {salesMetrics.totalOrders === 1 ? 'Invoice' : 'Invoices'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.breakdownRow}>
              <View style={styles.breakdownItem}>
                <Text style={styles.breakdownLabel}>💵 Cash Sales</Text>
                <Text style={[styles.breakdownValue, { color: colors.success }]}>
                  {formatCurrency(salesMetrics.cashAmount)}
                </Text>
              </View>
              <View style={styles.breakdownItem}>
                <Text style={styles.breakdownLabel}>🏦 Bank / CDM</Text>
                <Text style={[styles.breakdownValue, { color: colors.info }]}>
                  {formatCurrency(salesMetrics.bankTransfer)}
                </Text>
              </View>
              <View style={styles.breakdownItem}>
                <Text style={styles.breakdownLabel}>📄 Total Bills</Text>
                <Text style={styles.breakdownValue}>{salesMetrics.totalOrders}</Text>
              </View>
            </View>
          </CustomCard>
        </View>

        {/* Quick Navigation Row */}
        <View style={styles.quickActionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}
            onPress={() => navigation.navigate('AdminInvoices')}>
            <Icon name="file-text" size={17} color="#2563EB" />
            <Text style={[styles.actionBtnText, { color: '#2563EB' }]}>All Invoices</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}
            onPress={() => navigation.navigate('AdminReports')}>
            <Icon name="bar-chart-2" size={17} color="#059669" />
            <Text style={[styles.actionBtnText, { color: '#059669' }]}>Reports & Reps</Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Icon name="search" size={18} color={colors.textLight} style={styles.searchIcon} />
          <TextInput
            placeholder="Search by customer, invoice or sales rep..."
            placeholderTextColor={colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="x" size={16} color={colors.textLight} />
            </TouchableOpacity>
          )}
        </View>

        {/* Sales List Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Transactions ({filteredSales.length})
          </Text>
          {salesMetrics.totalSales > 0 && (
            <Text style={styles.sectionTotalHint}>
              Total: {formatCurrency(salesMetrics.totalSales)}
            </Text>
          )}
        </View>

        {filteredSales.length === 0 ? (
          <EmptyState
            icon="shopping-bag"
            title="No Sales Found"
            message={
              searchQuery
                ? 'No transactions match your search query.'
                : 'No sales records found for this selected period.'
            }
          />
        ) : (
          filteredSales.map((sale) => {
            const payMethod = (sale.payment_method || sale.paymentMethod || 'cash').toLowerCase();
            const invNumber = sale.invoice_number || sale.invoiceNumber || 'INV';
            const custName = sale.customer_name || sale.customerName || 'Customer';
            const repName = sale.rep_name || sale.repName || 'Sales Rep';
            const totalAmt = sale.total_amount || sale.amount || 0;
            const dateStr = sale.sale_date || sale.created_at || '';

            return (
              <TouchableOpacity
                key={sale.id}
                activeOpacity={0.85}
                onPress={() => {
                  try {
                    navigation.navigate('InvoiceDetail', { invoiceId: sale.id });
                  } catch (_) {}
                }}>
                <CustomCard style={styles.saleCard}>
                  <View style={styles.saleHeader}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.customerName} numberOfLines={1}>
                        {custName}
                      </Text>
                      <Text style={styles.invoiceNumber}>
                        {invNumber} {dateStr ? `• ${dateStr.split(' ')[0]}` : ''}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.saleAmount}>{formatCurrency(totalAmt)}</Text>
                      <Badge
                        text={payMethod === 'bank_transfer' ? 'BANK/CDM' : payMethod.toUpperCase()}
                        variant={
                          payMethod === 'cash'
                            ? 'success'
                            : payMethod === 'bank_transfer'
                            ? 'info'
                            : 'warning'
                        }
                        size="sm"
                      />
                    </View>
                  </View>

                  <View style={styles.saleFooter}>
                    <View style={styles.repBadge}>
                      <Icon name="user" size={12} color={colors.textSecondary} />
                      <Text style={styles.repText}>Rep: {repName}</Text>
                    </View>
                    <View style={styles.viewInvoiceRow}>
                      <Text style={styles.viewInvoiceText}>View Details</Text>
                      <Icon name="chevron-right" size={13} color={colors.primary} />
                    </View>
                  </View>
                </CustomCard>
              </TouchableOpacity>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  tabButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: spacing.radius.full,
    marginHorizontal: 3,
    backgroundColor: colors.surfaceLight,
  },
  tabButtonActive: {
    backgroundColor: colors.primary,
  },
  tabButtonText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.semiBold,
    color: colors.textSecondary,
  },
  tabButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: fonts.weight.bold,
  },
  metricsContainer: {
    paddingHorizontal: spacing.base,
    marginTop: spacing.sm,
  },
  mainRevenueCard: {
    padding: spacing.base,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  revenueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  revenueLabel: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
  revenueAmount: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.textPrimary,
    marginTop: 4,
  },
  invoiceCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 4,
  },
  invoiceCountBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: spacing.md,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  breakdownItem: {
    flex: 1,
  },
  breakdownLabel: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  breakdownValue: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  quickActionsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + 2,
    marginHorizontal: 3,
    borderRadius: spacing.radius.md,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    marginLeft: 6,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.base,
    marginVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 44,
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: fonts.size.sm,
    color: colors.textPrimary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  sectionTotalHint: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  saleCard: {
    marginHorizontal: spacing.base,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  saleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  customerName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  invoiceNumber: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  saleAmount: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.extraBold,
    color: colors.primary,
    marginBottom: 4,
  },
  saleFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F9FAFB',
    paddingTop: spacing.xs + 2,
    marginTop: spacing.sm,
  },
  repBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  repText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  viewInvoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewInvoiceText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
});

export default AdminSalesScreen;
