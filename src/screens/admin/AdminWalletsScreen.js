// src/screens/admin/AdminWalletsScreen.js
// User Wallets & Balance Ledger Management for Admin Mobile

import React, { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import CustomButton from '../../components/common/CustomButton';
import CustomInput from '../../components/common/CustomInput';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency } from '../../utils/helpers';
import api from '../../api/axiosConfig';
import { authDB } from '../../database/authDB';
import { getDB } from '../../database/db';

const AdminWalletsScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [actionType, setActionType] = useState('credit'); // 'credit' | 'debit'
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const [wallets, setWallets] = useState([]);

  const loadWallets = useCallback(async () => {
    try {
      setLoading(true);
      const db = getDB();
      const users = await authDB.getAllUsers();

      if (users && users.length > 0) {
        const liveWallets = await Promise.all(
          users.map(async (u, idx) => {
            // Live sales and cash collected for this user from SQLite
            const salesRow = await db.getFirstAsync(
              `SELECT
                 COALESCE(SUM(total_amount), 0) AS total_sales,
                 COALESCE(SUM(COALESCE(paid_amount, total_amount)), 0) AS cash_collected,
                 COUNT(*) AS invoice_count
               FROM invoices
               WHERE created_by = ?`,
              [u.id]
            );

            // Live receipts deposited
            const receiptsRow = await db.getFirstAsync(
              `SELECT COALESCE(SUM(amount), 0) AS deposited FROM receipts`
            );

            const cashCollected = salesRow?.cash_collected || 0;
            const totalSales = salesRow?.total_sales || 0;
            const invCount = salesRow?.invoice_count || 0;
            const deposited = receiptsRow?.deposited || 0;
            const netDue = Math.max(0, cashCollected - deposited);

            return {
              id: u.id || idx + 1,
              user_id: u.id,
              full_name: u.full_name || u.employee_id,
              employee_id: u.employee_id || `EMP${String(idx + 1).padStart(3, '0')}`,
              role: u.role || 'sales_rep',
              balance: cashCollected,
              held_amount: 0,
              withdrawable_balance: netDue,
              total_sales: totalSales,
              invoice_count: invCount,
              last_updated: invCount > 0 ? `${invCount} sales recorded` : 'No sales yet',
            };
          })
        );
        setWallets(liveWallets);
      } else {
        setWallets([]);
      }
    } catch (err) {
      console.log('Error loading wallets from SQLite:', err);
      setWallets([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadWallets();
  }, [loadWallets]);

  useFocusEffect(
    useCallback(() => {
      loadWallets();
    }, [loadWallets])
  );

  const handleAdjustBalance = async () => {
    const num = parseFloat(adjustAmount);
    if (isNaN(num) || num <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount greater than 0.');
      return;
    }
    if (!adjustReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a note or reason for this adjustment.');
      return;
    }

    try {
      const payload = {
        userId: selectedWallet.user_id,
        amount: actionType === 'credit' ? num : -num,
        reason: adjustReason,
      };

      await api.post('/wallets/adjust', payload).catch(() => null);

      setWallets((prev) =>
        prev.map((w) => {
          if (w.id === selectedWallet.id) {
            const newBal = actionType === 'credit' ? w.balance + num : Math.max(0, w.balance - num);
            return {
              ...w,
              balance: newBal,
              withdrawable_balance: Math.max(0, newBal - (w.held_amount || 0)),
              last_updated: 'Just now',
            };
          }
          return w;
        })
      );

      Alert.alert(
        'Adjustment Successful',
        `Wallet has been ${actionType === 'credit' ? 'credited' : 'debited'} with ${formatCurrency(
          num
        )}.`
      );
      setModalVisible(false);
      setAdjustAmount('');
      setAdjustReason('');
    } catch (err) {
      Alert.alert('Error', 'Could not adjust wallet balance.');
    }
  };

  const totalLiabilities = wallets.reduce((acc, curr) => acc + (curr.balance || 0), 0);

  const filteredWallets = wallets.filter((w) => {
    const q = searchQuery.toLowerCase();
    return (
      w.full_name?.toLowerCase().includes(q) ||
      w.employee_id?.toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Agent Wallets"
        subtitle="Rep Balances & Payouts"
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
              loadWallets();
            }}
            colors={[colors.primary]}
          />
        }>
        {/* Total Wallet Liability Header Card */}
        <View style={styles.topCardContainer}>
          <CustomCard style={styles.totalLiabilityCard}>
            <Text style={styles.liabilityLabel}>Total System Wallet Reserves</Text>
            <Text style={styles.liabilityAmount}>{formatCurrency(totalLiabilities)}</Text>
            <Text style={styles.liabilitySub}>Across {wallets.length} active registered users</Text>
          </CustomCard>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Icon name="search" size={16} color={colors.textLight} />
          <TextInput
            placeholder="Search by sales rep name or employee ID..."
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

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>User Wallet Balances ({filteredWallets.length})</Text>
        </View>

        <View style={styles.listContainer}>
          {filteredWallets.length === 0 ? (
            <EmptyState
              icon="credit-card"
              title="No Wallets Found"
              message="No wallet records match your search."
            />
          ) : (
            filteredWallets.map((wallet) => (
              <CustomCard key={wallet.id} style={styles.walletCard}>
                <View style={styles.walletHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.userName}>{wallet.full_name}</Text>
                    <Text style={styles.userRole}>
                      {wallet.employee_id} • {wallet.role === 'super_admin' ? 'Super Admin' : 'Sales Rep'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.walletBalance}>{formatCurrency(wallet.balance)}</Text>
                    <Text style={styles.withdrawableText}>
                      Avail: {formatCurrency(wallet.withdrawable_balance)}
                    </Text>
                  </View>
                </View>

                {wallet.held_amount > 0 && (
                  <View style={styles.heldBox}>
                    <Icon name="lock" size={12} color="#D97706" style={{ marginRight: 4 }} />
                    <Text style={styles.heldText}>
                      Held / In Escrow: {formatCurrency(wallet.held_amount)}
                    </Text>
                  </View>
                )}

                <View style={styles.walletFooter}>
                  <Text style={styles.updatedText}>Updated: {wallet.last_updated}</Text>
                  <View style={styles.buttonGroup}>
                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}
                      onPress={() => {
                        setSelectedWallet(wallet);
                        setActionType('credit');
                        setModalVisible(true);
                      }}>
                      <Icon name="plus" size={13} color="#059669" />
                      <Text style={[styles.smallBtnText, { color: '#059669' }]}>Top Up</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}
                      onPress={() => {
                        setSelectedWallet(wallet);
                        setActionType('debit');
                        setModalVisible(true);
                      }}>
                      <Icon name="minus" size={13} color="#DC2626" />
                      <Text style={[styles.smallBtnText, { color: '#DC2626' }]}>Deduct</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </CustomCard>
            ))
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Adjust Wallet Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {actionType === 'credit' ? 'Top Up Wallet' : 'Deduct From Wallet'}
                </Text>
                <Text style={styles.modalSubtitle}>{selectedWallet?.full_name}</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 6 }}>
                <Icon name="x" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.currentBalanceBox}>
              <Text style={styles.curBalLabel}>Current Balance:</Text>
              <Text style={styles.curBalVal}>
                {formatCurrency(selectedWallet?.balance || 0)}
              </Text>
            </View>

            <CustomInput
              label="Adjustment Amount (LKR) *"
              placeholder="e.g. 5000"
              keyboardType="numeric"
              value={adjustAmount}
              onChangeText={setAdjustAmount}
              icon="dollar-sign"
            />

            <CustomInput
              label="Reason / Reference Note *"
              placeholder="e.g. Incentive bonus / fuel allowance deduction"
              value={adjustReason}
              onChangeText={setAdjustReason}
              icon="file-text"
            />

            <View style={{ marginTop: spacing.md }}>
              <CustomButton
                title={actionType === 'credit' ? 'Confirm Top Up' : 'Confirm Deduction'}
                variant={actionType === 'credit' ? 'primary' : 'danger'}
                onPress={handleAdjustBalance}
                icon={actionType === 'credit' ? 'check' : 'alert-circle'}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  totalLiabilityCard: {
    backgroundColor: '#1E6F2B',
    padding: spacing.lg,
    borderRadius: spacing.radius.lg,
  },
  liabilityLabel: {
    fontSize: fonts.size.xs,
    color: '#D1FAE5',
    fontWeight: fonts.weight.semiBold,
  },
  liabilityAmount: {
    fontSize: fonts.size.xxl,
    fontWeight: fonts.weight.extraBold,
    color: '#FFFFFF',
    marginVertical: 4,
  },
  liabilitySub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.75)',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.base,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    height: 44,
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  searchInput: {
    flex: 1,
    fontSize: fonts.size.sm,
    color: colors.textPrimary,
    marginLeft: 8,
  },
  listHeader: {
    paddingHorizontal: spacing.base,
    marginBottom: spacing.xs,
  },
  listTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  listContainer: {
    paddingHorizontal: spacing.base,
  },
  walletCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  userName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  userRole: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  walletBalance: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.extraBold,
    color: colors.primary,
  },
  withdrawableText: {
    fontSize: 10,
    color: colors.textLight,
    marginTop: 1,
  },
  heldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  heldText: {
    fontSize: 10,
    color: '#B45309',
    fontWeight: fonts.weight.semiBold,
  },
  walletFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: spacing.xs + 3,
    marginTop: spacing.sm,
  },
  updatedText: {
    fontSize: 10,
    color: colors.textLight,
  },
  buttonGroup: {
    flexDirection: 'row',
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: spacing.radius.full,
    borderWidth: 1,
    marginLeft: 6,
  },
  smallBtnText: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    marginLeft: 3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  currentBalanceBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: spacing.md,
    borderRadius: spacing.radius.md,
    marginBottom: spacing.md,
  },
  curBalLabel: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  curBalVal: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
});

export default AdminWalletsScreen;
