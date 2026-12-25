// src/screens/admin/AdminReportsScreen.js
// Admin business reports filterable by Date and Sales Rep

import React, { useState, useEffect, useCallback, useContext } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../../context/AuthContext';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  FlatList,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { reportDB } from '../../database/reportDB';
import { authDB } from '../../database/authDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

const PERIODS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: '7 Days' },
  { id: 'month', label: '30 Days' },
  { id: 'all', label: 'All Time' },
];

const AdminReportsScreen = ({ navigation }) => {
  const { user: currentUser } = useContext(AuthContext);
  const [period, setPeriod] = useState('today');
  const [selectedRepId, setSelectedRepId] = useState('all');
  const [salesReps, setSalesReps] = useState([]);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchReport();
  }, [period, selectedRepId]);

  useFocusEffect(
    useCallback(() => {
      fetchInitialData();
      fetchReport();
    }, [period, selectedRepId])
  );

  const fetchInitialData = async () => {
    try {
      const users = await authDB.getAllUsers();
      const reps = (users || []).filter((u) => u.role === 'sales_rep' || u.role === 'admin');
      setSalesReps(reps);
    } catch (err) {
      console.log('Error fetching sales reps:', err);
    }
  };

  const fetchReport = async () => {
    try {
      setLoading(true);
      const data = await reportDB.getAdminFilteredReports({
        period,
        repId: selectedRepId === 'all' ? null : selectedRepId,
      });
      setReportData(data);
    } catch (err) {
      console.log('Error fetching admin reports:', err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchInitialData(), fetchReport()]);
    setRefreshing(false);
  }, [period, selectedRepId]);

  const summary = reportData?.summary || {};
  const repBreakdown = reportData?.rep_breakdown || [];
  const invoices = reportData?.invoices || [];

  if (currentUser?.role !== 'admin' && currentUser?.role !== 'super_admin') {
    return (
      <View style={styles.container}>
        <HeaderBar title="Access Denied" showBack onBack={() => navigation.goBack()} />
        <EmptyState
          icon="lock"
          title="Admin Access Required"
          message="You do not have administrative permission to view business reports."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Sales & Staff Reports"
        subtitle="Business analytics & rep filters"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
          />
        }>

        {/* Date Filter Tabs */}
        <View style={styles.periodRow}>
          {PERIODS.map((p) => {
            const isActive = period === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                style={[styles.periodTab, isActive && styles.periodTabActive]}
                onPress={() => setPeriod(p.id)}>
                <Text
                  style={[
                    styles.periodTabText,
                    isActive && styles.periodTabTextActive,
                  ]}>
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Sales Rep Filter Horizontal Chips */}
        <Text style={styles.sectionLabel}>Filter By Sales Rep</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.repChipsContainer}>
          <TouchableOpacity
            style={[
              styles.repChip,
              selectedRepId === 'all' && styles.repChipActive,
            ]}
            onPress={() => setSelectedRepId('all')}>
            <Text
              style={[
                styles.repChipText,
                selectedRepId === 'all' && styles.repChipTextActive,
              ]}>
              👥 All Staff ({salesReps.length})
            </Text>
          </TouchableOpacity>
          {salesReps.map((r) => {
            const isSelected = selectedRepId === r.id;
            return (
              <TouchableOpacity
                key={r.id}
                style={[styles.repChip, isSelected && styles.repChipActive]}
                onPress={() => setSelectedRepId(r.id)}>
                <Text
                  style={[
                    styles.repChipText,
                    isSelected && styles.repChipTextActive,
                  ]}>
                  {r.role === 'admin' ? '👑' : '🚶'} {r.full_name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* KPI Cards Grid */}
        <View style={styles.kpiRow}>
          <CustomCard style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Icon name="trending-up" size={18} color={colors.success} />
            </View>
            <Text style={styles.kpiLabel}>Total Sales</Text>
            <Text style={[styles.kpiValue, { color: colors.success }]}>
              {formatCurrency(summary.total_sales || 0)}
            </Text>
          </CustomCard>

          <CustomCard style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#EFF6FF' }]}>
              <Icon name="file-text" size={18} color="#2563EB" />
            </View>
            <Text style={styles.kpiLabel}>Invoices</Text>
            <Text style={[styles.kpiValue, { color: '#2563EB' }]}>
              {summary.total_invoices || 0} bills
            </Text>
          </CustomCard>
        </View>

        <View style={styles.kpiRow}>
          <CustomCard style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#FFFBEB' }]}>
              <Icon name="dollar-sign" size={18} color="#D97706" />
            </View>
            <Text style={styles.kpiLabel}>Cash Collected</Text>
            <Text style={[styles.kpiValue, { color: '#D97706' }]}>
              {formatCurrency(summary.cash_sales || 0)}
            </Text>
          </CustomCard>

          <CustomCard style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#F5F3FF' }]}>
              <Icon name="credit-card" size={18} color="#7C3AED" />
            </View>
            <Text style={styles.kpiLabel}>Bank / Card</Text>
            <Text style={[styles.kpiValue, { color: '#7C3AED' }]}>
              {formatCurrency(summary.bank_sales || 0)}
            </Text>
          </CustomCard>
        </View>

        {/* Sales by Rep Leaderboard (when viewing All Reps) */}
        {selectedRepId === 'all' && repBreakdown.length > 0 && (
          <View style={styles.leaderboardSection}>
            <Text style={styles.sectionLabel}>Sales By Staff Member</Text>
            <CustomCard>
              {repBreakdown.map((item, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.repBreakdownRow,
                    idx < repBreakdown.length - 1 && styles.repRowBorder,
                  ]}>
                  <View style={styles.repRankBox}>
                    <Text style={styles.repRankText}>#{idx + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.repNameText}>{item.rep_name}</Text>
                    <Text style={styles.repInvoicesCount}>
                      {item.invoices_count} invoices created
                    </Text>
                  </View>
                  <Text style={styles.repSalesAmount}>
                    {formatCurrency(item.total_sales)}
                  </Text>
                </View>
              ))}
            </CustomCard>
          </View>
        )}

        {/* Matching Invoices List */}
        <Text style={styles.sectionLabel}>
          Filtered Invoices ({invoices.length})
        </Text>
        {invoices.length === 0 ? (
          <EmptyState
            icon="file-text"
            title="No Invoices Found"
            message="No invoices match the selected date period and sales rep filter"
          />
        ) : (
          invoices.map((inv) => (
            <CustomCard
              key={inv.id}
              style={styles.invCard}
              onPress={() => {
                try {
                  navigation.navigate('InvoiceDetail', { invoiceId: inv.id });
                } catch (_) {
                  navigation.navigate('InvoicesTab', {
                    screen: 'InvoiceDetail',
                    params: { invoiceId: inv.id },
                  });
                }
              }}>
              <View style={styles.invRow}>
                <View style={styles.invInfo}>
                  <View style={styles.invTopLine}>
                    <Text style={styles.invNumber}>{inv.invoice_number}</Text>
                    <Text style={styles.invAmount}>
                      {formatCurrency(inv.total_amount)}
                    </Text>
                  </View>
                  <Text style={styles.invCustomer}>
                    {inv.customer_name || 'Walk-in'}
                  </Text>
                  <View style={styles.invBottomLine}>
                    <Text style={styles.invDate}>
                      {formatDateTime(inv.sale_date || inv.created_at)}
                    </Text>
                    <View style={styles.repBadge}>
                      <Icon name="user" size={10} color={colors.primary} />
                      <Text style={styles.repBadgeText}>{inv.rep_name}</Text>
                    </View>
                  </View>
                </View>
              </View>
            </CustomCard>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base, paddingBottom: spacing.xxl * 2 },
  periodRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: spacing.radius.md,
    padding: 4,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  periodTab: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: spacing.radius.sm,
  },
  periodTabActive: {
    backgroundColor: colors.primary,
  },
  periodTabText: {
    fontSize: fonts.size.xs + 1,
    color: colors.textSecondary,
    fontWeight: fonts.weight.semiBold,
  },
  periodTabTextActive: {
    color: '#FFFFFF',
    fontWeight: fonts.weight.bold,
  },
  sectionLabel: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.bold,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  repChipsContainer: {
    paddingVertical: spacing.xs,
    gap: 8,
    marginBottom: spacing.md,
  },
  repChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: spacing.radius.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  repChipActive: {
    backgroundColor: '#E8F5E9',
    borderColor: colors.primary,
  },
  repChipText: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
  repChipTextActive: {
    color: colors.primary,
    fontWeight: fonts.weight.bold,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.sm,
  },
  kpiCard: {
    flex: 1,
    padding: spacing.md,
  },
  kpiIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  kpiLabel: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  kpiValue: {
    fontSize: fonts.size.md + 1,
    fontWeight: fonts.weight.bold,
    marginTop: 2,
  },
  leaderboardSection: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  repBreakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
  },
  repRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  repRankBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  repRankText: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
    color: colors.textSecondary,
  },
  repNameText: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  repInvoicesCount: {
    fontSize: fonts.size.xs - 1,
    color: colors.textSecondary,
  },
  repSalesAmount: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  invCard: {
    marginBottom: spacing.xs + 2,
    padding: spacing.md,
  },
  invRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  invInfo: { flex: 1 },
  invTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  invNumber: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  invAmount: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  invCustomer: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  invBottomLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  invDate: {
    fontSize: fonts.size.xs - 1,
    color: colors.textLight,
  },
  repBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  repBadgeText: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
});

export default AdminReportsScreen;
