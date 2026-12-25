// src/screens/admin/ProductsScreen.js
// Admin only: View, add, edit and delete products

import React, { useState, useEffect, useCallback, useContext } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Alert, RefreshControl, TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { AuthContext } from '../../context/AuthContext';
import { productDB } from '../../database/productDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import QRCodeView from '../../components/common/QRCodeView';
import ProductQRModal from '../../components/common/ProductQRModal';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatWeight } from '../../utils/helpers';
import Toast from 'react-native-toast-message';

const getProductEmoji = (name) => {
  if (!name) return '🌿';
  if (name.includes('මිරිස්') && !name.includes('ගම්මිරිස්')) return '🌶️';
  if (name.includes('ගම්මිරිස්')) return '⚫';
  if (name.includes('තුනපහ') || name.includes('කළු කුඩු')) return '🍛';
  if (name.includes('අබ')) return '🟡';
  if (name.includes('කොත්තමල්ලි')) return '🌱';
  if (name.includes('කහ')) return '🌿';
  return '🌿';
};

const ProductsScreen = ({ navigation }) => {
  const { isAdmin } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filtered, setFiltered] = useState([]);
  const [selectedQRProduct, setSelectedQRProduct] = useState(null);

  useEffect(() => { fetchProducts(); }, []);

  useFocusEffect(
    useCallback(() => {
      fetchProducts();
    }, [isAdmin])
  );

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFiltered(products);
    } else {
      const q = searchQuery.toLowerCase();
      setFiltered(products.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.qr_code || '').toLowerCase().includes(q) ||
        (p.batch_no || '').toLowerCase().includes(q)
      ));
    }
  }, [searchQuery, products]);

  const fetchProducts = async () => {
    try {
      const data = isAdmin
        ? await productDB.getAllProductsAdmin()
        : await productDB.getAllProducts();
      setProducts(data || []);
      setFiltered(data || []);
    } catch (err) {
      console.log('Products fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProducts();
    setRefreshing(false);
  }, [isAdmin]);

  const handleDelete = (product) => {
    Alert.alert(
      'Delete Product',
      `Delete "${product.name}" (${formatWeight(product.weight_grams)}) from database?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await productDB.hardDeleteProduct(product.id);
              Toast.show({ type: 'success', text1: 'Product deleted successfully' });
              fetchProducts();
            } catch (err) {
              Toast.show({ type: 'error', text1: 'Error', text2: err.message });
            }
          },
        },
      ]
    );
  };

  const renderProduct = ({ item }) => {
    const isLowStock = item.stock_quantity <= item.low_stock_threshold;
    const isOutOfStock = item.stock_quantity <= 0;

    return (
      <CustomCard style={styles.productCard}>
        <View style={styles.productRow}>
          {/* Small Product QR Thumbnail */}
          <TouchableOpacity
            style={styles.qrThumbnailBox}
            onPress={() => item.qr_code && setSelectedQRProduct(item)}
            activeOpacity={item.qr_code ? 0.7 : 1}>
            {item.qr_code ? (
              <>
                <QRCodeView value={item.qr_code} size={44} padding={1} />
                <View style={styles.qrExpandBadge}>
                  <Icon name="maximize-2" size={7} color="#FFFFFF" />
                </View>
              </>
            ) : (
              <View style={styles.noQrThumbnail}>
                <Text style={{ fontSize: 20 }}>{getProductEmoji(item.name)}</Text>
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.productInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
              {!item.is_active && (
                <Badge label="Inactive" color="#6B7280" backgroundColor="#F3F4F6" />
              )}
            </View>
            <Text style={styles.productMeta}>
              {formatWeight(item.weight_grams)} • {formatCurrency(item.selling_price)}
            </Text>
            {item.qr_code ? (
              <TouchableOpacity
                onPress={() => setSelectedQRProduct(item)}
                style={styles.qrCodePillRow}>
                <Text style={styles.productQR}>QR: {item.qr_code}</Text>
                <Icon name="share-2" size={10} color="#059669" style={{ marginLeft: 4 }} />
              </TouchableOpacity>
            ) : (
              <Text style={[styles.productQR, { color: colors.warning }]}>⚠ No QR set</Text>
            )}
          </View>
          <View style={styles.stockCol}>
            <Text style={[styles.stockNum, {
              color: isOutOfStock ? colors.error : isLowStock ? colors.warning : colors.success
            }]}>
              {item.stock_quantity}
            </Text>
            <Text style={styles.stockLabel}>in stock</Text>
            {isLowStock && !isOutOfStock && (
              <View style={styles.lowStockBadge}>
                <Text style={styles.lowStockText}>Low</Text>
              </View>
            )}
            {isOutOfStock && (
              <View style={[styles.lowStockBadge, { backgroundColor: '#FEE2E2' }]}>
                <Text style={[styles.lowStockText, { color: colors.error }]}>Out</Text>
              </View>
            )}
          </View>
        </View>

        {isAdmin && (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.editBtn]}
              onPress={() => navigation.navigate('AddProduct', { product: item })}>
              <Icon name="edit-2" size={13} color="#000000" />
              <Text style={[styles.actionBtnText, { color: '#000000' }]}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.stockBtn]}
              onPress={() => navigation.navigate('StockManagement', { product: item })}>
              <Icon name="package" size={13} color="#000000" />
              <Text style={[styles.actionBtnText, { color: '#000000' }]}>Stock</Text>
            </TouchableOpacity>
            {item.qr_code ? (
              <TouchableOpacity
                style={[styles.actionBtn, styles.qrBtn]}
                onPress={() => setSelectedQRProduct(item)}>
                <Icon name="share-2" size={13} color="#000000" />
                <Text style={[styles.actionBtnText, { color: '#000000' }]}>QR / Share</Text>
              </TouchableOpacity>
            ) : null}
            {item.is_active ? (
              <TouchableOpacity
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={() => handleDelete(item)}>
                <Icon name="trash-2" size={13} color={colors.error} />
                <Text style={[styles.actionBtnText, { color: colors.error }]}>Deactivate</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </CustomCard>
    );
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading products..." />;

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Products"
        subtitle={`${products.length} products`}
        showBack
        onBack={() => {
          if (navigation.canGoBack()) {
            navigation.goBack();
          } else {
            navigation.navigate('AdminHomeTab');
          }
        }}
        rightLabel={isAdmin ? 'Add Item' : null}
        onRightPress={() => navigation.navigate('AddProduct', { product: null })}
      />

      {/* Search */}
      <View style={styles.searchContainer}>
        <Icon name="search" size={16} color={colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, QR, batch..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor={colors.textLight}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Icon name="x" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderProduct}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
        }
        ListEmptyComponent={
          <EmptyState
            icon="package"
            title={searchQuery ? 'No Results' : 'No Products'}
            message={searchQuery ? 'Try a different search term' : 'Add your first product using the + button'}
            actionTitle={isAdmin && !searchQuery ? 'Add Product' : null}
            onAction={isAdmin ? () => navigation.navigate('AddProduct', { product: null }) : null}
          />
        }
      />

      {/* Product QR Preview & Share Modal */}
      <ProductQRModal
        visible={!!selectedQRProduct}
        product={selectedQRProduct}
        onClose={() => setSelectedQRProduct(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.surface, margin: spacing.base,
    borderRadius: spacing.radius.md, borderWidth: 1, borderColor: colors.borderLight,
    paddingHorizontal: spacing.md, paddingVertical: 10,
  },
  searchIcon: { marginRight: spacing.sm },
  searchInput: { flex: 1, fontSize: fonts.size.base, color: colors.textPrimary },
  listContent: { paddingHorizontal: spacing.base, paddingBottom: spacing.xxxl },
  productCard: { marginBottom: spacing.sm, padding: spacing.md },
  productRow: { flexDirection: 'row', alignItems: 'flex-start' },
  qrThumbnailBox: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    position: 'relative',
    overflow: 'hidden',
  },
  qrExpandBadge: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    backgroundColor: '#059669',
    borderRadius: 3,
    padding: 2,
  },
  noQrThumbnail: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrCodePillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  productInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  productName: { flex: 1, fontSize: fonts.size.base, fontWeight: fonts.weight.bold, color: colors.textPrimary },
  productMeta: { fontSize: fonts.size.sm, color: colors.textSecondary, marginTop: 2 },
  productQR: { fontSize: fonts.size.xs, color: colors.textLight, marginTop: 2 },
  stockCol: { alignItems: 'center', minWidth: 52 },
  stockNum: { fontSize: fonts.size.xl, fontWeight: fonts.weight.extraBold },
  stockLabel: { fontSize: 10, color: colors.textLight },
  lowStockBadge: {
    backgroundColor: '#FEF3C7', borderRadius: 4, paddingHorizontal: 4, paddingVertical: 2, marginTop: 2,
  },
  lowStockText: { fontSize: 9, fontWeight: fonts.weight.bold, color: colors.warning },
  actionsRow: {
    flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.borderLight,
    paddingTop: spacing.sm, marginTop: spacing.sm, gap: spacing.sm, flexWrap: 'wrap',
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md,
    paddingVertical: 6, borderRadius: spacing.radius.sm, borderWidth: 1, gap: 4,
  },
  editBtn: { borderColor: '#000000', backgroundColor: 'transparent' },
  stockBtn: { borderColor: '#000000', backgroundColor: 'transparent' },
  qrBtn: { borderColor: '#000000', backgroundColor: 'transparent' },
  deleteBtn: { borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
  actionBtnText: { fontSize: fonts.size.xs, fontWeight: fonts.weight.semiBold },
});

export default ProductsScreen;

