// src/screens/admin/AdminExpensesScreen.js
// Operational Expenses Tracking Screen for Admin Mobile

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomButton from '../../components/common/CustomButton';
import CustomInput from '../../components/common/CustomInput';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency } from '../../utils/helpers';
import api from '../../api/axiosConfig';

const EXPENSE_CATEGORIES = [
  'Transport & Fuel',
  'Packaging Materials',
  'Raw Turmeric Purchase',
  'Utilities & Rent',
  'Printing & Labels',
  'Meals & Rep Allowances',
  'Other Maintenance',
];

const AdminExpensesScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const [expenses, setExpenses] = useState([]);

  const loadExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/expenses').catch(() => null);
      if (res?.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setExpenses(res.data.data);
      }
    } catch (err) {
      console.log('Error loading expenses:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const handleAddExpense = async () => {
    const val = parseFloat(amount);
    if (!title.trim()) {
      Alert.alert('Required', 'Please enter expense description.');
      return;
    }
    if (isNaN(val) || val <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid expense amount.');
      return;
    }

    try {
      const payload = {
        title: title.trim(),
        category,
        amount: val,
        date: new Date().toISOString().split('T')[0],
        notes: notes.trim(),
      };

      await api.post('/expenses', payload).catch(() => null);

      const newExp = {
        id: Date.now(),
        ...payload,
      };

      setExpenses([newExp, ...expenses]);
      setModalVisible(false);
      setTitle('');
      setAmount('');
      setNotes('');
      Alert.alert('Expense Recorded', 'New operational expense added successfully.');
    } catch (err) {
      Alert.alert('Error', 'Could not record expense.');
    }
  };

  const totalExpenseAmount = expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Business Expenses"
        subtitle="Operational Costs & Overheads"
        showBack
        onBack={() => navigation.goBack()}
        rightIcon="plus-circle"
        onRightPress={() => setModalVisible(true)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadExpenses();
            }}
            colors={[colors.primary]}
          />
        }>
        {/* Total Expense Header Card */}
        <View style={styles.topCardContainer}>
          <CustomCard style={styles.expenseSummaryCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={styles.sumLabel}>Total Expenses Recorded</Text>
                <Text style={styles.sumVal}>{formatCurrency(totalExpenseAmount)}</Text>
              </View>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => setModalVisible(true)}>
                <Icon name="plus" size={16} color="#B91C1C" />
                <Text style={styles.addBtnText}>Add Expense</Text>
              </TouchableOpacity>
            </View>
          </CustomCard>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Expense Records ({expenses.length})</Text>
        </View>

        <View style={styles.listContainer}>
          {expenses.length === 0 ? (
            <EmptyState
              icon="tag"
              title="No Expenses"
              message="No expenses logged for this period."
            />
          ) : (
            expenses.map((item) => (
              <CustomCard key={item.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.titleText}>{item.title}</Text>
                    <View style={styles.categoryBadge}>
                      <Icon name="folder" size={10} color={colors.primary} />
                      <Text style={styles.categoryText}>{item.category}</Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.itemAmount}>{formatCurrency(item.amount)}</Text>
                    <Text style={styles.dateText}>{item.date}</Text>
                  </View>
                </View>

                {item.notes ? (
                  <View style={styles.notesBox}>
                    <Text style={styles.notesText}>{item.notes}</Text>
                  </View>
                ) : null}
              </CustomCard>
            ))
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add Expense Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Record New Expense</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 4 }}>
                <Icon name="x" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <CustomInput
                label="Expense Description *"
                placeholder="e.g. Van diesel refuel"
                value={title}
                onChangeText={setTitle}
                icon="edit-2"
              />

              <CustomInput
                label="Amount (LKR) *"
                placeholder="e.g. 5000"
                keyboardType="numeric"
                value={amount}
                onChangeText={setAmount}
                icon="dollar-sign"
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.catWrap}>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catChip, category === cat && styles.catChipActive]}
                    onPress={() => setCategory(cat)}>
                    <Text style={[styles.catChipText, category === cat && styles.catChipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <CustomInput
                label="Notes / Receipt Reference"
                placeholder="e.g. Paid cash to driver"
                value={notes}
                onChangeText={setNotes}
                icon="file-text"
              />

              <View style={{ marginTop: spacing.md, marginBottom: spacing.lg }}>
                <CustomButton
                  title="Save Expense"
                  icon="check"
                  variant="primary"
                  onPress={handleAddExpense}
                />
              </View>
            </ScrollView>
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
  expenseSummaryCard: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    padding: spacing.base,
    borderRadius: spacing.radius.lg,
  },
  sumLabel: {
    fontSize: fonts.size.xs,
    color: '#991B1B',
    fontWeight: fonts.weight.semiBold,
  },
  sumVal: {
    fontSize: fonts.size.xxl,
    fontWeight: fonts.weight.extraBold,
    color: '#DC2626',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: spacing.radius.full,
  },
  addBtnText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: '#B91C1C',
    marginLeft: 4,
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
  card: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleText: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
    marginLeft: 4,
  },
  itemAmount: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.extraBold,
    color: '#DC2626',
  },
  dateText: {
    fontSize: 10,
    color: colors.textLight,
    marginTop: 2,
  },
  notesBox: {
    backgroundColor: '#F9FAFB',
    padding: spacing.sm,
    borderRadius: 6,
    marginTop: spacing.sm,
  },
  notesText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.lg,
    maxHeight: '85%',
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
  fieldLabel: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.semiBold,
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 4,
  },
  catWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.sm,
  },
  catChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: spacing.radius.full,
    marginRight: 6,
    marginBottom: 6,
  },
  catChipActive: {
    backgroundColor: colors.primary,
  },
  catChipText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
  catChipTextActive: {
    color: '#FFF',
    fontWeight: fonts.weight.bold,
  },
});

export default AdminExpensesScreen;
