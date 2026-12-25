// src/screens/invoices/InvoiceListScreen.js

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { invoiceDB } from '../../database/invoiceDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/helpers';
import { getStatusConfig } from '../../utils/formatters';

const InvoiceListScreen = ({ navigation }) => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('today');

  useEffect(() => {
    fetchInvoices();
  }, [activeTab]);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const data = await invoiceDB.getInvoices({ period: activeTab });
      setInvoices(data || []);
    } catch (error) {
      console.log('Fetch invoices error:', error);
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchInvoices();
    setRefreshing(false);
  }, [activeTab]);

  const renderInvoice = ({ item }) => {
    const statusConfig = getStatusConfig(item.payment_status);
    const isPaid =
      item.due_amount !== undefined && item.due_amount !== null
        ? Number(item.due_amount) <= 0
        : item.payment_status === 'paid';
    const isPartial =
      (Number(item.due_amount) > 0 && Number(item.paid_amount) > 0) ||
      item.payment_status === 'partial';

    return (
      <CustomCard
        onPress={() =>
          navigation.navigate('InvoiceDetail', { invoiceId: item.id })
        }
        style={styles.invoiceCard}>
        <View style={styles.invoiceHeader}>
          <View>
            <Text style={styles.invoiceNumber}>{item.invoice_number}</Text>
            <Text style={styles.invoiceDate}>{formatDateTime(item.sale_date)}</Text>
          </View>
          {isPaid ? (
            <View style={styles.cardPaidWatermark}>
              <View style={styles.cardPaidWatermarkInner}>
                <Text style={styles.cardPaidWatermarkText}>PAID</Text>
                <Text style={styles.cardPaidWatermarkSub}>සම්පූර්ණයි</Text>
              </View>
            </View>
          ) : isPartial ? (
            <View style={styles.cardPartialWatermark}>
              <View style={styles.cardPartialWatermarkInner}>
                <Text style={styles.cardPartialWatermarkText}>PARTIAL</Text>
                <Text style={styles.cardPartialWatermarkSub}>අර්ධ ගෙවීම්</Text>
              </View>
            </View>
          ) : (
            <Badge
              label={statusConfig.label}
              color={statusConfig.color}
              backgroundColor={statusConfig.bg}
            />
          )}
        </View>

        <View style={styles.customerRow}>
          <Icon name="user" size={14} color={colors.textSecondary} />
          <Text style={styles.customerName}>{item.customer_name || 'Walk-in'}</Text>
          {item.customer_phone ? (
            <>
              <Icon name="phone" size={13} color={colors.textSecondary} style={{ marginLeft: 10 }} />
              <Text style={styles.customerPhone}>{item.customer_phone}</Text>
            </>
          ) : null}
          {item.customer_address ? (
            <View style={styles.listLocationBadge}>
              <Icon name="map-pin" size={11} color={colors.primary} />
              <Text style={styles.listLocationText} numberOfLines={1}>
                {item.customer_address}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.invoiceFooter}>
          <Text style={styles.itemCount}>
            {item.item_count || 0} items
          </Text>
          <Text style={styles.invoiceTotal}>
            {formatCurrency(item.total_amount)}
          </Text>
        </View>
      </CustomCard>
    );
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="My Invoices" subtitle="Your sales history" />

      {/* Tab Filters */}
      <View style={styles.tabBar}>
        {['today', 'week', 'month', 'all'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.activeTab]}
            onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <LoadingSpinner message="Loading invoices..." />
      ) : (
        <FlatList
          data={invoices}
          renderItem={renderInvoice}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="file-text"
              title="No Invoices"
              message={`No invoices for ${activeTab}`}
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
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    marginTop: spacing.base,
    marginHorizontal: spacing.base,
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: spacing.radius.sm,
    marginHorizontal: 2,
  },
  activeTab: {
    backgroundColor: colors.primaryLightest,
  },
  tabText: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.medium,
    color: colors.textSecondary,
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: fonts.weight.bold,
  },
  listContent: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  invoiceCard: {
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  invoiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  invoiceNumber: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  invoiceDate: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardPaidWatermark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPaidWatermarkInner: {
    borderWidth: 1.5,
    borderColor: '#DC2626',
    borderStyle: 'dashed',
    backgroundColor: '#FEF2F2',
    borderRadius: 5,
    paddingVertical: 2.5,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-5deg' }],
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  cardPaidWatermarkText: {
    fontSize: 11.5,
    fontWeight: fonts.weight.extraBold,
    color: '#DC2626',
    letterSpacing: 1.5,
  },
  cardPaidWatermarkSub: {
    fontSize: 8,
    fontWeight: fonts.weight.bold,
    color: '#DC2626',
    letterSpacing: 0.5,
    marginTop: -1,
  },
  cardPartialWatermark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPartialWatermarkInner: {
    borderWidth: 1.5,
    borderColor: '#2563EB',
    borderStyle: 'dashed',
    backgroundColor: '#EFF6FF',
    borderRadius: 5,
    paddingVertical: 2.5,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-5deg' }],
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  cardPartialWatermarkText: {
    fontSize: 11,
    fontWeight: fonts.weight.extraBold,
    color: '#2563EB',
    letterSpacing: 1.2,
  },
  cardPartialWatermarkSub: {
    fontSize: 8,
    fontWeight: fonts.weight.bold,
    color: '#1D4ED8',
    letterSpacing: 0.5,
    marginTop: -1,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: spacing.sm,
  },
  customerName: {
    fontSize: fonts.size.md,
    color: colors.textPrimary,
    marginLeft: 6,
  },
  customerPhone: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  listLocationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLightest,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    marginLeft: 8,
    maxWidth: '45%',
  },
  listLocationText: {
    fontSize: 10,
    fontWeight: fonts.weight.semiBold,
    color: colors.primary,
    marginLeft: 2.5,
  },
  invoiceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemCount: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
  },
  invoiceTotal: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
});

export default InvoiceListScreen;