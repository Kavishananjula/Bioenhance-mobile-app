// src/screens/balance/BalanceScreen.js

import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, FlatList, RefreshControl, TouchableOpacity,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { reportDB } from '../../database/reportDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

const BalanceScreen = ({ navigation }) => {
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [bal, txns] = await Promise.all([
        reportDB.getBalanceSummary(),
        reportDB.getTransactions({ period: 'month' }),
      ]);
      setSummary(bal);
      setTransactions(txns || []);
    } catch (err) {
      console.log('Balance fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, []);

  if (loading) return <LoadingSpinner fullScreen message="Loading balance..." />;

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Balance & Transactions"
        showBack={navigation.canGoBack()}
        onBack={() => navigation.goBack()}
      />
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        contentContainerStyle={styles.scrollContent}>

        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <CustomCard style={styles.summaryCard}>
            <Icon name="trending-up" size={20} color={colors.success} />
            <Text style={styles.summaryLabel}>Total Sales</Text>
            <Text style={[styles.summaryValue, { color: colors.success }]}>
              {formatCurrency(summary?.total_revenue || 0)}
            </Text>
          </CustomCard>
          <CustomCard style={styles.summaryCard}>
            <Icon name="dollar-sign" size={20} color={colors.primary} />
            <Text style={styles.summaryLabel}>Cash Collected</Text>
            <Text style={[styles.summaryValue, { color: colors.primary }]}>
              {formatCurrency(summary?.available_balance || 0)}
            </Text>
          </CustomCard>
        </View>

        <View style={styles.summaryRow}>
          <CustomCard style={styles.summaryCard}>
            <Icon name="upload" size={20} color={colors.info} />
            <Text style={styles.summaryLabel}>CDM Deposited</Text>
            <Text style={[styles.summaryValue, { color: colors.info }]}>
              {formatCurrency(summary?.total_deposited || 0)}
            </Text>
          </CustomCard>
          <CustomCard style={styles.summaryCard}>
            <Icon name="alert-circle" size={20} color={(summary?.due_amount || 0) > 0 ? colors.error : colors.success} />
            <Text style={styles.summaryLabel}>Due to Bank</Text>
            <Text style={[styles.summaryValue, { color: (summary?.due_amount || 0) > 0 ? colors.error : colors.success }]}>
              {formatCurrency(summary?.due_amount || 0)}
            </Text>
          </CustomCard>
        </View>

        <CustomCard style={styles.totalCard}>
          <View style={styles.totalRow}>
            <Icon name="file-text" size={18} color={colors.info} />
            <Text style={styles.totalLabel}>Total Invoices (All Time)</Text>
            <Text style={[styles.totalValue, { color: colors.info }]}>
              {summary?.total_invoices || 0}
            </Text>
          </View>
        </CustomCard>

        {/* Transaction List Header with View All */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('TransactionHistory')}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={styles.seeAllText}>Full History →</Text>
          </TouchableOpacity>
        </View>

        {transactions.length === 0 ? (
          <EmptyState icon="activity" title="No Transactions" message="Transactions will appear here after sales" />
        ) : (
          transactions.map((item) => (
            <CustomCard key={item.id} style={styles.txnCard}
              onPress={() => {
                try {
                  navigation.navigate('InvoiceDetail', { invoiceId: item.id });
                } catch (_) {
                  navigation.navigate('InvoicesTab', {
                    screen: 'InvoiceDetail', params: { invoiceId: item.id }
                  });
                }
              }}>
              <View style={styles.txnRow}>
                <View style={styles.txnIcon}>
                  <Icon name={item.payment_method === 'cash' ? 'dollar-sign' : 'credit-card'}
                    size={16} color={colors.primary} />
                </View>
                <View style={styles.txnInfo}>
                  <Text style={styles.txnNum}>{item.invoice_number}</Text>
                  <Text style={styles.txnCustomer}>{item.customer_name}</Text>
                  <Text style={styles.txnDate}>{formatDateTime(item.created_at)}</Text>
                </View>
                <View style={styles.txnRight}>
                  <Text style={styles.txnAmount}>{formatCurrency(item.total_amount)}</Text>
                  <View style={[styles.methodBadge,
                    { backgroundColor: item.payment_method === 'cash' ? '#ECFDF5' : '#EFF6FF' }]}>
                    <Text style={[styles.methodText,
                      { color: item.payment_method === 'cash' ? colors.success : colors.info }]}>
                      {item.payment_method?.toUpperCase()}
                    </Text>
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
  scrollContent: { padding: spacing.base },
  summaryRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.md },
  summaryCard: { flex: 1, alignItems: 'center', padding: spacing.md },
  summaryLabel: { fontSize: fonts.size.xs, color: colors.textSecondary, marginTop: 6, textAlign: 'center' },
  summaryValue: { fontSize: fonts.size.lg, fontWeight: fonts.weight.bold, marginTop: 2 },
  totalCard: { marginBottom: spacing.md },
  totalRow: { flexDirection: 'row', alignItems: 'center' },
  totalLabel: { flex: 1, fontSize: fonts.size.md, color: colors.textPrimary, marginLeft: 10 },
  totalValue: { fontSize: fonts.size.xl, fontWeight: fonts.weight.bold },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  seeAllText: {
    fontSize: fonts.size.sm,
    color: colors.primary,
    fontWeight: fonts.weight.semiBold,
  },
  txnCard: { padding: spacing.md, marginBottom: spacing.sm },
  txnRow: { flexDirection: 'row', alignItems: 'center' },
  txnIcon: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryLightest,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  txnInfo: { flex: 1 },
  txnNum: { fontSize: fonts.size.base, fontWeight: fonts.weight.bold, color: colors.textPrimary },
  txnCustomer: { fontSize: fonts.size.sm, color: colors.textSecondary, marginTop: 2 },
  txnDate: { fontSize: fonts.size.xs, color: colors.textLight, marginTop: 2 },
  txnRight: { alignItems: 'flex-end' },
  txnAmount: { fontSize: fonts.size.base, fontWeight: fonts.weight.bold, color: colors.primary },
  methodBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginTop: 4 },
  methodText: { fontSize: 9, fontWeight: fonts.weight.bold },
});

export default BalanceScreen;
