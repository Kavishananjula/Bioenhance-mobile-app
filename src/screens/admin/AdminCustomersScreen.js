// src/screens/admin/AdminCustomersScreen.js
// Customer Directory & Outstanding Balances for Admin Mobile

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
  Linking,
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
import { customerDB } from '../../database/customerDB';

const AdminCustomersScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);

  // New Customer Form State
  const [name, setName] = useState('');
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [creditLimit, setCreditLimit] = useState('50000');

  const [customers, setCustomers] = useState([]);

  const loadCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const rows = await customerDB.getAllCustomers();
      if (rows && rows.length > 0) {
        setCustomers(
          rows.map((c) => ({
            id: c.id,
            name: c.full_name,
            shop_name: c.shop_name || c.full_name,
            phone: c.mobile_number,
            address: c.address,
            route: c.route || 'Local Route',
            outstanding_balance: c.outstanding_balance || 0,
            credit_limit: c.credit_limit || 50000,
            total_purchases: c.total_purchases || 0,
          }))
        );
      } else {
        setCustomers([]);
      }
    } catch (err) {
      console.log('Error loading customers from SQLite:', err);
      setCustomers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [loadCustomers])
  );

  const handleCreateCustomer = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Required Fields', 'Please enter customer name and phone number.');
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        shop_name: shopName.trim() || name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        credit_limit: parseFloat(creditLimit) || 50000,
        outstanding_balance: 0,
      };

      const created = await customerDB.createCustomer({
        full_name: name.trim(),
        mobile_number: phone.trim(),
        address: address.trim(),
      });

      await loadCustomers();
      setModalVisible(false);
      setName('');
      setShopName('');
      setPhone('');
      setAddress('');
      Alert.alert('Customer Added', `${name.trim()} has been registered.`);
    } catch (err) {
      Alert.alert('Error', 'Could not add customer.');
    }
  };

  const handleCall = (phoneNumber) => {
    if (phoneNumber) {
      Linking.openURL(`tel:${phoneNumber}`).catch(() => {
        Alert.alert('Error', 'Could not initiate phone call.');
      });
    }
  };

  const filtered = customers.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.name?.toLowerCase().includes(q) ||
      c.shop_name?.toLowerCase().includes(q) ||
      c.phone?.includes(q) ||
      c.address?.toLowerCase().includes(q)
    );
  });

  const totalOutstanding = customers.reduce(
    (acc, curr) => acc + (parseFloat(curr.outstanding_balance) || 0),
    0
  );

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Customers"
        subtitle="Retailers & Wholesale Buyers"
        showBack
        onBack={() => navigation.goBack()}
        rightIcon="user-plus"
        onRightPress={() => setModalVisible(true)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadCustomers();
            }}
            colors={[colors.primary]}
          />
        }>
        {/* Outstanding Total Header Card */}
        <View style={styles.topCardContainer}>
          <CustomCard style={styles.summaryCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View>
                <Text style={styles.sumLabel}>Total Customer Outstanding Due</Text>
                <Text style={styles.sumVal}>{formatCurrency(totalOutstanding)}</Text>
                <Text style={styles.sumSub}>Across {customers.length} retail outlets</Text>
              </View>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => setModalVisible(true)}>
                <Icon name="plus" size={14} color="#1E6F2B" />
                <Text style={styles.addBtnText}>New Client</Text>
              </TouchableOpacity>
            </View>
          </CustomCard>
        </View>

        {/* Search Input */}
        <View style={styles.searchBox}>
          <Icon name="search" size={16} color={colors.textLight} />
          <TextInput
            placeholder="Search by shop name, owner, phone or address..."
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

        <View style={styles.listContainer}>
          {filtered.length === 0 ? (
            <EmptyState
              icon="users"
              title="No Customers Found"
              message="No customers match your search query."
            />
          ) : (
            filtered.map((item) => (
              <CustomCard key={item.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.shopName}>{item.shop_name}</Text>
                    <Text style={styles.contactName}>{item.name}</Text>
                    <Text style={styles.addressText} numberOfLines={1}>
                      📍 {item.address}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.dueText,
                        item.outstanding_balance > 0 ? { color: colors.error } : { color: colors.success },
                      ]}>
                      {item.outstanding_balance > 0
                        ? formatCurrency(item.outstanding_balance)
                        : 'Settled'}
                    </Text>
                    <Badge
                      text={item.outstanding_balance > 0 ? 'DUE' : 'CLEARED'}
                      variant={item.outstanding_balance > 0 ? 'warning' : 'success'}
                      size="sm"
                    />
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.cardFooter}>
                  <Text style={styles.limitText}>
                    Limit: {formatCurrency(item.credit_limit || 50000)} • Orders: {item.total_purchases || 0}
                  </Text>
                  <TouchableOpacity
                    style={styles.callBtn}
                    onPress={() => handleCall(item.phone)}>
                    <Icon name="phone" size={13} color="#2563EB" />
                    <Text style={styles.callBtnText}>{item.phone}</Text>
                  </TouchableOpacity>
                </View>
              </CustomCard>
            ))
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add Customer Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Customer</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 4 }}>
                <Icon name="x" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <CustomInput
                label="Shop / Business Name *"
                placeholder="e.g. Lanka Wholesale Stores"
                value={shopName}
                onChangeText={setShopName}
                icon="shopping-bag"
              />

              <CustomInput
                label="Owner / Contact Name *"
                placeholder="e.g. Sunil Perera"
                value={name}
                onChangeText={setName}
                icon="user"
              />

              <CustomInput
                label="Phone Number *"
                placeholder="e.g. 0771234567"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                icon="phone"
              />

              <CustomInput
                label="Shop Address *"
                placeholder="e.g. No 12, Main Street, Nugegoda"
                value={address}
                onChangeText={setAddress}
                icon="map-pin"
              />

              <CustomInput
                label="Credit Limit (LKR)"
                placeholder="e.g. 50000"
                keyboardType="numeric"
                value={creditLimit}
                onChangeText={setCreditLimit}
                icon="dollar-sign"
              />

              <View style={{ marginTop: spacing.md, marginBottom: spacing.lg }}>
                <CustomButton
                  title="Register Customer"
                  icon="check"
                  variant="primary"
                  onPress={handleCreateCustomer}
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
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    padding: spacing.base,
    borderRadius: spacing.radius.lg,
  },
  sumLabel: {
    fontSize: fonts.size.xs,
    color: '#1E40AF',
    fontWeight: fonts.weight.semiBold,
  },
  sumVal: {
    fontSize: fonts.size.xxl,
    fontWeight: fonts.weight.extraBold,
    color: '#1D4ED8',
    marginTop: 2,
  },
  sumSub: {
    fontSize: 11,
    color: '#3B82F6',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#93C5FD',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: spacing.radius.full,
  },
  addBtnText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: '#1D4ED8',
    marginLeft: 4,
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
  shopName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  contactName: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  addressText: {
    fontSize: 11,
    color: colors.textLight,
    marginTop: 2,
  },
  dueText: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.extraBold,
    marginBottom: 3,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: spacing.sm,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  limitText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: spacing.radius.full,
  },
  callBtnText: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: fonts.weight.bold,
    marginLeft: 4,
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

export default AdminCustomersScreen;
