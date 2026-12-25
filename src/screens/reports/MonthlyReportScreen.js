// src/screens/reports/MonthlyReportScreen.js

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import * as Progress from 'react-native-progress';
import { reportDB } from '../../database/reportDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, calculatePercentage } from '../../utils/helpers';

const MonthlyReportScreen = ({ navigation }) => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchReports(); }, []);

  const fetchReports = async () => {
    try {
      const data = await reportDB.getMonthlyReports(12);
      setReports(data || []);
    } catch (error) {
      console.log('Monthly report error:', error);
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <View style={styles.container}>
      <HeaderBar title="Monthly Reports" showBack onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {reports.length === 0 ? (
          <EmptyState
            icon="bar-chart-2"
            title="No Reports Yet"
            message="Monthly reports will appear once you start recording sales."
          />
        ) : (
          reports.map((report) => {
            return (
              <CustomCard key={report.id} style={styles.reportCard}>
                <View style={styles.reportHeader}>
                  <View>
                    <Text style={styles.monthLabel}>{report.label}</Text>
                    <Text style={styles.subLabel}>{report.total_invoices} invoices</Text>
                  </View>
                  <View style={styles.salesHeaderBadge}>
                    <Text style={styles.salesHeaderBadgeText}>
                      {formatCurrency(report.total_sales)}
                    </Text>
                  </View>
                </View>

                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Total Sales</Text>
                    <Text style={[styles.statValue, { color: colors.success }]}>
                      {formatCurrency(report.total_sales)}
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Invoices</Text>
                    <Text style={styles.statValue}>{report.total_invoices}</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>Packages</Text>
                    <Text style={styles.statValue}>{report.total_packages}</Text>
                  </View>
                </View>

                {/* Product Breakdown */}
                {Array.isArray(report.product_breakdown) && report.product_breakdown.length > 0 && (
                  <View style={styles.breakdownSection}>
                    <Text style={styles.breakdownTitle}>Products Sold</Text>
                    {report.product_breakdown.map((item, idx) => (
                      <View key={item.label || idx} style={styles.breakdownRow}>
                        <Text style={styles.breakdownLabel} numberOfLines={1}>
                          {item.label}
                        </Text>
                        <Text style={styles.breakdownQty}>{item.qty} pcs</Text>
                        <Text style={styles.breakdownRevenue}>
                          {formatCurrency(item.revenue)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.paymentSection}>
                  <View style={styles.paymentRow}>
                    <Text style={styles.paymentLabel}>Cash Collected</Text>
                    <Text style={[styles.paymentValue, { color: colors.info }]}>
                      {formatCurrency(report.total_receipts)}
                    </Text>
                  </View>
                </View>
              </CustomCard>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base },
  reportCard: { padding: spacing.lg, marginBottom: spacing.md },
  reportHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
  },
  monthLabel: { fontSize: fonts.size.lg, fontWeight: fonts.weight.bold, color: colors.textPrimary },
  salesHeaderBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: spacing.radius.full,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  salesHeaderBadgeText: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.success,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginVertical: spacing.sm,
  },
  statItem: { width: '31%', marginBottom: spacing.sm },
  statLabel: { fontSize: fonts.size.sm, color: colors.textSecondary },
  statValue: { fontSize: fonts.size.lg, fontWeight: fonts.weight.bold, color: colors.textPrimary, marginTop: 2 },
  breakdownSection: {
    borderTopWidth: 1, borderTopColor: colors.borderLight,
    paddingTop: spacing.md, marginTop: spacing.sm,
  },
  breakdownTitle: {
    fontSize: fonts.size.md, fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary, marginBottom: spacing.sm,
  },
  breakdownRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 4,
  },
  breakdownLabel: { fontSize: fonts.size.md, color: colors.textSecondary, flex: 1 },
  breakdownQty: { fontSize: fonts.size.md, color: colors.textPrimary, flex: 1, textAlign: 'center' },
  breakdownRevenue: {
    fontSize: fonts.size.md, fontWeight: fonts.weight.medium,
    color: colors.primary, flex: 1, textAlign: 'right',
  },
  paymentSection: {
    borderTopWidth: 1, borderTopColor: colors.borderLight,
    paddingTop: spacing.md, marginTop: spacing.md,
  },
  paymentRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  paymentLabel: { fontSize: fonts.size.md, color: colors.textSecondary },
  paymentValue: { fontSize: fonts.size.md, fontWeight: fonts.weight.bold },
});

export default MonthlyReportScreen;
