// src/screens/admin/AdminPurchaseOrdersScreen.js
// Purchase Orders Management for Admin Mobile

import React, { useState, useEffect, useCallback } from 'react';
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
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency } from '../../utils/helpers';
import api from '../../api/axiosConfig';

const AdminPurchaseOrdersScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'pending' | 'approved' | 'completed'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const [orders, setOrders] = useState([]);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/purchase-orders').catch(() => null);
      if (res?.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setOrders(res.data.data);
      }
    } catch (err) {
      console.log('Error fetching purchase orders:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await api.patch(`/purchase-orders/${orderId}/status`, { status: newStatus }).catch(() => null);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => ({ ...prev, status: newStatus }));
      }
      Alert.alert('Status Updated', `Order marked as ${newStatus.toUpperCase()}`);
    } catch (err) {
      Alert.alert('Error', 'Could not update order status');
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesTab = activeTab === 'all' || o.status === activeTab;
    const matchesSearch =
      o.order_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.user_name?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const getStatusVariant = (st) => {
    switch (st) {
      case 'approved':
        return 'info';
      case 'completed':
        return 'success';
      case 'rejected':
      case 'cancelled':
        return 'danger';
      default:
        return 'warning';
    }
  };

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Purchase Orders"
        subtitle="Stock Requests & Agent Orders"
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Filter Tabs */}
      <View style={styles.tabBar}>
        {['all', 'pending', 'approved', 'completed'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabItem, activeTab === tab && styles.tabItemActive]}
            onPress={() => setActiveTab(tab)}>
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search Input */}
      <View style={styles.searchBox}>
        <Icon name="search" size={16} color={colors.textLight} />
        <TextInput
          placeholder="Search by PO number or sales rep..."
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchOrders();
            }}
            colors={[colors.primary]}
          />
        }>
        <View style={styles.listContainer}>
          {filteredOrders.length === 0 ? (
            <EmptyState
              icon="inbox"
              title="No Purchase Orders"
              message="No orders match your filter criteria."
            />
          ) : (
            filteredOrders.map((order) => (
              <TouchableOpacity
                key={order.id}
                activeOpacity={0.85}
                onPress={() => {
                  setSelectedOrder(order);
                  setModalVisible(true);
                }}>
                <CustomCard style={styles.orderCard}>
                  <View style={styles.orderHeader}>
                    <View>
                      <Text style={styles.orderNumber}>{order.order_number}</Text>
                      <Text style={styles.orderDate}>{order.created_at}</Text>
                    </View>
                    <Badge
                      text={order.status.toUpperCase()}
                      variant={getStatusVariant(order.status)}
                      size="sm"
                    />
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.orderBody}>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Sales Rep:</Text>
                      <Text style={styles.infoVal}>{order.user_name || 'Assigned Rep'}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Delivery:</Text>
                      <Text style={styles.infoVal}>{order.delivery_method?.toUpperCase()}</Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Payment:</Text>
                      <Text style={styles.infoVal}>{order.payment_method?.toUpperCase()}</Text>
                    </View>
                  </View>

                  <View style={styles.orderFooter}>
                    <Text style={styles.totalLabel}>Total Amount:</Text>
                    <Text style={styles.totalValue}>{formatCurrency(order.total_amount)}</Text>
                  </View>
                </CustomCard>
              </TouchableOpacity>
            ))
          )}
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Order Detail Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{selectedOrder?.order_number}</Text>
                <Text style={styles.modalSubtitle}>Order Details & Item List</Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <Icon name="x" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 380 }}>
              <Text style={styles.modalSectionTitle}>Items Ordered</Text>
              {selectedOrder?.items?.map((item, idx) => (
                <View key={idx} style={styles.modalItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalItemName}>{item.package_name}</Text>
                    <Text style={styles.modalItemSub}>
                      {item.quantity} pkts × {formatCurrency(item.unit_price)}
                    </Text>
                  </View>
                  <Text style={styles.modalItemTotal}>{formatCurrency(item.total_price)}</Text>
                </View>
              ))}

              <View style={styles.modalTotalCard}>
                <Text style={styles.modalTotalLabel}>Order Grand Total:</Text>
                <Text style={styles.modalGrandTotal}>
                  {formatCurrency(selectedOrder?.total_amount || 0)}
                </Text>
              </View>

              {selectedOrder?.notes ? (
                <View style={styles.notesBox}>
                  <Text style={styles.notesLabel}>Notes / Instructions:</Text>
                  <Text style={styles.notesText}>{selectedOrder.notes}</Text>
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.modalActions}>
              {selectedOrder?.status === 'pending' && (
                <>
                  <CustomButton
                    title="Approve Order"
                    variant="primary"
                    icon="check"
                    style={{ flex: 1, marginRight: 6 }}
                    onPress={() => {
                      handleUpdateStatus(selectedOrder.id, 'approved');
                    }}
                  />
                  <CustomButton
                    title="Reject"
                    variant="outline"
                    icon="x"
                    style={{ flex: 0.8 }}
                    onPress={() => {
                      handleUpdateStatus(selectedOrder.id, 'rejected');
                    }}
                  />
                </>
              )}

              {selectedOrder?.status === 'approved' && (
                <CustomButton
                  title="Mark Completed / Stock Handed Over"
                  variant="primary"
                  icon="check-circle"
                  style={{ width: '100%' }}
                  onPress={() => {
                    handleUpdateStatus(selectedOrder.id, 'completed');
                  }}
                />
              )}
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
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.base,
    marginVertical: spacing.sm,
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
  listContainer: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.xs,
  },
  orderCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderNumber: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  orderDate: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: spacing.sm,
  },
  orderBody: {
    marginBottom: spacing.xs,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  infoLabel: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  infoVal: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
  },
  totalLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.medium,
    color: colors.textSecondary,
  },
  totalValue: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.extraBold,
    color: colors.primary,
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
  modalSubtitle: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  closeBtn: {
    padding: 6,
  },
  modalSectionTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  modalItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalItemName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary,
  },
  modalItemSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  modalItemTotal: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  modalTotalCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    padding: spacing.md,
    borderRadius: spacing.radius.md,
    marginVertical: spacing.md,
  },
  modalTotalLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: '#065F46',
  },
  modalGrandTotal: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.extraBold,
    color: '#047857',
  },
  notesBox: {
    backgroundColor: '#F9FAFB',
    padding: spacing.md,
    borderRadius: spacing.radius.md,
    marginBottom: spacing.md,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  notesText: {
    fontSize: fonts.size.xs,
    color: colors.textPrimary,
  },
  modalActions: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
});

export default AdminPurchaseOrdersScreen;
