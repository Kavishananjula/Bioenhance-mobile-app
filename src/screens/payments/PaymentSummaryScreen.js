// src/screens/payments/PaymentSummaryScreen.js

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { reportDB } from '../../database/reportDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomButton from '../../components/common/CustomButton';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatWeight } from '../../utils/helpers';

const PaymentSummaryScreen = ({ navigation }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSummary = async () => {
    try {
      const result = await reportDB.getPaymentReconciliation();
      setData(result);
    } catch (error) {
      console.log('Payment reconciliation error:', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSummary();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchSummary();
    setRefreshing(false);
  }, []);

  if (loading && !data) return <LoadingSpinner fullScreen />;

  const overall = data?.overall || {};
  const today = data?.today || {};

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Payments & Banking"
        subtitle="CDM Cash Deposits & Reconciliation"
        rightIcon="file-text"
        onRightPress={() => navigation.navigate('ReceiptList')}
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

        {/* Dynamic Due / Excess / Settled Status Card */}
        <CustomCard
          style={[
            styles.statusCard,
            overall.is_excess
              ? styles.statusCardExcess
              : overall.is_due
              ? styles.statusCardDue
              : styles.statusCardSettled,
          ]}>
          <View style={styles.statusHeaderRow}>
            <View
              style={[
                styles.statusIconWrap,
                {
                  backgroundColor: overall.is_excess
                    ? '#DBEAFE'
                    : overall.is_due
                    ? '#FEE2E2'
                    : '#DCFCE7',
                },
              ]}>
              <Icon
                name={
                  overall.is_excess
                    ? 'arrow-up-circle'
                    : overall.is_due
                    ? 'alert-triangle'
                    : 'check-circle'
                }
                size={26}
                color={
                  overall.is_excess
                    ? '#2563EB'
                    : overall.is_due
                    ? '#DC2626'
                    : '#16A34A'
                }
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.statusLabel}>
                {overall.is_excess
                  ? 'Excess Deposited (වැඩිපුර තැන්පත් කර ඇත)'
                  : overall.is_due
                  ? 'Total Due Amount (CDM එකට දැමීමට හිඟ මුදල)'
                  : 'Total Due Amount (හිඟ මුදල් නැත)'}
              </Text>
              <Text
                style={[
                  styles.statusAmount,
                  {
                    color: overall.is_excess
                      ? '#2563EB'
                      : overall.is_due
                      ? '#DC2626'
                      : '#16A34A',
                  },
                ]}>
                {overall.is_excess
                  ? `+${formatCurrency(overall.excess_amount)}`
                  : overall.is_due
                  ? formatCurrency(overall.due_amount)
                  : 'LKR 0.00 (Fully Settled)'}
              </Text>
              <Text style={styles.statusSub}>
                {overall.is_excess
                  ? '⚡ CDM deposit exceeds current recorded cash sales'
                  : overall.is_due
                  ? '⚠️ Cash collected from sales remaining to be deposited via CDM'
                  : '✅ All collected sales cash has been deposited to the bank'}
              </Text>
            </View>
          </View>
        </CustomCard>

        {/* Single Centered Upload CDM Receipt Button */}
        <View style={styles.singleCenterButtonWrap}>
          <CustomButton
            title="+ Upload CDM Receipt"
            onPress={() => navigation.navigate('ReceiptUpload')}
            icon="upload"
            style={styles.singleCenterButton}
          />
          <TouchableOpacity
            style={styles.yellowReceiptsButton}
            onPress={() => navigation.navigate('ReceiptList')}>
            <Icon name="file-text" size={16} color="#854D0E" />
            <Text style={styles.yellowReceiptsButtonText}>
              View Uploaded Receipts (රිසිට්පත් ලැයිස්තුව)
            </Text>
          </TouchableOpacity>
        </View>

        {/* Primary Overview: Sales, Packages, Net Grams, Deposits */}
        <Text style={styles.sectionTitle}>Sales & CDM Overview</Text>
        <CustomCard style={styles.metricsCard}>
          {/* Row 1: Total Sales & Cash Collected */}
          <View style={styles.metricGridRow}>
            <View style={styles.metricBox}>
              <View style={styles.metricIconRow}>
                <Icon name="shopping-bag" size={15} color="#1E6F2B" />
                <Text style={styles.metricBoxLabel}>Total Sales</Text>
              </View>
              <Text style={styles.metricBoxValue}>
                {formatCurrency(overall.total_sales || 0)}
              </Text>
              <Text style={styles.metricBoxSub}>මුළු අලෙවිය</Text>
            </View>

            <View style={styles.metricBoxDivider} />

            <View style={styles.metricBox}>
              <View style={styles.metricIconRow}>
                <Icon name="download" size={15} color="#16A34A" />
                <Text style={styles.metricBoxLabel}>Cash Received</Text>
              </View>
              <Text style={[styles.metricBoxValue, { color: '#16A34A' }]}>
                {formatCurrency(overall.total_cash_collected || 0)}
              </Text>
              <Text style={styles.metricBoxSub}>ලැබුණු මුළු මුදල</Text>
            </View>
          </View>

          <View style={styles.metricHorizontalDivider} />

          {/* Row 2: Total Packages & Net Weight Grams */}
          <View style={styles.metricGridRow}>
            <View style={styles.metricBox}>
              <View style={styles.metricIconRow}>
                <Icon name="package" size={15} color="#0284C7" />
                <Text style={styles.metricBoxLabel}>Packages Sold</Text>
              </View>
              <Text style={[styles.metricBoxValue, { color: '#0284C7' }]}>
                {overall.total_packages || 0} pkts
              </Text>
              <Text style={styles.metricBoxSub}>විකිණූ පැකට් ගණන</Text>
            </View>

            <View style={styles.metricBoxDivider} />

            <View style={styles.metricBox}>
              <View style={styles.metricIconRow}>
                <Icon name="compass" size={15} color="#7C3AED" />
                <Text style={styles.metricBoxLabel}>Total Net Weight</Text>
              </View>
              <Text style={[styles.metricBoxValue, { color: '#7C3AED' }]}>
                {formatWeight(overall.total_grams || 0)}
              </Text>
              <Text style={styles.metricBoxSub}>මුළු බර (Grams / Kg)</Text>
            </View>
          </View>

          <View style={styles.metricHorizontalDivider} />

          {/* Row 3: Bank / CDM Deposits & Customer Debt */}
          <View style={styles.metricGridRow}>
            <View style={styles.metricBox}>
              <View style={styles.metricIconRow}>
                <Icon name="upload-cloud" size={15} color="#2563EB" />
                <Text style={styles.metricBoxLabel}>CDM Deposits</Text>
              </View>
              <Text style={[styles.metricBoxValue, { color: '#2563EB' }]}>
                {formatCurrency(overall.total_deposited || 0)}
              </Text>
              <Text style={styles.metricBoxSub}>
                {overall.total_receipts_count || 0} Slips Uploaded
              </Text>
            </View>

            <View style={styles.metricBoxDivider} />

            <View style={styles.metricBox}>
              <View style={styles.metricIconRow}>
                <Icon name="clock" size={15} color="#DC2626" />
                <Text style={styles.metricBoxLabel}>Customer Debt</Text>
              </View>
              <Text
                style={[
                  styles.metricBoxValue,
                  {
                    color: (overall.total_customer_due || 0) > 0 ? '#DC2626' : '#64748B',
                  },
                ]}>
                {formatCurrency(overall.total_customer_due || 0)}
              </Text>
              <Text style={styles.metricBoxSub}>පාරිභෝගික ණය</Text>
            </View>
          </View>
        </CustomCard>

        {/* Today's Live Status */}
        <Text style={styles.sectionTitle}>Today's Summary (අද දවසේ තත්ත්වය)</Text>
        <CustomCard style={styles.todayCard}>
          <SummaryRow
            icon="trending-up"
            label="Today's Sales (අද අලෙවිය)"
            value={formatCurrency(today.sales || 0)}
            color={colors.primary}
          />
          <SummaryRow
            icon="package"
            label="Packages & Net Weight"
            value={`${today.packages || 0} pkts • ${formatWeight(today.grams || 0)}`}
            color="#0284C7"
          />
          <SummaryRow
            icon="download"
            label="Cash Received (ලැබුණු මුදල)"
            value={formatCurrency(today.cash_collected || 0)}
            color="#16A34A"
          />
          <SummaryRow
            icon="upload-cloud"
            label="CDM Deposits (බැංකුවට දැමූ මුදල)"
            value={formatCurrency(today.deposited || 0)}
            color="#2563EB"
          />
          <SummaryRow
            icon={today.is_excess ? 'arrow-up-circle' : 'alert-circle'}
            label={today.is_excess ? 'Today Excess (වැඩිපුර)' : "Today's Due (අද හිඟය)"}
            value={
              today.is_excess
                ? `+${formatCurrency(today.excess_amount)}`
                : today.is_due
                ? formatCurrency(today.due_amount)
                : 'LKR 0.00 (Settled)'
            }
            color={today.is_excess ? '#2563EB' : today.is_due ? '#DC2626' : '#16A34A'}
            isLast
          />
        </CustomCard>

        {/* Daily Breakdown by Dates */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Daily Reconciliation (දින අනුව වාර්තාව)</Text>
          <Text style={styles.sectionSubtitle}>Last 30 Days</Text>
        </View>

        {(!data?.daily_history || data.daily_history.length === 0) ? (
          <CustomCard style={{ padding: spacing.lg, alignItems: 'center' }}>
            <Icon name="calendar" size={32} color={colors.textLight} />
            <Text style={{ marginTop: 8, color: colors.textSecondary }}>
              No sales or deposit records found yet
            </Text>
          </CustomCard>
        ) : (
          data.daily_history.map((day, index) => (
            <CustomCard key={index} style={styles.dayCard}>
              <View style={styles.dayHeaderRow}>
                <View style={styles.dayDateBadge}>
                  <Icon name="calendar" size={13} color={colors.primary} />
                  <Text style={styles.dayDateText}>{day.date}</Text>
                </View>

                {/* Day status badge */}
                {day.is_excess ? (
                  <View style={styles.excessBadge}>
                    <Icon name="arrow-up" size={11} color="#2563EB" />
                    <Text style={styles.excessBadgeText}>
                      Excess: +{formatCurrency(day.excess_amount)}
                    </Text>
                  </View>
                ) : day.is_due ? (
                  <View style={styles.dueBadge}>
                    <Icon name="alert-triangle" size={11} color="#DC2626" />
                    <Text style={styles.dueBadgeText}>
                      Due: {formatCurrency(day.due_amount)}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.settledBadge}>
                    <Icon name="check" size={11} color="#16A34A" />
                    <Text style={styles.settledBadgeText}>Settled</Text>
                  </View>
                )}
              </View>

              {/* Day stats grid */}
              <View style={styles.dayStatsGrid}>
                <View style={styles.dayStatBox}>
                  <Text style={styles.dayStatBoxLabel}>Sales (අලෙවිය)</Text>
                  <Text style={styles.dayStatBoxValBold}>
                    {formatCurrency(day.sales)}
                  </Text>
                </View>

                <View style={styles.dayStatBox}>
                  <Text style={styles.dayStatBoxLabel}>CDM Deposit (තැන්පත්)</Text>
                  <Text style={[styles.dayStatBoxValBold, { color: '#2563EB' }]}>
                    {formatCurrency(day.deposited)}
                  </Text>
                </View>
              </View>

              <View style={styles.dayStatsFooterRow}>
                <View style={styles.dayFooterTag}>
                  <Icon name="package" size={12} color={colors.textSecondary} />
                  <Text style={styles.dayFooterText}>{day.packages} pkts</Text>
                </View>
                <View style={styles.dayFooterTag}>
                  <Icon name="compass" size={12} color={colors.textSecondary} />
                  <Text style={styles.dayFooterText}>{formatWeight(day.grams)}</Text>
                </View>
                {day.customer_due > 0 && (
                  <View style={[styles.dayFooterTag, { backgroundColor: '#FEE2E2' }]}>
                    <Icon name="clock" size={12} color="#DC2626" />
                    <Text style={[styles.dayFooterText, { color: '#DC2626', fontWeight: 'bold' }]}>
                      Debt: {formatCurrency(day.customer_due)}
                    </Text>
                  </View>
                )}
              </View>
            </CustomCard>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const SummaryRow = ({ icon, label, value, color, isLast = false }) => (
  <View style={[styles.summaryRow, !isLast && styles.summaryRowBorder]}>
    <View style={styles.summaryLeft}>
      <View style={[styles.summaryIcon, { backgroundColor: color + '15' }]}>
        <Icon name={icon} size={15} color={color} />
      </View>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
    <Text style={[styles.summaryValue, { color }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base, paddingBottom: spacing.xxl },

  // Status Cards
  statusCard: {
    padding: spacing.md,
    borderRadius: spacing.radius.md,
  },
  statusCardDue: {
    borderLeftWidth: 5,
    borderLeftColor: '#DC2626',
    backgroundColor: '#FFF5F5',
  },
  statusCardExcess: {
    borderLeftWidth: 5,
    borderLeftColor: '#2563EB',
    backgroundColor: '#F0F7FF',
  },
  statusCardSettled: {
    borderLeftWidth: 5,
    borderLeftColor: '#16A34A',
    backgroundColor: '#F0FDF4',
  },
  statusHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  statusIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    marginTop: 2,
  },
  statusLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  statusAmount: {
    fontSize: fonts.size.xxl,
    fontWeight: fonts.weight.extraBold,
    letterSpacing: 0.5,
  },
  statusSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },

  // Action Buttons
  singleCenterButtonWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    width: '100%',
  },
  singleCenterButton: {
    width: '100%',
  },
  yellowReceiptsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#EAB308',
    borderRadius: spacing.radius.md,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    width: '100%',
    marginTop: 10,
    shadowColor: '#CA8A04',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  yellowReceiptsButtonText: {
    fontSize: fonts.size.sm,
    color: '#854D0E',
    fontWeight: fonts.weight.bold,
    marginLeft: 8,
  },

  // Section Headers
  sectionTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  sectionSubtitle: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },

  // Metrics Grid Card
  metricsCard: {
    padding: spacing.md,
  },
  metricGridRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  metricBox: {
    flex: 1,
    paddingHorizontal: 6,
  },
  metricIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  metricBoxLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginLeft: 5,
    fontWeight: fonts.weight.medium,
  },
  metricBoxValue: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.extraBold,
    color: colors.textPrimary,
    marginTop: 1,
  },
  metricBoxSub: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 1,
  },
  metricBoxDivider: {
    width: 1,
    backgroundColor: colors.borderLight,
    height: '80%',
    marginHorizontal: 4,
  },
  metricHorizontalDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: 10,
  },

  // Today Card
  todayCard: {
    padding: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  summaryRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  summaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  summaryIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  summaryLabel: {
    fontSize: fonts.size.sm,
    color: colors.textPrimary,
    fontWeight: fonts.weight.medium,
    flexShrink: 1,
  },
  summaryValue: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    textAlign: 'right',
  },

  // Daily Card
  dayCard: {
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dayDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayDateText: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginLeft: 6,
  },
  excessBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 6,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  excessBadgeText: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: '#2563EB',
    marginLeft: 3,
  },
  dueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 6,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  dueBadgeText: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: '#DC2626',
    marginLeft: 3,
  },
  settledBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 6,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  settledBadgeText: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: '#16A34A',
    marginLeft: 3,
  },
  dayStatsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: spacing.sm,
    marginBottom: 8,
  },
  dayStatBox: {
    flex: 1,
  },
  dayStatBoxLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  dayStatBoxValBold: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  dayStatsFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayFooterTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceVariant || '#F1F5F9',
    paddingVertical: 2,
    paddingHorizontal: 7,
    borderRadius: 5,
  },
  dayFooterText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginLeft: 4,
    fontWeight: fonts.weight.medium,
  },
});

export default PaymentSummaryScreen;