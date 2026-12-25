// src/screens/balance/TransactionHistoryScreen.js

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { reportDB } from '../../database/reportDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

const PERIODS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'all', label: 'All' },
];

const TransactionHistoryScreen = ({ navigation }) => {
  const [period, setPeriod] = useState('month');
  const [transactions, setTransactions] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all'); // 'all', 'cash', 'bank'

  useEffect(() => {
    fetchTransactions();
  }, [period]);

  useEffect(() => {
    filterData();
  }, [searchQuery, methodFilter, transactions]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const data = await reportDB.getTransactions({ period, limit: 200 });
      setTransactions(data || []);
    } catch (error) {
      console.log('Transaction history fetch error:', error);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchTransactions();
    setRefreshing(false);
  }, [period]);

  const filterData = () => {
    let result = transactions;

    if (methodFilter !== 'all') {
      result = result.filter(
        (t) => (t.payment_method || 'cash').toLowerCase() === methodFilter
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          (t.invoice_number || '').toLowerCase().includes(q) ||
          (t.customer_name || '').toLowerCase().includes(q)
      );
    }

    setFiltered(result);
  };

  const totalAmount = filtered.reduce((sum, item) => sum + (item.total_amount || 0), 0);

  const navigateToInvoice = (invoiceId) => {
    try {
      navigation.navigate('InvoiceDetail', { invoiceId });
    } catch (_) {
      navigation.navigate('InvoicesTab', {
        screen: 'InvoiceDetail',
        params: { invoiceId },
      });
    }
  };

  const renderItem = ({ item }) => {
    const isCash = (item.payment_method || 'cash') === 'cash';

    return (
      <CustomCard
        style={styles.card}
        onPress={() => navigateToInvoice(item.id)}>
        <View style={styles.cardRow}>
          <View
            style={[
              styles.methodIconBox,
              { backgroundColor: isCash ? '#ECFDF5' : '#EFF6FF' },
            ]}>
            <Icon
              name={isCash ? 'dollar-sign' : 'credit-card'}
              size={18}
              color={isCash ? colors.success : colors.info}
            />
          </View>

          <View style={styles.detailsCol}>
            <View style={styles.topInfoRow}>
              <Text style={styles.invoiceNumber}>{item.invoice_number}</Text>
              <Text style={styles.amount}>{formatCurrency(item.total_amount)}</Text>
            </View>

            <Text style={styles.customerName} numberOfLines={1}>
              {item.customer_name || 'Walk-in Customer'}
            </Text>

            <View style={styles.bottomInfoRow}>
              <Text style={styles.dateText}>
                {formatDateTime(item.sale_date || item.created_at)}
              </Text>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: isCash ? '#E8F5E9' : '#E0F2FE' },
                ]}>
                <Text
                  style={[
                    styles.badgeText,
                    { color: isCash ? '#1B5E20' : '#0369A1' },
                  ]}>
                  {item.payment_method?.toUpperCase() || 'CASH'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </CustomCard>
    );
  };

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Transaction History"
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Period Filter Tabs */}
      <View style={styles.periodTabsRow}>
        {PERIODS.map((p) => {
          const isActive = period === p.id;
          return (
            <TouchableOpacity
              key={p.id}
              style={[styles.periodTab, isActive && styles.periodTabActive]}
              onPress={() => setPeriod(p.id)}
              activeOpacity={0.75}>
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

      {/* Search & Method Filter */}
      <View style={styles.filterSection}>
        <View style={styles.searchBar}>
          <Icon name="search" size={16} color={colors.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search invoice or customer..."
            placeholderTextColor={colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="x" size={16} color={colors.textLight} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.methodChipsRow}>
          <TouchableOpacity
            style={[
              styles.methodChip,
              methodFilter === 'all' && styles.methodChipActive,
            ]}
            onPress={() => setMethodFilter('all')}>
            <Text
              style={[
                styles.methodChipText,
                methodFilter === 'all' && styles.methodChipTextActive,
              ]}>
              All Methods
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.methodChip,
              methodFilter === 'cash' && styles.methodChipActive,
            ]}
            onPress={() => setMethodFilter('cash')}>
            <Text
              style={[
                styles.methodChipText,
                methodFilter === 'cash' && styles.methodChipTextActive,
              ]}>
              Cash
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.methodChip,
              methodFilter === 'bank_transfer' && styles.methodChipActive,
            ]}
            onPress={() => setMethodFilter('bank_transfer')}>
            <Text
              style={[
                styles.methodChipText,
                methodFilter === 'bank_transfer' && styles.methodChipTextActive,
              ]}>
              Bank / Card
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Period Total Bar */}
      <View style={styles.summaryBar}>
        <View>
          <Text style={styles.summaryBarLabel}>Total Records</Text>
          <Text style={styles.summaryBarCount}>{filtered.length} Invoices</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.summaryBarLabel}>Total Volume</Text>
          <Text style={styles.summaryBarAmount}>{formatCurrency(totalAmount)}</Text>
        </View>
      </View>

      {loading ? (
        <LoadingSpinner message="Loading transactions..." />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="activity"
              title="No Transactions Found"
              message="No transactions match the selected period and filters."
            />
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  periodTabsRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  periodTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: spacing.radius.sm,
  },
  periodTabActive: {
    backgroundColor: colors.primary,
  },
  periodTabText: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
    color: colors.textSecondary,
  },
  periodTabTextActive: {
    color: '#FFFFFF',
  },
  filterSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: spacing.radius.md,
    paddingHorizontal: spacing.md,
    height: 40,
    marginTop: 4,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: fonts.size.sm,
    color: colors.textPrimary,
  },
  methodChipsRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    gap: 8,
  },
  methodChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: spacing.radius.full,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  methodChipActive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#A7F3D0',
  },
  methodChipText: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
  methodChipTextActive: {
    color: '#065F46',
    fontWeight: fonts.weight.bold,
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  summaryBarLabel: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  summaryBarCount: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginTop: 1,
  },
  summaryBarAmount: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
    marginTop: 1,
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: spacing.xxl,
  },
  card: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  methodIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  detailsCol: {
    flex: 1,
  },
  topInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  invoiceNumber: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  amount: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  customerName: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bottomInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  dateText: {
    fontSize: fonts.size.xs,
    color: colors.textLight,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: fonts.weight.bold,
  },
});

export default TransactionHistoryScreen;
