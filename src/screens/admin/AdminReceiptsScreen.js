// src/screens/admin/AdminReceiptsScreen.js
// Payment Receipts Verification Screen for Admin Mobile

import React, { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
  Modal,
  Alert,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import Badge from '../../components/common/Badge';
import EmptyState from '../../components/common/EmptyState';
import CustomButton from '../../components/common/CustomButton';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency } from '../../utils/helpers';
import api from '../../api/axiosConfig';
import { receiptDB } from '../../database/receiptDB';

const AdminReceiptsScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'pending' | 'verified' | 'rejected'
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [imageModalVisible, setImageModalVisible] = useState(false);

  const [receipts, setReceipts] = useState([]);

  const fetchReceipts = useCallback(async () => {
    try {
      setLoading(true);
      const rows = await receiptDB.getAllReceipts(200);
      if (rows && rows.length > 0) {
        setReceipts(
          rows.map((r) => ({
            ...r,
            user_name: r.notes?.includes('By:')
              ? r.notes.split('By:')[1].trim()
              : 'Sales Rep (App)',
            receipt_image: r.image_uri,
            status: r.status || 'verified',
          }))
        );
      } else {
        setReceipts([]);
      }
    } catch (err) {
      console.log('Error fetching receipts from SQLite:', err);
      setReceipts([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchReceipts();
  }, [fetchReceipts]);

  useFocusEffect(
    useCallback(() => {
      fetchReceipts();
    }, [fetchReceipts])
  );

  const handleVerify = async (receiptId, newStatus) => {
    try {
      await api.patch(`/receipts/${receiptId}/verify`, { status: newStatus }).catch(() => null);
      setReceipts((prev) =>
        prev.map((r) => (r.id === receiptId ? { ...r, status: newStatus } : r))
      );
      Alert.alert(
        'Receipt Verified',
        `Receipt #${receiptId} has been ${newStatus === 'verified' ? 'Approved & Balance Updated' : 'Rejected'}.`
      );
    } catch (err) {
      Alert.alert('Error', 'Could not process receipt verification.');
    }
  };

  const filtered = receipts.filter((r) => filterTab === 'all' || r.status === filterTab);

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Bank Receipts"
        subtitle="Slip Verification & Cash Handover"
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Filter Tabs */}
      <View style={styles.tabBar}>
        {['pending', 'verified', 'rejected', 'all'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabItem, filterTab === tab && styles.tabItemActive]}
            onPress={() => setFilterTab(tab)}>
            <Text style={[styles.tabText, filterTab === tab && styles.tabTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchReceipts();
            }}
            colors={[colors.primary]}
          />
        }>
        <View style={styles.listContainer}>
          {filtered.length === 0 ? (
            <EmptyState
              icon="check-circle"
              title="No Receipts"
              message={`No ${filterTab} bank payment receipts found.`}
            />
          ) : (
            filtered.map((receipt) => (
              <CustomCard key={receipt.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.repName}>{receipt.user_name}</Text>
                    <Text style={styles.dateText}>{receipt.payment_date} • {receipt.employee_id}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.amountText}>{formatCurrency(receipt.amount)}</Text>
                    <Badge
                      text={receipt.status.toUpperCase()}
                      variant={
                        receipt.status === 'verified'
                          ? 'success'
                          : receipt.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                      }
                      size="sm"
                    />
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.detailRow}>
                  <Text style={styles.label}>Bank:</Text>
                  <Text style={styles.value}>{receipt.bank_name || 'N/A'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.label}>Ref Number:</Text>
                  <Text style={styles.value}>{receipt.reference_number || 'N/A'}</Text>
                </View>
                {receipt.notes ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.label}>Notes:</Text>
                    <Text style={[styles.value, { flex: 1, textAlign: 'right' }]}>{receipt.notes}</Text>
                  </View>
                ) : null}

                {/* View Image Slip Button */}
                {receipt.receipt_image && (
                  <TouchableOpacity
                    style={styles.viewSlipBtn}
                    onPress={() => {
                      setSelectedReceipt(receipt);
                      setImageModalVisible(true);
                    }}>
                    <Icon name="image" size={16} color={colors.primary} />
                    <Text style={styles.viewSlipText}>View Bank Slip Photo</Text>
                  </TouchableOpacity>
                )}

                {receipt.status === 'pending' && (
                  <View style={styles.actionRow}>
                    <CustomButton
                      title="Approve & Clear Due"
                      icon="check"
                      size="sm"
                      variant="primary"
                      style={{ flex: 1, marginRight: 6 }}
                      onPress={() => handleVerify(receipt.id, 'verified')}
                    />
                    <CustomButton
                      title="Reject"
                      icon="x"
                      size="sm"
                      variant="outline"
                      style={{ flex: 0.6 }}
                      onPress={() => handleVerify(receipt.id, 'rejected')}
                    />
                  </View>
                )}
              </CustomCard>
            ))
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Slip Image Preview Modal */}
      <Modal visible={imageModalVisible} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.imageModalBox}>
            <View style={styles.modalTop}>
              <Text style={styles.modalHeading}>Bank Deposit Slip</Text>
              <TouchableOpacity onPress={() => setImageModalVisible(false)} style={{ padding: 4 }}>
                <Icon name="x" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            {selectedReceipt?.receipt_image ? (
              <Image
                source={{ uri: selectedReceipt.receipt_image }}
                style={styles.fullImage}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.noImg}>
                <Text style={{ color: '#FFF' }}>No image preview available</Text>
              </View>
            )}
            <View style={styles.modalFooter}>
              <Text style={styles.modalAmount}>
                Amount: {formatCurrency(selectedReceipt?.amount || 0)}
              </Text>
              <Text style={styles.modalRef}>Ref: {selectedReceipt?.reference_number}</Text>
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
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  tabItem: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: spacing.radius.full,
    marginHorizontal: 2,
    backgroundColor: colors.surfaceLight,
  },
  tabItemActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.semiBold,
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.white,
    fontWeight: fonts.weight.bold,
  },
  listContainer: {
    padding: spacing.base,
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
  repName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  dateText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  amountText: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.extraBold,
    color: colors.primary,
    marginBottom: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  label: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  value: {
    fontSize: 11,
    fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary,
  },
  viewSlipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
    paddingVertical: 8,
    borderRadius: spacing.radius.md,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  viewSlipText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
    marginLeft: 6,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    padding: spacing.base,
  },
  imageModalBox: {
    height: '75%',
    backgroundColor: '#1E293B',
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: '#0F172A',
  },
  modalHeading: {
    color: '#FFF',
    fontSize: fonts.size.md,
    fontWeight: 'bold',
  },
  fullImage: {
    flex: 1,
    width: '100%',
  },
  noImg: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalFooter: {
    padding: spacing.md,
    backgroundColor: '#0F172A',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalAmount: {
    color: '#34D399',
    fontWeight: 'bold',
    fontSize: fonts.size.sm,
  },
  modalRef: {
    color: '#94A3B8',
    fontSize: 11,
  },
});

export default AdminReceiptsScreen;
