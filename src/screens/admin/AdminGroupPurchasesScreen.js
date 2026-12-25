// src/screens/admin/AdminGroupPurchasesScreen.js
// Bulk Raw Turmeric Group Purchases Management for Admin Mobile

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
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import CustomButton from '../../components/common/CustomButton';
import CustomInput from '../../components/common/CustomInput';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency } from '../../utils/helpers';
import api from '../../api/axiosConfig';

const AdminGroupPurchasesScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  // New Batch Form
  const [title, setTitle] = useState('');
  const [targetWeightKg, setTargetWeightKg] = useState('');
  const [pricePerKg, setPricePerKg] = useState('850');
  const [notes, setNotes] = useState('');

  const [batches, setBatches] = useState([]);

  const loadBatches = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/group-purchases').catch(() => null);
      if (res?.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setBatches(res.data.data);
      }
    } catch (err) {
      console.log('Error loading group purchases:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const handleCreateBatch = async () => {
    const kg = parseFloat(targetWeightKg);
    const price = parseFloat(pricePerKg);

    if (!title.trim() || isNaN(kg) || kg <= 0) {
      Alert.alert('Required Fields', 'Please enter batch title and valid weight in kg.');
      return;
    }

    try {
      const payload = {
        title: title.trim(),
        total_weight_kg: kg,
        price_per_kg: price,
        total_cost: kg * price,
        status: 'open',
        contributions_count: 1,
        created_at: new Date().toISOString().split('T')[0],
      };

      await api.post('/group-purchases', payload).catch(() => null);

      const newBatch = {
        id: Date.now(),
        group_purchase_number: `GP-2026-00${batches.length + 1}`,
        ...payload,
      };

      setBatches([newBatch, ...batches]);
      setModalVisible(false);
      setTitle('');
      setTargetWeightKg('');
      Alert.alert('Batch Created', `Group purchase ${newBatch.group_purchase_number} opened.`);
    } catch (err) {
      Alert.alert('Error', 'Could not open group purchase batch.');
    }
  };

  const getStatusVariant = (st) => {
    switch (st) {
      case 'completed':
        return 'success';
      case 'allocated':
        return 'info';
      default:
        return 'warning';
    }
  };

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Group Purchases"
        subtitle="Bulk Farmer Sourcing & Harvest Batches"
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
              loadBatches();
            }}
            colors={[colors.primary]}
          />
        }>
        <View style={styles.topCardContainer}>
          <CustomCard style={styles.summaryCard}>
            <Text style={styles.sumLabel}>Total Bulk Turmeric Procured</Text>
            <Text style={styles.sumVal}>
              {batches.reduce((acc, curr) => acc + (curr.total_weight_kg || 0), 0)} kg
            </Text>
            <Text style={styles.sumSub}>
              Total Procurement Value:{' '}
              {formatCurrency(batches.reduce((acc, curr) => acc + (curr.total_cost || 0), 0))}
            </Text>
          </CustomCard>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Procurement Batches ({batches.length})</Text>
        </View>

        <View style={styles.listContainer}>
          {batches.length === 0 ? (
            <EmptyState
              icon="layers"
              title="No Batches Found"
              message="No group purchase batches available."
            />
          ) : (
            batches.map((batch) => (
              <CustomCard key={batch.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.batchNumber}>{batch.group_purchase_number}</Text>
                    <Text style={styles.batchTitle}>{batch.title}</Text>
                  </View>
                  <Badge
                    text={batch.status.toUpperCase()}
                    variant={getStatusVariant(batch.status)}
                    size="sm"
                  />
                </View>

                <View style={styles.divider} />

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Weight</Text>
                    <Text style={styles.statVal}>{batch.total_weight_kg} kg</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Price/kg</Text>
                    <Text style={styles.statVal}>{formatCurrency(batch.price_per_kg)}</Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Total Cost</Text>
                    <Text style={[styles.statVal, { color: colors.primary }]}>
                      {formatCurrency(batch.total_cost)}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.contribText}>
                    👥 {batch.contributions_count} Farmer / Partner Allocations
                  </Text>
                  <Text style={styles.dateText}>Opened: {batch.created_at}</Text>
                </View>
              </CustomCard>
            ))
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* New Batch Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Open Group Purchase Batch</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 4 }}>
                <Icon name="x" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <CustomInput
                label="Harvest / Batch Title *"
                placeholder="e.g. November Matale Turmeric Rhizome"
                value={title}
                onChangeText={setTitle}
                icon="tag"
              />

              <CustomInput
                label="Target Weight (kg) *"
                placeholder="e.g. 1000"
                keyboardType="numeric"
                value={targetWeightKg}
                onChangeText={setTargetWeightKg}
                icon="box"
              />

              <CustomInput
                label="Purchase Price per kg (LKR) *"
                placeholder="e.g. 850"
                keyboardType="numeric"
                value={pricePerKg}
                onChangeText={setPricePerKg}
                icon="dollar-sign"
              />

              <CustomInput
                label="Notes / Origin Details"
                placeholder="e.g. Cooperative farmer collection point"
                value={notes}
                onChangeText={setNotes}
                icon="file-text"
              />

              <View style={{ marginTop: spacing.md, marginBottom: spacing.lg }}>
                <CustomButton
                  title="Initialize Batch"
                  icon="check"
                  variant="primary"
                  onPress={handleCreateBatch}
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
  summaryCard: {
    backgroundColor: '#0F766E',
    padding: spacing.base,
    borderRadius: spacing.radius.lg,
  },
  sumLabel: {
    fontSize: fonts.size.xs,
    color: '#CCFBF1',
    fontWeight: fonts.weight.semiBold,
  },
  sumVal: {
    fontSize: fonts.size.xxl,
    fontWeight: fonts.weight.extraBold,
    color: '#FFFFFF',
    marginVertical: 4,
  },
  sumSub: {
    fontSize: 11,
    color: '#99F6E4',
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
  batchNumber: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  batchTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    padding: spacing.sm,
    borderRadius: spacing.radius.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  statVal: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F9FAFB',
    paddingTop: spacing.xs + 2,
  },
  contribText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  dateText: {
    fontSize: 10,
    color: colors.textLight,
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
});

export default AdminGroupPurchasesScreen;
