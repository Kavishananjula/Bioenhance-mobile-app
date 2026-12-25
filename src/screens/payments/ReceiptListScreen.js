// src/screens/payments/ReceiptListScreen.js

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { receiptDB } from '../../database/receiptDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatDateTime } from '../../utils/helpers';
import Toast from 'react-native-toast-message';

const ReceiptListScreen = ({ navigation }) => {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  useEffect(() => {
    fetchReceipts();
  }, []);

  const fetchReceipts = async () => {
    try {
      setLoading(true);
      const data = await receiptDB.getAllReceipts();
      setReceipts(data || []);
    } catch (err) {
      console.log('Fetch receipts error:', err);
      setReceipts([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchReceipts();
    setRefreshing(false);
  }, []);

  const renderReceipt = ({ item }) => {
    return (
      <CustomCard style={styles.card}>
        <View style={styles.cardRow}>
          {item.image_uri ? (
            <TouchableOpacity onPress={() => setPreviewImage(item.image_uri)}>
              <Image source={{ uri: item.image_uri }} style={styles.thumb} />
            </TouchableOpacity>
          ) : (
            <View style={styles.placeholderThumb}>
              <Icon name="file-text" size={20} color={colors.textLight} />
            </View>
          )}

          <View style={styles.infoCol}>
            <View style={styles.topRow}>
              <Text style={styles.amount}>{formatCurrency(item.amount)}</Text>
            </View>

            <Text style={styles.bankName}>
              {item.bank_name ? `🏦 ${item.bank_name}` : 'Direct Deposit / Transfer'}
            </Text>

            {item.reference_number && (
              <Text style={styles.refText}>Ref: {item.reference_number}</Text>
            )}

            <View style={styles.bottomRow}>
              <Text style={styles.dateText}>{item.payment_date || formatDateTime(item.created_at)}</Text>
              <View style={styles.statusPill}>
                <Text style={styles.statusText}>Successful</Text>
              </View>
            </View>
          </View>
        </View>
      </CustomCard>
    );
  };

  return (
    <View style={styles.container}>
      <HeaderBar
        title="My Receipts"
        showBack
        onBack={() => navigation.goBack()}
        rightIcon="plus"
        onRightPress={() => navigation.navigate('ReceiptUpload')}
      />

      {loading ? (
        <LoadingSpinner fullScreen message="Loading receipts..." />
      ) : (
        <FlatList
          data={receipts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderReceipt}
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
              icon="upload"
              title="No Receipts Uploaded"
              message="Tap '+' to record bank slips or transfer receipts"
            />
          }
        />
      )}

      {/* Image Preview Modal */}
      <Modal
        visible={Boolean(previewImage)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}>
        <View style={styles.modalBg}>
          <TouchableOpacity
            style={styles.closeModalBtn}
            onPress={() => setPreviewImage(null)}>
            <Icon name="x" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          {previewImage && (
            <Image
              source={{ uri: previewImage }}
              style={styles.fullPreviewImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: spacing.base, paddingBottom: spacing.xxl },
  card: { marginBottom: spacing.sm, padding: spacing.md },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  thumb: {
    width: 60,
    height: 60,
    borderRadius: spacing.radius.sm,
    marginRight: spacing.md,
    backgroundColor: '#F3F4F6',
  },
  placeholderThumb: {
    width: 60,
    height: 60,
    borderRadius: spacing.radius.sm,
    marginRight: spacing.md,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amount: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  bankName: {
    fontSize: fonts.size.xs + 1,
    color: colors.textPrimary,
    marginTop: 2,
    fontWeight: fonts.weight.medium,
  },
  refText: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  dateText: {
    fontSize: fonts.size.xs - 1,
    color: colors.textLight,
  },
  statusPill: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: fonts.weight.bold,
    color: '#DC2626', // Red
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
  },
  closeModalBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  fullPreviewImage: {
    width: '100%',
    height: '80%',
  },
});

export default ReceiptListScreen;
