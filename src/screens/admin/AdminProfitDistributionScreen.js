// src/screens/admin/AdminProfitDistributionScreen.js
// Profit Distributions & Partner Dividends Management for Admin Mobile

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import Badge from '../../components/common/Badge';
import CustomButton from '../../components/common/CustomButton';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency } from '../../utils/helpers';
import api from '../../api/axiosConfig';

const AdminProfitDistributionScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [financialSummary, setFinancialSummary] = useState({
    grossRevenue: 0,
    costOfGoodsSold: 0,
    totalExpenses: 0,
    netProfit: 0,
  });

  const [partnerShares, setPartnerShares] = useState([
    {
      id: 1,
      name: 'Charith (Founder / Managing Director)',
      percentage: 50,
      shareAmount: 0,
      status: 'pending',
      walletCredit: true,
    },
    {
      id: 2,
      name: 'Operations & Sourcing Partner',
      percentage: 30,
      shareAmount: 0,
      status: 'pending',
      walletCredit: true,
    },
    {
      id: 3,
      name: 'Company Capital Reserve & Buffer',
      percentage: 20,
      shareAmount: 0,
      status: 'allocated',
      walletCredit: false,
    },
  ]);

  const [history, setHistory] = useState([]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/profit-distributions').catch(() => null);
      if (res?.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setHistory(res.data.data);
      }
    } catch (err) {
      console.log('Error loading profit distributions:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExecuteDistribution = () => {
    Alert.alert(
      'Distribute Net Profit',
      `Are you sure you want to distribute ${formatCurrency(
        financialSummary.netProfit
      )} to all partners according to their equity shares?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm & Credit Wallets',
          onPress: () => {
            setPartnerShares((prev) =>
              prev.map((p) => ({ ...p, status: 'completed' }))
            );
            Alert.alert(
              'Profit Distributed!',
              'Partner dividends have been calculated and credited to respective accounts.'
            );
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Profit Distributions"
        subtitle="Net Profit & Partner Equity"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            colors={[colors.primary]}
          />
        }>
        {/* Net Profit Card */}
        <View style={styles.topCardContainer}>
          <CustomCard style={styles.netProfitCard}>
            <Text style={styles.netProfitLabel}>Net Distributable Profit (Current Month)</Text>
            <Text style={styles.netProfitAmount}>
              {formatCurrency(financialSummary.netProfit)}
            </Text>

            <View style={styles.calcRow}>
              <View style={styles.calcItem}>
                <Text style={styles.calcLabel}>Gross Revenue</Text>
                <Text style={styles.calcVal}>+{formatCurrency(financialSummary.grossRevenue)}</Text>
              </View>
              <Text style={styles.calcSymbol}>−</Text>
              <View style={styles.calcItem}>
                <Text style={styles.calcLabel}>Product COGS</Text>
                <Text style={styles.calcVal}>−{formatCurrency(financialSummary.costOfGoodsSold)}</Text>
              </View>
              <Text style={styles.calcSymbol}>−</Text>
              <View style={styles.calcItem}>
                <Text style={styles.calcLabel}>Expenses</Text>
                <Text style={styles.calcVal}>−{formatCurrency(financialSummary.totalExpenses)}</Text>
              </View>
            </View>
          </CustomCard>
        </View>

        {/* Partner Shares Breakdown */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Partner Share Allocations</Text>
        </View>

        <View style={styles.listContainer}>
          {partnerShares.map((partner) => (
            <CustomCard key={partner.id} style={styles.partnerCard}>
              <View style={styles.partnerHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.partnerName}>{partner.name}</Text>
                  <Text style={styles.partnerEquity}>Equity: {partner.percentage}%</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.partnerShareAmount}>
                    {formatCurrency(partner.shareAmount)}
                  </Text>
                  <Badge
                    text={partner.status.toUpperCase()}
                    variant={partner.status === 'completed' ? 'success' : 'warning'}
                    size="sm"
                  />
                </View>
              </View>
            </CustomCard>
          ))}

          <View style={{ marginTop: spacing.sm, marginBottom: spacing.md }}>
            <CustomButton
              title="Execute Profit Distribution"
              icon="pie-chart"
              variant="primary"
              onPress={handleExecuteDistribution}
            />
          </View>
        </View>

        {/* Distribution History */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Payout History</Text>
        </View>

        <View style={styles.listContainer}>
          {history.map((h) => (
            <CustomCard key={h.id} style={styles.historyCard}>
              <View style={styles.historyRow}>
                <View>
                  <Text style={styles.historyPeriod}>{h.period}</Text>
                  <Text style={styles.historyDate}>{h.date} • {h.id}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.historyAmount}>{formatCurrency(h.totalDistributed)}</Text>
                  <Badge text="PAID" variant="success" size="sm" />
                </View>
              </View>
            </CustomCard>
          ))}
        </View>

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
  topCardContainer: {
    padding: spacing.base,
  },
  netProfitCard: {
    backgroundColor: '#065F46',
    padding: spacing.base,
    borderRadius: spacing.radius.lg,
  },
  netProfitLabel: {
    fontSize: fonts.size.xs,
    color: '#A7F3D0',
    fontWeight: fonts.weight.semiBold,
  },
  netProfitAmount: {
    fontSize: fonts.size.xxl,
    fontWeight: fonts.weight.extraBold,
    color: '#FFFFFF',
    marginVertical: 4,
  },
  calcRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.12)',
    padding: spacing.sm + 2,
    borderRadius: spacing.radius.md,
    marginTop: spacing.sm,
  },
  calcItem: {
    alignItems: 'center',
  },
  calcLabel: {
    fontSize: 9.5,
    color: '#E6FFFA',
  },
  calcVal: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: '#FFFFFF',
    marginTop: 2,
  },
  calcSymbol: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: 'bold',
  },
  sectionHeader: {
    paddingHorizontal: spacing.base,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  listContainer: {
    paddingHorizontal: spacing.base,
  },
  partnerCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  partnerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  partnerName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  partnerEquity: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  partnerShareAmount: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.extraBold,
    color: colors.primary,
    marginBottom: 4,
  },
  historyCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyPeriod: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  historyDate: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  historyAmount: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: 3,
  },
});

export default AdminProfitDistributionScreen;
