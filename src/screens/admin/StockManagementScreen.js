// src/screens/admin/StockManagementScreen.js
// Admin screen to restock, adjust inventory, and view stock movement audit logs

import React, { useState, useEffect, useCallback, useContext } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../../context/AuthContext';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { productDB } from '../../database/productDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomButton from '../../components/common/CustomButton';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import { formatDateTime, formatWeight } from '../../utils/helpers';
import Toast from 'react-native-toast-message';
import moment from 'moment';

const ADJUST_TYPES = [
  { id: 'restock', label: '📦 Restock (+)', multiplier: 1, color: colors.success },
  { id: 'damaged', label: '⚠️ Damaged (-)', multiplier: -1, color: colors.error },
];

const QUICK_AMOUNTS = [5, 10, 20, 50, 100];

const StockManagementScreen = ({ route, navigation }) => {
  const { user: currentUser } = useContext(AuthContext);
  const initialProduct = route.params?.product || null;

  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(initialProduct);
  const [selectedName, setSelectedName] = useState(
    initialProduct?.name || 'කහ කුඩු'
  );
  const [adjustType, setAdjustType] = useState('restock');
  const [quantity, setQuantity] = useState('10');
  const [notes, setNotes] = useState('');
  const [movements, setMovements] = useState([]);
  const [lastRestockInfo, setLastRestockInfo] = useState(null);
  const [damagedItemsList, setDamagedItemsList] = useState([]);
  const [loadingDamaged, setLoadingDamaged] = useState(false);
  const [clearingDamaged, setClearingDamaged] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Extract unique product names (preserving standard Sinhala spice order)
  const uniqueNames = React.useMemo(() => {
    const list = [];
    const standardOrder = ['කහ කුඩු', 'කහ කැබලි', 'ගම්මිරිස් කුඩු', 'මිරිස් කුඩු', 'තුනපහ කුඩු'];
    standardOrder.forEach((name) => {
      if (products.some((p) => p.name === name) && !list.includes(name)) {
        list.push(name);
      }
    });
    products.forEach((p) => {
      if (p.name && !list.includes(p.name)) {
        list.push(p.name);
      }
    });
    return list;
  }, [products]);

  // Filter available weight variants for the chosen product name
  const availableVariants = React.useMemo(() => {
    return products.filter((p) => p.name === selectedName);
  }, [products, selectedName]);

  const handleSelectName = (name) => {
    setSelectedName(name);
    const variants = products.filter((p) => p.name === name);
    if (variants.length > 0) {
      // If current product weight matches one in the new product, preserve it; otherwise pick first variant
      const matchingWeight = variants.find(
        (v) => v.weight_grams === selectedProduct?.weight_grams
      );
      setSelectedProduct(matchingWeight || variants[0]);
    } else {
      setSelectedProduct(null);
    }
  };

  const handleSelectVariant = (variant) => {
    setSelectedProduct(variant);
  };

  // Whenever route.params?.product updates (e.g. user tapped 'Stock' on a product in Products screen),
  // immediately auto-fill and auto-select that exact product and weight
  useEffect(() => {
    const incoming = route.params?.product;
    if (incoming) {
      setSelectedName(incoming.name);
      setSelectedProduct(incoming);
      setAdjustType('restock');
      setLastRestockInfo(null);

      productDB.getProductById(incoming.id).then((fresh) => {
        if (fresh) {
          setSelectedProduct(fresh);
        }
      }).catch((e) => console.log('Error refreshing incoming product:', e));
    }
  }, [route.params?.product]);

  // When screen comes into focus, refresh all products and apply route.params if present
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const refreshOnFocus = async () => {
        try {
          const all = await productDB.getAllProducts();
          if (!isActive) return;
          setProducts(all || []);

          const incoming = route.params?.product;
          if (incoming) {
            setSelectedName(incoming.name);
            const fresh = await productDB.getProductById(incoming.id);
            if (!isActive) return;
            setSelectedProduct(fresh || incoming);
            setAdjustType('restock');
          } else if (all && all.length > 0) {
            setSelectedProduct((prev) => {
              if (prev) {
                const refreshedCurrent = all.find((p) => p.id === prev.id);
                return refreshedCurrent || prev;
              }
              setSelectedName(all[0].name);
              return all[0];
            });
          }
        } catch (err) {
          console.log('Stock management focus refresh error:', err);
        } finally {
          if (isActive) setLoading(false);
        }
      };

      refreshOnFocus();

      return () => {
        isActive = false;
      };
    }, [route.params?.product])
  );

  useEffect(() => {
    if (selectedProduct?.id) {
      fetchMovements(selectedProduct.id);
    }
  }, [selectedProduct?.id]);

  const fetchMovements = async (productId) => {
    try {
      const logs = await productDB.getStockMovements(productId, 30);
      setMovements(logs || []);
    } catch (err) {
      console.log('Fetch movements error:', err);
      setMovements([]);
    }
  };

  const fetchDamagedItems = async () => {
    try {
      setLoadingDamaged(true);
      const items = await productDB.getDamagedItems(true);
      setDamagedItemsList(items || []);
    } catch (err) {
      console.log('Fetch damaged error:', err);
    } finally {
      setLoadingDamaged(false);
    }
  };

  useEffect(() => {
    if (adjustType === 'damaged') {
      fetchDamagedItems();
    }
  }, [adjustType]);

  const handleClearDamaged = () => {
    Alert.alert(
      'Clean Damaged Items',
      'Are you sure you want to clean and reset all pending damaged items to zero?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clean to Zero',
          style: 'destructive',
          onPress: async () => {
            try {
              setClearingDamaged(true);
              await productDB.clearDamagedItems();
              Toast.show({
                type: 'success',
                text1: 'Damaged Records Cleared',
                text2: 'Damaged stock records have been reset to zero.',
              });
              await fetchDamagedItems();
            } catch (err) {
              Toast.show({
                type: 'error',
                text1: 'Clear Failed',
                text2: err.message,
              });
            } finally {
              setClearingDamaged(false);
            }
          },
        },
      ]
    );
  };

  const handleApplyAdjustment = async () => {
    if (!selectedProduct) {
      Toast.show({ type: 'error', text1: 'Please select a product' });
      return;
    }

    const qtyNum = parseInt(quantity, 10);
    if (isNaN(qtyNum) || qtyNum === 0) {
      Toast.show({ type: 'error', text1: 'Enter a valid non-zero quantity' });
      return;
    }

    const activeTypeObj = ADJUST_TYPES.find((t) => t.id === adjustType);
    const multiplier = activeTypeObj ? activeTypeObj.multiplier : 1;
    const effectiveQty = qtyNum * multiplier;

    try {
      setSubmitting(true);

      const res = await productDB.adjustStock({
        product_id: selectedProduct.id,
        quantity: effectiveQty,
        type: adjustType,
        notes: adjustType === 'restock' ? 'Restocked inventory' : 'Damaged stock removed',
      });

      Toast.show({
        type: 'success',
        text1: 'Stock Updated',
        text2: `New stock level: ${res.new_quantity} packets`,
      });

      // Record latest restock details for user display
      const nowFormatted = moment().format('YYYY-MM-DD • hh:mm A');
      setLastRestockInfo({
        productName: selectedProduct.name,
        weightGrams: selectedProduct.weight_grams,
        qrCode: selectedProduct.qr_code,
        previousStock: currentStock,
        addedQty: effectiveQty,
        newStock: res.new_quantity,
        adjustType: adjustType,
        date: nowFormatted,
      });

      // Update state
      setSelectedProduct((prev) => ({
        ...prev,
        stock_quantity: res.new_quantity,
      }));
      setProducts((prev) =>
        prev.map((p) =>
          p.id === selectedProduct.id ? { ...p, stock_quantity: res.new_quantity } : p
        )
      );
      setNotes('');
      setQuantity('10');

      // Refresh movement logs
      await fetchMovements(selectedProduct.id);
      if (adjustType === 'damaged') {
        await fetchDamagedItems();
      }
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Adjustment Failed',
        text2: err.message || 'Could not adjust stock',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen message="Loading stock data..." />;

  const currentStock = selectedProduct?.stock_quantity ?? 0;
  const isLow = currentStock <= (selectedProduct?.low_stock_threshold ?? 10);

  if (currentUser?.role !== 'admin' && currentUser?.role !== 'super_admin') {
    return (
      <View style={styles.container}>
        <HeaderBar title="Access Denied" showBack onBack={() => navigation.goBack()} />
        <EmptyState
          icon="lock"
          title="Admin Access Required"
          message="You do not have administrative permission to adjust stock."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Stock Management"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Step 1: Select Product Name (භාණ්ඩයේ නම තෝරන්න) */}
        <View style={styles.selectorHeader}>
          <Text style={styles.sectionLabel}>1. Select Product (භාණ්ඩය තෝරන්න)</Text>
          <Text style={styles.subLabel}>පළමුව කුළුබඩු වර්ගය තෝරන්න</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.nameChipsRow}>
          {uniqueNames.map((name) => {
            const isSelected = selectedName === name;
            return (
              <TouchableOpacity
                key={name}
                activeOpacity={0.7}
                style={[
                  styles.nameChip,
                  isSelected && styles.nameChipSelected,
                ]}
                onPress={() => handleSelectName(name)}>
                {isSelected && (
                  <Icon name="check" size={13} color="#FFFFFF" style={{ marginRight: 6 }} />
                )}
                <Text
                  style={[
                    styles.nameChipText,
                    isSelected && styles.nameChipTextSelected,
                  ]}>
                  {name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Step 2: Select Weight / Size (බර ප්‍රමාණය තෝරන්න) */}
        <View style={styles.selectorHeader}>
          <Text style={styles.sectionLabel}>2. Select Weight (බර / පැකට්ටුව තෝරන්න)</Text>
          <Text style={styles.subLabel}>
            "{selectedName}" සඳහා ලබාගත හැකි බර ප්‍රමාණය තෝරන්න
          </Text>
        </View>

        <View style={styles.variantsWrapper}>
          {availableVariants.length === 0 ? (
            <Text style={styles.noVariantsText}>මෙම භාණ්ඩයට අදාළ බර ප්‍රමාණ හමු නොවීය.</Text>
          ) : (
            <View style={styles.variantChipsGrid}>
              {availableVariants.map((variant) => {
                const isSelected = selectedProduct?.id === variant.id;
                const vStock = variant.stock_quantity ?? 0;
                const isVOut = vStock <= 0;
                const isVLow = vStock <= (variant.low_stock_threshold ?? 10);

                return (
                  <TouchableOpacity
                    key={variant.id}
                    activeOpacity={0.7}
                    style={[
                      styles.variantChip,
                      isSelected && styles.variantChipSelected,
                    ]}
                    onPress={() => handleSelectVariant(variant)}>
                    <View style={styles.variantChipTop}>
                      <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                      <Text
                        style={[
                          styles.variantWeightText,
                          isSelected && styles.variantWeightTextSelected,
                        ]}>
                        {formatWeight(variant.weight_grams)}
                      </Text>
                    </View>
                    <View style={styles.variantStockRow}>
                      <Text
                        style={[
                          styles.variantStockText,
                          {
                            color: isVOut
                              ? colors.error
                              : isVLow
                              ? colors.warning
                              : isSelected
                              ? '#1B5E20'
                              : colors.textSecondary,
                          },
                        ]}>
                        {vStock} packets left
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Current Stock Banner */}
        {selectedProduct && (
          <CustomCard style={styles.stockCard}>
            <View style={styles.stockCardRow}>
              <View style={{ flex: 1, paddingRight: spacing.sm }}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.stockCardName}>{selectedProduct.name}</Text>
                  <View style={styles.weightBadge}>
                    <Text style={styles.weightBadgeText}>
                      {formatWeight(selectedProduct.weight_grams)}
                    </Text>
                  </View>
                </View>
                <Text style={styles.stockCardBatch}>
                  Batch: {selectedProduct.batch_no || 'Standard'}
                </Text>
                <Text style={styles.stockCardQR}>
                  QR: {selectedProduct.qr_code || 'None'}
                </Text>
              </View>
              <View style={styles.stockCountBox}>
                <Text
                  style={[
                    styles.stockCountNumber,
                    { color: currentStock <= 0 ? colors.error : isLow ? colors.warning : colors.success },
                  ]}>
                  {currentStock}
                </Text>
                <Text style={styles.stockCountUnit}>packets</Text>
              </View>
            </View>
          </CustomCard>
        )}

        {/* Adjustment Action Card */}
        <CustomCard style={styles.adjustCard}>
          <Text style={styles.adjustCardTitle}>Record Adjustment</Text>

          {/* Adjustment Types */}
          <View style={styles.typeSelectorRow}>
            {ADJUST_TYPES.map((t) => {
              const isActive = adjustType === t.id;
              const isDamaged = t.id === 'damaged';
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[
                    styles.typeBtn,
                    isDamaged && styles.damagedBtn,
                    isActive && !isDamaged && { backgroundColor: t.color, borderColor: t.color },
                    isActive && isDamaged && styles.damagedBtnActive,
                  ]}
                  onPress={() => setAdjustType(t.id)}>
                  <Text
                    style={[
                      styles.typeBtnText,
                      isDamaged && !isActive && { color: '#DC2626', fontWeight: fonts.weight.bold },
                      isActive && { color: '#FFFFFF', fontWeight: fonts.weight.bold },
                    ]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {adjustType === 'damaged' ? (
            /* Damaged Items View for Admin */
            <View style={styles.damagedSection}>
              <View style={styles.damagedSectionHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.damagedSectionTitle}>
                    Reported Damaged Items (හානි වූ භාණ්ඩ)
                  </Text>
                  <Text style={styles.damagedSectionSubtitle}>
                    මුළු හානි වූ ප්‍රමාණය:{' '}
                    <Text style={{ fontWeight: 'bold', color: '#DC2626' }}>
                      {damagedItemsList.reduce((sum, item) => sum + (item.quantity || 0), 0)} packets
                    </Text>
                  </Text>
                </View>

                {damagedItemsList.length > 0 && (
                  <TouchableOpacity
                    style={styles.cleanDamagedBtn}
                    onPress={handleClearDamaged}
                    disabled={clearingDamaged}>
                    <Icon name="trash-2" size={13} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.cleanDamagedBtnText}>Clean to Zero</Text>
                  </TouchableOpacity>
                )}
              </View>

              {loadingDamaged ? (
                <LoadingSpinner message="Loading damaged items..." />
              ) : damagedItemsList.length === 0 ? (
                <View style={styles.emptyDamagedCard}>
                  <Icon name="check-circle" size={24} color="#059669" />
                  <Text style={styles.emptyDamagedTitle}>No Damaged Items (Zero)</Text>
                  <Text style={styles.emptyDamagedText}>
                    දැනට හානි වූ කිසිදු භාණ්ඩයක් වාර්තා වී නොමැත. (Total = 0)
                  </Text>
                </View>
              ) : (
                <View style={styles.damagedListContainer}>
                  {damagedItemsList.map((dmg) => (
                    <View key={dmg.id} style={styles.damagedItemCard}>
                      <View style={styles.damagedItemTop}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.damagedItemName}>{dmg.product_name}</Text>
                          <Text style={styles.damagedItemGrams}>
                            {formatWeight(dmg.weight_grams)} • {dmg.qr_code || 'No QR'}
                          </Text>
                        </View>
                        <View style={styles.damagedItemQtyBadge}>
                          <Text style={styles.damagedItemQtyText}>-{dmg.quantity} pkts</Text>
                        </View>
                      </View>
                      <View style={styles.damagedItemBottom}>
                        <Text style={styles.damagedItemDate}>
                          {formatDateTime(dmg.created_at)}
                        </Text>
                        <Text style={styles.damagedItemUser}>
                          Reported by: {dmg.reported_by || 'Sales Rep'}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : (
            /* Restock Form */
            <View>
              {/* Quantity Input */}
              <Text style={styles.fieldLabel}>Quantity</Text>
              <View style={styles.quantityInputRow}>
                <TouchableOpacity
                  style={styles.qtyStepBtn}
                  onPress={() => {
                    const cur = parseInt(quantity || '0', 10);
                    if (cur > 1) setQuantity(String(cur - 1));
                  }}>
                  <Icon name="minus" size={18} color={colors.textPrimary} />
                </TouchableOpacity>
                <TextInput
                  style={styles.quantityInput}
                  keyboardType="numeric"
                  value={quantity}
                  onChangeText={setQuantity}
                />
                <TouchableOpacity
                  style={styles.qtyStepBtn}
                  onPress={() => {
                    const cur = parseInt(quantity || '0', 10);
                    setQuantity(String(cur + 1));
                  }}>
                  <Icon name="plus" size={18} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              {/* Quick Amount Chips */}
              <View style={styles.quickChipsRow}>
                {QUICK_AMOUNTS.map((amt) => (
                  <TouchableOpacity
                    key={amt}
                    style={[
                      styles.quickChip,
                      quantity === String(amt) && styles.quickChipActive,
                    ]}
                    onPress={() => setQuantity(String(amt))}>
                    <Text
                      style={[
                        styles.quickChipText,
                        quantity === String(amt) && styles.quickChipTextActive,
                      ]}>
                      +{amt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Live Restock Calculation Preview */}
              {selectedProduct && (
                <View style={styles.previewBox}>
                  <View style={styles.previewHeader}>
                    <Icon name="info" size={13} color="#1E6F2B" style={{ marginRight: 5 }} />
                    <Text style={styles.previewTitle}>
                      Restock Calculation (තොග එකතු කිරීමේ සාරාංශය)
                    </Text>
                  </View>

                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>දැනට තොගයේ ඇති ප්‍රමාණය (Current Stock):</Text>
                    <Text style={styles.previewValMuted}>{currentStock} pkts</Text>
                  </View>

                  <View style={styles.previewRow}>
                    <Text style={styles.previewLabel}>අලුතෙන් එකතු වන ගණන (Adding Stock):</Text>
                    <Text style={[styles.previewValBold, { color: '#E53935' }]}>
                      +{parseInt(quantity || '0', 10) || 0} pkts
                    </Text>
                  </View>

                  <View style={styles.previewDivider} />

                  <View style={styles.previewRow}>
                    <Text style={styles.previewTotalLabel}>එකතු කළ පසු මුළු තොගය (New Total):</Text>
                    <Text style={styles.previewTotalVal}>
                      {currentStock + (parseInt(quantity || '0', 10) || 0)} pkts
                    </Text>
                  </View>

                  <View style={styles.previewMetaRow}>
                    <View style={styles.previewMetaItem}>
                      <Icon name="calendar" size={11} color="#4B5563" style={{ marginRight: 4 }} />
                      <Text style={styles.previewMetaText}>
                        Date: {moment().format('YYYY-MM-DD • hh:mm A')}
                      </Text>
                    </View>
                    <View style={styles.previewMetaItem}>
                      <Icon name="maximize" size={11} color="#1D4ED8" style={{ marginRight: 4 }} />
                      <Text style={styles.previewQRText}>
                        QR: {selectedProduct.qr_code}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              <CustomButton
                title="Restock Stock (+)"
                onPress={handleApplyAdjustment}
                loading={submitting}
                icon="check-circle"
                style={{ marginTop: spacing.md }}
              />
            </View>
          )}
        </CustomCard>

        {/* Last Restock / Update Record Card (යාවත්කාලීන කළ පසු විස්තරය) */}
        {lastRestockInfo && (
          <CustomCard style={styles.lastRestockCard}>
            <View style={styles.lastRestockHeader}>
              <View style={styles.lastRestockHeaderLeft}>
                <View style={styles.lastRestockIconCircle}>
                  <Icon name="check-circle" size={16} color="#059669" />
                </View>
                <View>
                  <Text style={styles.lastRestockTitle}>
                    {lastRestockInfo.adjustType === 'restock'
                      ? 'අවසන් වරට තොග එකතු කළ විස්තරය'
                      : 'අවසන් තොග සංශෝධන විස්තරය'}
                  </Text>
                  <Text style={styles.lastRestockDate}>
                    {lastRestockInfo.date}
                  </Text>
                </View>
              </View>
              <View style={styles.qrPill}>
                <Icon name="maximize" size={11} color="#1D4ED8" style={{ marginRight: 4 }} />
                <Text style={styles.qrPillText}>{lastRestockInfo.qrCode}</Text>
              </View>
            </View>

            <View style={styles.lastRestockGrid}>
              <View style={styles.lastRestockItem}>
                <Text style={styles.lastRestockLabel}>පෙර තිබූ තොගය</Text>
                <Text style={styles.lastRestockValMuted}>
                  {lastRestockInfo.previousStock} pkts
                </Text>
              </View>

              <View style={styles.lastRestockDivider} />

              <View style={styles.lastRestockItem}>
                <Text style={styles.lastRestockLabel}>අලුතෙන් එක්කළේ</Text>
                <Text style={styles.lastRestockValRed}>
                  {lastRestockInfo.addedQty > 0
                    ? `+${lastRestockInfo.addedQty}`
                    : lastRestockInfo.addedQty}{' '}
                  pkts
                </Text>
              </View>

              <View style={styles.lastRestockDivider} />

              <View style={styles.lastRestockItem}>
                <Text style={styles.lastRestockLabel}>දැනට මුළු තොගය</Text>
                <Text style={styles.lastRestockValBold}>
                  {lastRestockInfo.newStock} pkts
                </Text>
              </View>
            </View>

            <View style={styles.lastRestockFooter}>
              <Icon name="check" size={12} color="#059669" style={{ marginRight: 5 }} />
              <Text style={styles.lastRestockFooterText}>
                {lastRestockInfo.productName} ({formatWeight(lastRestockInfo.weightGrams)}) සඳහා QR කේතය ({lastRestockInfo.qrCode}) ඔස්සේ සාර්ථකව update විය.
              </Text>
            </View>
          </CustomCard>
        )}

        {/* Movement History Log */}
        <Text style={styles.sectionLabel}>Audit Trail (Recent Movements)</Text>
        {movements.length === 0 ? (
          <EmptyState
            icon="clock"
            title="No Movements Yet"
            message="Stock movements for this product will appear here"
          />
        ) : (
          movements.map((m) => {
            const isPositive = m.quantity > 0;
            return (
              <CustomCard key={m.id} style={styles.logCard}>
                <View style={styles.logRow}>
                  <View
                    style={[
                      styles.logIconBox,
                      { backgroundColor: isPositive ? '#ECFDF5' : '#FEE2E2' },
                    ]}>
                    <Icon
                      name={isPositive ? 'arrow-down-left' : 'arrow-up-right'}
                      size={16}
                      color={isPositive ? colors.success : colors.error}
                    />
                  </View>
                  <View style={styles.logInfo}>
                    <View style={styles.logTopRow}>
                      <Text style={styles.logType}>
                        {m.type.toUpperCase()}
                      </Text>
                      <Text
                        style={[
                          styles.logDelta,
                          { color: isPositive ? colors.success : colors.error },
                        ]}>
                        {isPositive ? `+${m.quantity}` : m.quantity} pkts
                      </Text>
                    </View>
                    <Text style={styles.logNotes}>
                      {m.notes || 'Inventory update'}
                    </Text>
                    <View style={styles.logBottomRow}>
                      <Text style={styles.logDate}>
                        {formatDateTime(m.created_at)}
                      </Text>
                      <Text style={styles.logStockChange}>
                        {m.quantity_before} ➔ {m.quantity_after} pkts
                      </Text>
                    </View>
                    {selectedProduct?.qr_code && (
                      <View style={styles.logQRRow}>
                        <Icon name="maximize" size={10} color="#6B7280" style={{ marginRight: 4 }} />
                        <Text style={styles.logQRText}>QR: {selectedProduct.qr_code}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </CustomCard>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing.xxl * 2,
  },
  selectorHeader: {
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  subLabel: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  nameChipsRow: {
    paddingVertical: spacing.xs,
    gap: 8,
    marginBottom: spacing.xs,
  },
  nameChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  nameChipSelected: {
    backgroundColor: '#1E6F2B',
    borderColor: '#1E6F2B',
  },
  nameChipText: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semibold,
    color: colors.textPrimary,
  },
  nameChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: fonts.weight.bold,
  },
  variantsWrapper: {
    marginBottom: spacing.md,
    marginTop: spacing.xs,
  },
  variantChipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  variantChip: {
    flex: 1,
    minWidth: 140,
    backgroundColor: '#FFFFFF',
    borderRadius: spacing.radius.md,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  variantChipSelected: {
    backgroundColor: '#E8F5E9',
    borderColor: '#1E6F2B',
  },
  variantChipTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: '#1E6F2B',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1E6F2B',
  },
  variantWeightText: {
    fontSize: fonts.size.sm + 1,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  variantWeightTextSelected: {
    color: '#1B5E20',
  },
  variantStockRow: {
    marginTop: 6,
    paddingLeft: 26,
  },
  variantStockText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.medium,
  },
  noVariantsText: {
    fontSize: fonts.size.sm,
    color: colors.textLight,
    fontStyle: 'italic',
    paddingVertical: 8,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  weightBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  weightBadgeText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: '#065F46',
  },
  stockCardQR: {
    fontSize: fonts.size.xs,
    color: '#2563EB',
    marginTop: 2,
    fontWeight: fonts.weight.medium,
  },
  stockCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
    backgroundColor: '#FFFFFF',
  },
  stockCardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stockCardName: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  stockCardBatch: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  stockCountBox: {
    alignItems: 'center',
  },
  stockCountNumber: {
    fontSize: fonts.size.xxl,
    fontWeight: fonts.weight.bold,
  },
  stockCountUnit: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  adjustCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  adjustCardTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: spacing.radius.sm,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  typeBtnText: {
    fontSize: fonts.size.xs,
    color: colors.textPrimary,
    fontWeight: fonts.weight.medium,
  },
  fieldLabel: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  quantityInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  qtyStepBtn: {
    width: 44,
    height: 44,
    borderRadius: spacing.radius.md,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quantityInput: {
    flex: 1,
    height: 44,
    textAlign: 'center',
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginHorizontal: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  quickChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: spacing.radius.sm,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickChipActive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#A7F3D0',
  },
  quickChipText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: colors.textSecondary,
  },
  quickChipTextActive: {
    color: colors.primary,
  },
  notesInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: spacing.md,
    height: 40,
    fontSize: fonts.size.sm,
    color: colors.textPrimary,
  },
  logCard: {
    marginBottom: spacing.xs + 2,
    padding: spacing.sm + 2,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  logInfo: {
    flex: 1,
  },
  logTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logType: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  logDelta: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
  },
  logNotes: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  logBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  logDate: {
    fontSize: 10,
    color: colors.textLight,
  },
  logStockChange: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
  logQRRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  logQRText: {
    fontSize: 10,
    color: '#2563EB',
    fontWeight: fonts.weight.medium,
  },

  // Live Restock Preview Styles
  previewBox: {
    marginTop: spacing.sm + 2,
    marginBottom: spacing.xs,
    padding: spacing.sm + 2,
    backgroundColor: '#F0FDF4',
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  previewTitle: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.bold,
    color: '#166534',
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  previewLabel: {
    fontSize: fonts.size.xs,
    color: '#374151',
  },
  previewValMuted: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.semiBold,
    color: '#6B7280',
  },
  previewValBold: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.bold,
  },
  previewDivider: {
    height: 1,
    backgroundColor: '#DCFCE7',
    marginVertical: 4,
  },
  previewTotalLabel: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.bold,
    color: '#15803D',
  },
  previewTotalVal: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: '#15803D',
  },
  previewMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#DCFCE7',
  },
  previewMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewMetaText: {
    fontSize: 10,
    color: '#4B5563',
  },
  previewQRText: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
    color: '#1D4ED8',
  },

  // Last Restock Summary Card Styles
  lastRestockCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#86EFAC',
  },
  lastRestockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  lastRestockHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 6,
  },
  lastRestockIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  lastRestockTitle: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.bold,
    color: '#065F46',
  },
  lastRestockDate: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 1,
  },
  qrPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  qrPillText: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
    color: '#1D4ED8',
  },
  lastRestockGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: spacing.radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    marginVertical: spacing.xs,
  },
  lastRestockItem: {
    flex: 1,
    alignItems: 'center',
  },
  lastRestockDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E5E7EB',
  },
  lastRestockLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  lastRestockValMuted: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
    color: '#4B5563',
  },
  lastRestockValRed: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: '#E53935',
  },
  lastRestockValBold: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: '#1E6F2B',
  },
  lastRestockFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  lastRestockFooterText: {
    fontSize: 10,
    color: '#059669',
    fontWeight: fonts.weight.medium,
    flex: 1,
  },

  // Damaged Button & Section Styles
  damagedBtn: {
    backgroundColor: '#FEE2E2',
    borderColor: '#F87171',
    borderWidth: 1.5,
  },
  damagedBtnActive: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  damagedSection: {
    marginTop: spacing.sm,
  },
  damagedSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
    paddingBottom: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: '#FEE2E2',
  },
  damagedSectionTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: '#991B1B',
  },
  damagedSectionSubtitle: {
    fontSize: fonts.size.xs,
    color: '#4B5563',
    marginTop: 2,
  },
  cleanDamagedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: spacing.radius.sm,
  },
  cleanDamagedBtnText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: '#FFFFFF',
  },
  emptyDamagedCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.lg,
    backgroundColor: '#F0FDF4',
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  emptyDamagedTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: '#166534',
    marginTop: 6,
  },
  emptyDamagedText: {
    fontSize: fonts.size.xs,
    color: '#4B5563',
    marginTop: 2,
    textAlign: 'center',
  },
  damagedListContainer: {
    gap: 8,
  },
  damagedItemCard: {
    backgroundColor: '#FFF5F5',
    borderRadius: spacing.radius.md,
    padding: spacing.sm + 2,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  damagedItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  damagedItemName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: '#991B1B',
  },
  damagedItemGrams: {
    fontSize: fonts.size.xs,
    color: '#4B5563',
    marginTop: 2,
  },
  damagedItemQtyBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F87171',
  },
  damagedItemQtyText: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.bold,
    color: '#DC2626',
  },
  damagedItemBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#FEE2E2',
  },
  damagedItemDate: {
    fontSize: 10,
    color: '#6B7280',
  },
  damagedItemUser: {
    fontSize: 10,
    color: '#6B7280',
    fontStyle: 'italic',
  },
});

export default StockManagementScreen;
