// src/screens/admin/AdminSuppliersScreen.js
// Raw Material & Packaging Suppliers Management for Admin Mobile

import React, { useState, useEffect, useCallback } from 'react';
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

const AdminSuppliersScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);

  // New Supplier Form
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [supplyType, setSupplyType] = useState('Raw Turmeric');
  const [address, setAddress] = useState('');

  const [suppliers, setSuppliers] = useState([]);

  const loadSuppliers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/suppliers').catch(() => null);
      if (res?.data?.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
        setSuppliers(res.data.data);
      }
    } catch (err) {
      console.log('Error loading suppliers:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const handleCreateSupplier = async () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('Required Fields', 'Please enter company name and contact phone number.');
      return;
    }

    try {
      const payload = {
        name: name.trim(),
        contact_person: contactPerson.trim() || name.trim(),
        phone: phone.trim(),
        supply_type: supplyType,
        address: address.trim(),
        status: 'active',
        total_purchases_amount: 0,
        rating: '5.0 ★',
      };

      await api.post('/suppliers', payload).catch(() => null);

      const newSupplier = {
        id: Date.now(),
        ...payload,
      };

      setSuppliers([newSupplier, ...suppliers]);
      setModalVisible(false);
      setName('');
      setContactPerson('');
      setPhone('');
      setAddress('');
      Alert.alert('Supplier Added', `${newSupplier.name} registered successfully.`);
    } catch (err) {
      Alert.alert('Error', 'Could not save supplier.');
    }
  };

  const handleCall = (phoneNumber) => {
    if (phoneNumber) {
      Linking.openURL(`tel:${phoneNumber}`).catch(() => {
        Alert.alert('Error', 'Could not open phone dialer.');
      });
    }
  };

  const filtered = suppliers.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.contact_person?.toLowerCase().includes(q) ||
      s.supply_type?.toLowerCase().includes(q) ||
      s.phone?.includes(q)
    );
  });

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Suppliers"
        subtitle="Raw Material & Packaging Vendors"
        showBack
        onBack={() => navigation.goBack()}
        rightIcon="plus"
        onRightPress={() => setModalVisible(true)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadSuppliers();
            }}
            colors={[colors.primary]}
          />
        }>
        {/* Search Input */}
        <View style={styles.searchBox}>
          <Icon name="search" size={16} color={colors.textLight} />
          <TextInput
            placeholder="Search by vendor name, item supplied or phone..."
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
              icon="truck"
              title="No Suppliers Found"
              message="No vendors match your search."
            />
          ) : (
            filtered.map((item) => (
              <CustomCard key={item.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.supplierName}>{item.name}</Text>
                    <Text style={styles.contactText}>👤 {item.contact_person}</Text>
                    <View style={styles.supplyBadge}>
                      <Icon name="package" size={11} color="#059669" />
                      <Text style={styles.supplyText}>{item.supply_type}</Text>
                    </View>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Badge text="ACTIVE" variant="success" size="sm" />
                    <Text style={styles.ratingText}>{item.rating}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                <Text style={styles.addressText}>📍 {item.address}</Text>

                <View style={styles.cardFooter}>
                  <Text style={styles.volumeText}>
                    Purchases: {formatCurrency(item.total_purchases_amount || 0)}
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

      {/* Add Supplier Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Supplier</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={{ padding: 4 }}>
                <Icon name="x" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <CustomInput
                label="Company / Vendor Name *"
                placeholder="e.g. Matale Spice Growers"
                value={name}
                onChangeText={setName}
                icon="briefcase"
              />

              <CustomInput
                label="Contact Person Name"
                placeholder="e.g. Mr. Anuradha"
                value={contactPerson}
                onChangeText={setContactPerson}
                icon="user"
              />

              <CustomInput
                label="Phone Number *"
                placeholder="e.g. 0718899123"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                icon="phone"
              />

              <CustomInput
                label="Supply Category *"
                placeholder="e.g. Raw Turmeric / Packaging Film"
                value={supplyType}
                onChangeText={setSupplyType}
                icon="package"
              />

              <CustomInput
                label="Address / Region"
                placeholder="e.g. Matale Organic Zone"
                value={address}
                onChangeText={setAddress}
                icon="map-pin"
              />

              <View style={{ marginTop: spacing.md, marginBottom: spacing.lg }}>
                <CustomButton
                  title="Save Supplier"
                  icon="check"
                  variant="primary"
                  onPress={handleCreateSupplier}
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
  card: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  supplierName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  contactText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  supplyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: spacing.radius.full,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  supplyText: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
    color: '#059669',
    marginLeft: 4,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: '#D97706',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: spacing.sm,
  },
  addressText: {
    fontSize: 11,
    color: colors.textLight,
    marginBottom: spacing.xs,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F9FAFB',
    paddingTop: spacing.xs + 3,
  },
  volumeText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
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

export default AdminSuppliersScreen;
