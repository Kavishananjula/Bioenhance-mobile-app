// src/screens/admin/AdminReturnsScreen.js
// Customer & Field Sales Returns Management for Admin Mobile

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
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

const AdminReturnsScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [searchQuery, setSearchQuery] = useState('');

  const [returnsList, setReturnsList] = useState([]);

  const loadReturns = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/returns').catch(() => null);
      if (res?.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setReturnsList(res.data.data);
      }
    } catch (err) {
      console.log('Error loading returns:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReturns();
  }, [loadReturns]);

  const handleUpdateReturn = (returnId, newStatus) => {
    setReturnsList((prev) =>
      prev.map((r) => (r.id === returnId ? { ...r, status: newStatus } : r))
    );
    Alert.alert(
      'Return Updated',
      `Return request ${returnId} has been marked as ${newStatus.toUpperCase()}`
    );
  };

  const filteredReturns = returnsList.filter((item) => {
    const matchesFilter = filterStatus === 'all' || item.status === filterStatus;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      item.customerName?.toLowerCase().includes(q) ||
      item.id?.toLowerCase().includes(q) ||
      item.packageName?.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Returns & Damage"
        subtitle="Customer & Shelf Returns"
        showBack
        onBack={() => navigation.goBack()}
      />

      {/* Filter Tabs */}
      <View style={styles.tabBar}>
        {['all', 'pending', 'approved', 'rejected'].map((st) => (
          <TouchableOpacity
            key={st}
            style={[styles.tabItem, filterStatus === st && styles.tabItemActive]}
            onPress={() => setFilterStatus(st)}>
            <Text style={[styles.tabText, filterStatus === st && styles.tabTextActive]}>
              {st.charAt(0).toUpperCase() + st.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Search Input */}
      <View style={styles.searchBox}>
        <Icon name="search" size={16} color={colors.textLight} />
        <TextInput
          placeholder="Search by customer, item or return ID..."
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
              loadReturns();
            }}
            colors={[colors.primary]}
          />
        }>
        <View style={styles.listContainer}>
          {filteredReturns.length === 0 ? (
            <EmptyState
              icon="rotate-ccw"
              title="No Returns Found"
              message="No return requests match your current filters."
            />
          ) : (
            filteredReturns.map((item) => (
              <CustomCard key={item.id} style={styles.returnCard}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.returnId}>{item.id}</Text>
                    <Text style={styles.returnDate}>{item.date}</Text>
                  </View>
                  <Badge
                    text={item.status.toUpperCase()}
                    variant={
                      item.status === 'approved'
                        ? 'success'
                        : item.status === 'rejected'
                        ? 'danger'
                        : 'warning'
                    }
                    size="sm"
                  />
                </View>

                <View style={styles.divider} />

                <Text style={styles.customerName}>{item.customerName}</Text>
                <Text style={styles.invSub}>Linked Bill: {item.invoiceNumber}</Text>

                <View style={styles.itemDetailBox}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{item.packageName}</Text>
                    <Text style={styles.itemQty}>Returned Quantity: {item.quantity} units</Text>
                  </View>
                  <Text style={styles.refundAmount}>{formatCurrency(item.refundAmount)}</Text>
                </View>

                <View style={styles.reasonBox}>
                  <Icon name="alert-circle" size={14} color="#D97706" style={{ marginRight: 6 }} />
                  <Text style={styles.reasonText}>{item.reason}</Text>
                </View>

                {item.status === 'pending' && (
                  <View style={styles.actionButtonsRow}>
                    <CustomButton
                      title="Approve & Restock"
                      icon="check"
                      size="sm"
                      variant="primary"
                      style={{ flex: 1, marginRight: 6 }}
                      onPress={() => handleUpdateReturn(item.id, 'approved')}
                    />
                    <CustomButton
                      title="Reject"
                      icon="x"
                      size="sm"
                      variant="outline"
                      style={{ flex: 0.6 }}
                      onPress={() => handleUpdateReturn(item.id, 'rejected')}
                    />
                  </View>
                )}
              </CustomCard>
            ))
          )}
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
  },
  returnCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  returnId: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  returnDate: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: spacing.sm,
  },
  customerName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  invSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  itemDetailBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: spacing.sm + 2,
    borderRadius: spacing.radius.md,
    marginVertical: spacing.xs,
  },
  itemName: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  itemQty: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  refundAmount: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.extraBold,
    color: colors.error,
  },
  reasonBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    padding: spacing.sm,
    borderRadius: spacing.radius.sm,
    marginVertical: spacing.xs,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  reasonText: {
    fontSize: 11,
    color: '#92400E',
    flex: 1,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: spacing.sm,
  },
});

export default AdminReturnsScreen;
