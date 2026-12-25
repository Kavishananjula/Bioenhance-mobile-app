// src/screens/admin/AdminInvoicesScreen.js
// Admin master invoices screen — view, search, filter by rep, and void/cancel invoices

import React, { useState, useEffect, useCallback, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { invoiceDB } from '../../database/invoiceDB';
import { authDB } from '../../database/authDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/helpers';
import Toast from 'react-native-toast-message';

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'paid', label: 'Paid' },
  { id: 'partial', label: 'Due / ණය' },
];

const AdminInvoicesScreen = ({ navigation }) => {
  const { user: currentUser, isLoading: authLoading } = useContext(AuthContext);
  const isUserAdmin = currentUser?.role === 'admin' || currentUser?.role === 'super_admin';

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [repFilter, setRepFilter] = useState('all');
  const [salesReps, setSalesReps] = useState([]);

  // Payment Recording Modal State
  const [selectedInvoiceForPay, setSelectedInvoiceForPay] = useState(null);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payNoteInput, setPayNoteInput] = useState('Cash');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  useEffect(() => {
    if (isUserAdmin) {
      fetchReps();
    }
  }, [isUserAdmin]);

  useEffect(() => {
    fetchInvoices();
  }, [statusFilter, repFilter, searchQuery, currentUser?.id, isUserAdmin]);

  const fetchReps = async () => {
    try {
      const data = await authDB.getAllUsers();
      setSalesReps(data || []);
    } catch (e) {
      console.log('Error fetching reps:', e);
    }
  };

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const activeRep = isUserAdmin ? repFilter : (currentUser?.id || 'all');
      const data = await invoiceDB.getAllInvoicesMaster({
        search: searchQuery,
        status: statusFilter,
        repId: activeRep,
      });
      setInvoices(data || []);
    } catch (err) {
      console.log('Fetch invoices error:', err);
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchReps(), fetchInvoices()]);
    setRefreshing(false);
  }, [statusFilter, repFilter, searchQuery]);

  const handleRecordPayment = async () => {
    if (!selectedInvoiceForPay) return;
    const amt = parseFloat(payAmountInput);
    if (isNaN(amt) || amt <= 0) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Amount',
        text2: 'Please enter a valid payment amount',
      });
      return;
    }

    try {
      setIsSubmittingPayment(true);
      const updated = await invoiceDB.recordDuePayment(selectedInvoiceForPay.id, amt, payNoteInput);
      setSelectedInvoiceForPay(null);
      setPayAmountInput('');

      Toast.show({
        type: 'success',
        text1: 'Payment Recorded! 💰',
        text2: `+${formatCurrency(amt)} received. New due: ${formatCurrency(updated.due_amount)}`,
        visibilityTime: 3000,
      });

      fetchInvoices();
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Payment Failed',
        text2: err.message,
      });
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const renderInvoice = ({ item }) => {
    const isVoided = item.payment_status === 'voided';
    const totalAmount = parseFloat(item.total_amount || 0);
    const paidAmount = item.paid_amount !== undefined && item.paid_amount !== null
      ? parseFloat(item.paid_amount)
      : totalAmount;
    const dueAmount = item.due_amount !== undefined && item.due_amount !== null
      ? parseFloat(item.due_amount)
      : Math.max(0, totalAmount - paidAmount);
    const hasDue = dueAmount > 0;

    return (
      <CustomCard style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <View style={styles.invoiceNumberRow}>
              <Text style={styles.invoiceNumber}>{item.invoice_number}</Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: isVoided
                      ? '#FEE2E2'
                      : hasDue
                        ? '#FEF2F2'
                        : '#ECFDF5',
                  },
                ]}>
                <Text
                  style={[
                    styles.statusBadgeText,
                    {
                      color: isVoided
                        ? colors.error
                        : hasDue
                          ? '#DC2626'
                          : colors.success,
                    },
                  ]}>
                  {isVoided ? 'VOIDED' : hasDue ? `DUE: ${formatCurrency(dueAmount)}` : 'PAID'}
                </Text>
              </View>
            </View>
            <Text style={styles.customerName}>{item.customer_name || 'Walk-in Customer'}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.totalAmount, isVoided && styles.voidedText]}>
              {formatCurrency(totalAmount)}
            </Text>
            {hasDue && (
              <Text style={styles.paidSoFarText}>
                Paid: {formatCurrency(paidAmount)}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.detailsRow}>
          <Text style={styles.dateText}>{formatDateTime(item.sale_date || item.created_at)}</Text>
          <View style={styles.repChip}>
            <Icon name="user" size={10} color={colors.primary} />
            <Text style={styles.repChipText}>{item.rep_name}</Text>
          </View>
          <Text style={styles.methodText}>
            {item.payment_method?.toUpperCase()}
          </Text>
        </View>

        {/* Action Row */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.viewBtn]}
            onPress={() => {
              try {
                navigation.navigate('InvoiceDetail', { invoiceId: item.id });
              } catch (_) {
                navigation.navigate('InvoicesTab', {
                  screen: 'InvoiceDetail',
                  params: { invoiceId: item.id },
                });
              }
            }}>
            <Icon name="eye" size={12} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>View / Print</Text>
          </TouchableOpacity>

          {/* Record / Settle Due Payment Button for Credit Invoices */}
          {hasDue && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.payBtn]}
              onPress={() => {
                setSelectedInvoiceForPay(item);
                setPayAmountInput(String(dueAmount));
              }}>
              <Icon name="edit-3" size={12} color="#FFFFFF" />
              <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>
                ගෙවීමක් එකතු කරන්න (Record Due)
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </CustomCard>
    );
  };

  if (authLoading) {
    return <LoadingSpinner fullScreen message="Loading invoices..." />;
  }

  return (
    <View style={styles.container}>
      <HeaderBar
        title={isUserAdmin ? "Master Invoices" : "Invoices"}
        subtitle={`${invoices.length} invoices`}
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Search Input */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={16} color={colors.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by invoice number or customer..."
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

      {/* Status Filter Tabs */}
      <View style={styles.statusTabsRow}>
        {STATUS_FILTERS.map((s) => (
          <TouchableOpacity
            key={s.id}
            style={[
              styles.statusTab,
              statusFilter === s.id && styles.statusTabActive,
            ]}
            onPress={() => setStatusFilter(s.id)}>
            <Text
              style={[
                styles.statusTabText,
                statusFilter === s.id && styles.statusTabTextActive,
              ]}>
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Sales Rep Selector */}
      {isUserAdmin && salesReps.length > 0 && (
        <View style={styles.repFilterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <TouchableOpacity
              style={[
                styles.repFilterChip,
                repFilter === 'all' && styles.repFilterChipActive,
              ]}
              onPress={() => setRepFilter('all')}>
              <Text
                style={[
                  styles.repFilterChipText,
                  repFilter === 'all' && styles.repFilterChipTextActive,
                ]}>
                All Staff
              </Text>
            </TouchableOpacity>
            {salesReps.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[
                  styles.repFilterChip,
                  repFilter === r.id && styles.repFilterChipActive,
                ]}
                onPress={() => setRepFilter(r.id)}>
                <Text
                  style={[
                    styles.repFilterChipText,
                    repFilter === r.id && styles.repFilterChipTextActive,
                  ]}>
                  {r.full_name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {loading ? (
        <LoadingSpinner message="Loading invoices..." />
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderInvoice}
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
              title="No Invoices Found"
              message="No invoices match the selected search and filters"
            />
          }
        />
      )}

      {/* Payment Recording Modal */}
      <Modal
        visible={Boolean(selectedInvoiceForPay)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedInvoiceForPay(null)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.modalScrollCenter}
            keyboardShouldPersistTaps="handled"
            bounces={false}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderIcon}>
                  <Icon name="dollar-sign" size={20} color="#16A34A" />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.modalTitle}>ණය මුදල පියවීම (Record Payment)</Text>
                  <Text style={styles.modalSubtitle}>
                    Invoice: {selectedInvoiceForPay?.invoice_number} • Due:{' '}
                    {formatCurrency(selectedInvoiceForPay?.due_amount || 0)}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedInvoiceForPay(null)}>
                  <Icon name="x" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalBody}>
                <Text style={styles.inputLabel}>
                  දැන් ලැබුණු මුදල (Amount Paid Now - LKR):
                </Text>
                <TextInput
                  style={styles.modalInput}
                  keyboardType="numeric"
                  placeholder={`උදා: ${selectedInvoiceForPay?.due_amount || 0}`}
                  value={payAmountInput}
                  onChangeText={(t) => setPayAmountInput(t.replace(/[^0-9.]/g, ''))}
                />

                {/* Quick Preset */}
                <View style={styles.presetButtonsRow}>
                  <TouchableOpacity
                    style={styles.presetBtn}
                    onPress={() =>
                      setPayAmountInput(String(selectedInvoiceForPay?.due_amount || 0))
                    }>
                    <Text style={styles.presetBtnText}>
                      සම්පූර්ණ හිඟ මුදල ({formatCurrency(selectedInvoiceForPay?.due_amount || 0)})
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Real-time remaining balance preview */}
                {payAmountInput !== '' && parseFloat(payAmountInput) > 0 && (
                  <View style={styles.previewBox}>
                    <Text style={styles.previewText}>
                      නව ඉතිරි ණය (New Due):{' '}
                      <Text style={{ fontWeight: 'bold', color: '#DC2626' }}>
                        {formatCurrency(
                          Math.max(
                            0,
                            (selectedInvoiceForPay?.due_amount || 0) -
                            (parseFloat(payAmountInput) || 0)
                          )
                        )}
                      </Text>
                    </Text>
                  </View>
                )}

                <Text style={[styles.inputLabel, { marginTop: 12 }]}>
                  ගෙවීම් ක්‍රමය / සටහන (Payment Method / Note):
                </Text>
                <TextInput
                  style={styles.modalInputSmall}
                  placeholder="උදා: Cash, Bank Transfer, Cheque"
                  value={payNoteInput}
                  onChangeText={setPayNoteInput}
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setSelectedInvoiceForPay(null)}>
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalConfirmBtn}
                  onPress={handleRecordPayment}
                  disabled={isSubmittingPayment}>
                  {isSubmittingPayment ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalConfirmText}>Save Payment (තහවුරු කරන්න)</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: spacing.base,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    height: 40,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: fonts.size.sm,
    color: colors.textPrimary,
  },
  statusTabsRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.base,
    marginTop: spacing.sm,
    backgroundColor: '#FFFFFF',
    borderRadius: spacing.radius.md,
    padding: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statusTab: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: spacing.radius.sm,
  },
  statusTabActive: {
    backgroundColor: colors.primary,
  },
  statusTabText: {
    fontSize: fonts.size.xs + 1,
    color: colors.textSecondary,
    fontWeight: fonts.weight.semiBold,
  },
  statusTabTextActive: {
    color: '#FFFFFF',
    fontWeight: fonts.weight.bold,
  },
  repFilterRow: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  repFilterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: spacing.radius.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  repFilterChipActive: {
    backgroundColor: '#E8F5E9',
    borderColor: colors.primary,
  },
  repFilterChipText: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  repFilterChipTextActive: {
    color: colors.primary,
    fontWeight: fonts.weight.bold,
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: spacing.xxl * 2,
  },
  card: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  invoiceNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  invoiceNumber: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: fonts.weight.bold,
  },
  customerName: {
    fontSize: fonts.size.xs + 1,
    color: colors.textSecondary,
    marginTop: 2,
  },
  totalAmount: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  voidedText: {
    textDecorationLine: 'line-through',
    color: colors.textLight,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  dateText: {
    fontSize: fonts.size.xs - 1,
    color: colors.textLight,
  },
  repChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 4,
  },
  repChipText: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
  methodText: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
    color: colors.textSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: spacing.radius.sm,
    borderWidth: 1,
    gap: 4,
  },
  actionBtnText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.semiBold,
  },
  viewBtn: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  payBtn: {
    backgroundColor: '#16A34A',
    borderColor: '#15803D',
  },
  paidSoFarText: {
    fontSize: 10,
    color: '#16A34A',
    fontWeight: fonts.weight.bold,
    marginTop: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  modalScrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
    paddingVertical: 40,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: spacing.lg,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  modalHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  marginBottom: spacing.md,
},
  modalHeaderIcon: {
  width: 36,
  height: 36,
  borderRadius: 18,
  backgroundColor: '#DCFCE7',
  alignItems: 'center',
  justifyContent: 'center',
},
  modalTitle: {
  fontSize: 15,
  fontWeight: fonts.weight.bold,
  color: colors.textPrimary,
},
  modalSubtitle: {
  fontSize: 12,
  color: '#DC2626',
  fontWeight: fonts.weight.semiBold,
  marginTop: 2,
},
  modalBody: {
  marginBottom: spacing.md,
},
  inputLabel: {
  fontSize: 12,
  fontWeight: fonts.weight.semiBold,
  color: colors.textPrimary,
  marginBottom: 6,
},
  modalInput: {
  backgroundColor: '#F8FAFC',
  borderWidth: 1.5,
  borderColor: '#CBD5E1',
  borderRadius: 8,
  paddingHorizontal: 12,
  paddingVertical: 10,
  fontSize: 16,
  fontWeight: fonts.weight.bold,
  color: colors.textPrimary,
},
  modalInputSmall: {
  backgroundColor: '#F8FAFC',
  borderWidth: 1,
  borderColor: '#CBD5E1',
  borderRadius: 8,
  paddingHorizontal: 12,
  paddingVertical: 8,
  fontSize: 13,
  color: colors.textPrimary,
},
  presetButtonsRow: {
  flexDirection: 'row',
  marginTop: 8,
},
  presetBtn: {
  backgroundColor: '#EFF6FF',
  borderWidth: 1,
  borderColor: '#BFDBFE',
  borderRadius: 6,
  paddingVertical: 4,
  paddingHorizontal: 10,
},
  presetBtnText: {
  fontSize: 11,
  color: '#2563EB',
  fontWeight: fonts.weight.bold,
},
  previewBox: {
  backgroundColor: '#FFFBEB',
  borderWidth: 1,
  borderColor: '#FDE68A',
  borderRadius: 6,
  padding: 8,
  marginTop: 8,
},
  previewText: {
  fontSize: 12,
  color: '#92400E',
},
  modalActions: {
  flexDirection: 'row',
  justifyContent: 'flex-end',
  gap: 10,
},
  modalCancelBtn: {
  paddingVertical: 10,
  paddingHorizontal: 16,
  borderRadius: 8,
  backgroundColor: '#F1F5F9',
},
  modalCancelText: {
  fontSize: 13,
  fontWeight: fonts.weight.semiBold,
  color: colors.textSecondary,
},
  modalConfirmBtn: {
  paddingVertical: 10,
  paddingHorizontal: 18,
  borderRadius: 8,
  backgroundColor: '#16A34A',
  justifyContent: 'center',
  alignItems: 'center',
},
  modalConfirmText: {
  fontSize: 13,
  fontWeight: fonts.weight.bold,
  color: '#FFFFFF',
},
});

export default AdminInvoicesScreen;
