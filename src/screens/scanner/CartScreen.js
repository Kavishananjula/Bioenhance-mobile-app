// src/screens/scanner/CartScreen.js

import React, { useState, useContext, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import moment from 'moment';
import Icon from '@expo/vector-icons/Feather';
import { CartContext } from '../../context/CartContext';
import { AuthContext } from '../../context/AuthContext';
import { invoiceDB } from '../../database/invoiceDB';
import { customerDB } from '../../database/customerDB';
import { usePrinter } from '../../hooks/usePrinter';
import { syncInvoiceToCloud } from '../../services/firebaseSyncService';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomInput from '../../components/common/CustomInput';
import CustomButton from '../../components/common/CustomButton';
import ConfirmModal from '../../components/common/ConfirmModal';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatWeight } from '../../utils/helpers';
import { validateCustomerForm } from '../../utils/validators';
import { PAYMENT_METHODS, ID_TYPES } from '../../utils/constants';
import DropDownPicker from 'react-native-dropdown-picker';
import Toast from 'react-native-toast-message';

const CartScreen = ({ navigation }) => {
  const {
    cartItems,
    customer,
    discount,
    setCustomer,
    setDiscount,
    removeFromCart,
    updateQuantity,
    clearCart,
    getSubtotal,
    getTotal,
    getTotalItems,
    getTotalGrams,
  } = useContext(CartContext);
  const { user } = useContext(AuthContext);
  const { printInvoice } = usePrinter();

  // Customer form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNIC, setCustomerNIC] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [idType, setIdType] = useState('nic');
  const [idTypeOpen, setIdTypeOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [discountType, setDiscountType] = useState('percentage'); // 'percentage' | 'fixed'
  const [discountInput, setDiscountInput] = useState('');
  const [paidAmountInput, setPaidAmountInput] = useState('');

  // Calculate discount dynamically based on type (percentage or fixed LKR)
  const subtotal = getSubtotal();
  const numericDiscountVal = parseFloat(discountInput) || 0;
  const calculatedDiscount = useMemo(() => {
    if (numericDiscountVal <= 0) return 0;
    if (discountType === 'percentage') {
      return Math.round(((subtotal * numericDiscountVal) / 100) * 100) / 100;
    }
    return Math.min(numericDiscountVal, subtotal);
  }, [subtotal, numericDiscountVal, discountType]);

  // Keep CartContext discount in sync with the calculated discount
  useEffect(() => {
    setDiscount(calculatedDiscount);
  }, [calculatedDiscount, setDiscount]);

  // Paid and Due (Credit / ණය) calculations
  const totalPayable = getTotal();
  const enteredPaid =
    paidAmountInput.trim() === '' ? totalPayable : parseFloat(paidAmountInput) || 0;
  const calculatedDue = Math.max(0, totalPayable - enteredPaid);
  const calculatedPaymentStatus =
    calculatedDue === 0 ? 'paid' : enteredPaid > 0 ? 'partial' : 'due';

  // Search state
  const [searchResults, setSearchResults] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  // Submit state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const scrollViewRef = useRef(null);

  // Quick 1-tap Walk-in / Cash Customer setup
  const handleQuickWalkIn = () => {
    setCustomerName('Cash Customer (සාමාන්‍ය පාරිභෝගික)');
    setCustomerPhone('0770000000');
    setCustomerNIC('');
    setCustomerAddress('Retail Sale');
    setErrors({});
    Toast.show({
      type: 'info',
      text1: 'Quick Customer Applied',
      text2: 'Set as Walk-in Cash Customer',
      position: 'top',
      visibilityTime: 1200,
    });
  };

  // Search customer by phone in local SQLite
  const searchCustomer = async (phone) => {
    setCustomerPhone(phone);
    if (phone.length >= 7) {
      setIsSearching(true);
      try {
        const results = await customerDB.searchCustomer({ phone });
        setSearchResults(results || []);
      } catch (error) {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    } else {
      setSearchResults([]);
    }
  };

  // Select existing customer
  const selectCustomer = (cust) => {
    setSelectedCustomer(cust);
    setCustomerName(cust.full_name);
    setCustomerPhone(cust.mobile_number);
    setCustomerNIC(cust.nic_number || '');
    setCustomerAddress(cust.address || '');
    setSearchResults([]);
    Toast.show({
      type: 'success',
      text1: 'Customer Selected',
      text2: `${cust.full_name} - ${cust.total_purchases} previous purchases`,
      position: 'bottom',
    });
  };

  // Handle submit
  const handleSubmit = async () => {
    if (cartItems.length === 0) {
      Toast.show({
        type: 'error',
        text1: 'Empty Cart',
        text2: 'Please add items to cart before submitting',
        position: 'top',
      });
      return;
    }

    // Auto-fill fallback if user didn't enter customer details for a quick cash sale
    let nameToValidate = customerName?.trim();
    let phoneToValidate = customerPhone?.trim();

    if (!nameToValidate && !phoneToValidate) {
      nameToValidate = 'Cash Customer (සාමාන්‍ය පාරිභෝගික)';
      phoneToValidate = '0770000000';
      setCustomerName(nameToValidate);
      setCustomerPhone(phoneToValidate);
    } else if (!nameToValidate) {
      nameToValidate = 'Cash Customer';
      setCustomerName(nameToValidate);
    } else if (!phoneToValidate) {
      phoneToValidate = '0770000000';
      setCustomerPhone(phoneToValidate);
    }

    const validation = validateCustomerForm({
      full_name: nameToValidate,
      mobile_number: phoneToValidate,
      nic_number: customerNIC,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      Toast.show({
        type: 'error',
        text1: 'Customer Details Required',
        text2: validation.errors.full_name || validation.errors.mobile_number || 'Please check customer details',
        position: 'top',
      });
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }

    setErrors({});
    setShowConfirm(true);
  };

  const confirmSubmit = async () => {
    if (isSubmitting) return;
    try {
      setIsSubmitting(true);

      // Step 1: Create or get customer from local SQLite
      let customerId = selectedCustomer?.id;
      const finalCustomerName =
        customerName?.trim() || 'Cash Customer (සාමාන්‍ය පාරිභෝගික)';
      const finalCustomerPhone = customerPhone?.trim() || '0770000000';

      if (!customerId) {
        const newCustomer = await customerDB.createCustomer({
          full_name: finalCustomerName,
          mobile_number: finalCustomerPhone,
          nic_number: customerNIC?.trim() || null,
          id_type: idType || 'nic',
          address: customerAddress?.trim() || null,
        });
        customerId = newCustomer?.id;
      }

      // Step 2: Create invoice atomically (stock deducted inside same SQLite transaction)
      const invoiceData = {
        customer_id: customerId,
        customer_name: finalCustomerName,
        customer_phone: finalCustomerPhone,
        customer_nic: customerNIC?.trim() || null,
        customer_address: customerAddress?.trim() || null,
        items: cartItems.map((item) => ({
          product_id: item.product_package_id,
          product_name: item.package_name,
          weight_grams: item.weight_grams,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total_price,
        })),
        subtotal: getSubtotal(),
        discount_amount: calculatedDiscount,
        total_amount: totalPayable,
        paid_amount: enteredPaid,
        due_amount: calculatedDue,
        payment_status: calculatedPaymentStatus,
        payment_method: paymentMethod,
        created_by: user?.id || null,
        notes:
          discountType === 'percentage' && numericDiscountVal > 0
            ? `Discount: ${numericDiscountVal}%`
            : null,
      };

      const invoice = await invoiceDB.createInvoice(invoiceData);

      // Async background sync to Firebase Cloud Firestore (if online)
      syncInvoiceToCloud(invoice).catch(() => {});

      // Step 3: Try to print via Goojprt MTP-3B
      try {
        await printInvoice(invoice);
        Toast.show({
          type: 'success',
          text1: '🖨️ Receipt Printed!',
          text2: '80mm receipt sent to Goojprt MTP-3B',
        });
      } catch (printError) {
        Toast.show({
          type: 'info',
          text1: 'Invoice Saved',
          text2: 'Invoice recorded. Go to Settings > Printer Setup to connect.',
        });
      }

      // Step 4: Reset state
      clearCart();
      setCustomerName('');
      setCustomerPhone('');
      setCustomerNIC('');
      setCustomerAddress('');
      setSelectedCustomer(null);
      setDiscountInput('');
      setDiscountType('percentage');
      setPaidAmountInput('');
      setShowConfirm(false);

      Toast.show({
        type: 'success',
        text1: '✅ Invoice Created!',
        text2: `Invoice ${invoice.invoice_number}`,
        position: 'top',
      });

      // Navigate to invoice detail
      try {
        navigation.navigate('InvoiceDetail', { invoiceId: invoice.id });
      } catch (_) {
        navigation.navigate('InvoicesTab', {
          screen: 'InvoiceDetail',
          params: { invoiceId: invoice.id },
        });
      }

    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to create invoice',
      });
    } finally {
      setIsSubmitting(false);
      setShowConfirm(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <View style={styles.container}>
        <HeaderBar
          title="Cart"
          showBack
          onBack={() => navigation.goBack()}
        />
        <EmptyState
          icon="shopping-cart"
          title="Cart is Empty"
          message="Scan QR codes to add items"
          actionTitle="Start Scanning"
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Cart"
        subtitle={`${getTotalItems()} items`}
        showBack
        onBack={() => navigation.goBack()}
        rightIcon="trash-2"
        onRightPress={() => {
          Alert.alert('Clear Cart', 'Remove all items?', [
            { text: 'Cancel' },
            { text: 'Clear', onPress: clearCart, style: 'destructive' },
          ]);
        }}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="none">

        {/* Live POS Bill Slip Receipt Preview */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>🧾 Live Bill Preview (බිල්පත් පෙරදසුන)</Text>
          <Text style={styles.sectionSubtitle}>{getTotalItems()} pkts in bill</Text>
        </View>

        <View style={styles.receiptContainer}>
          {/* Sawtooth Top Edge */}
          <View style={styles.sawtoothRow}>
            {Array.from({ length: 28 }).map((_, i) => (
              <View key={`top-${i}`} style={styles.sawtoothTeeth} />
            ))}
          </View>

          <View style={styles.receiptPaper}>
            {/* Receipt Header */}
            <View style={styles.receiptHeader}>
              <Text style={styles.receiptStoreLogo}>🌿</Text>
              <Text style={styles.receiptStoreName}>BIOENHANCE SPICES</Text>
              <Text style={styles.receiptStoreSub}>NATURAL & ORGANIC SPICES (PVT) LTD</Text>
              <Text style={styles.receiptMetaText}>No. 45, Temple Road, Kandy • Tel: 077 123 4567</Text>
              <View style={styles.receiptBadge}>
                <Text style={styles.receiptBadgeText}>CASH RECEIPT / BILL SLIP</Text>
              </View>
              <View style={styles.receiptInfoRow}>
                <Text style={styles.receiptInfoText}>Date: {moment().format('YYYY-MM-DD • hh:mm A')}</Text>
                <Text style={styles.receiptInfoText}>Rep: {user?.full_name || 'Charith'}</Text>
              </View>
              {customerName ? (
                <View style={styles.receiptCustomerRow}>
                  <Text style={styles.receiptCustomerText}>Customer: {customerName}</Text>
                </View>
              ) : null}
            </View>

            {/* Dashed Separator */}
            <View style={styles.dashedDivider} />

            {/* Table Header */}
            <View style={styles.receiptTableHeader}>
              <Text style={[styles.receiptTableCol, { flex: 2.2 }]}>ITEM & GRAMS</Text>
              <Text style={[styles.receiptTableCol, { flex: 1.4, textAlign: 'center' }]}>QTY</Text>
              <Text style={[styles.receiptTableCol, { flex: 1.6, textAlign: 'right' }]}>AMOUNT (LKR)</Text>
            </View>

            <View style={styles.dashedDivider} />

            {/* Receipt Items List with Live Inline Qty Editor */}
            {cartItems.map((item) => (
              <View key={item.id} style={styles.receiptItemRow}>
                <View style={{ flex: 2.2 }}>
                  <Text style={styles.receiptItemName}>{item.package_name}</Text>
                  <Text style={styles.receiptItemWeight}>
                    {formatWeight(item.weight_grams)} • @{formatCurrency(item.unit_price)}
                  </Text>
                </View>

                {/* Inline Qty Modifiers */}
                <View style={styles.receiptQtyContainer}>
                  <TouchableOpacity
                    style={styles.receiptQtyBtn}
                    onPress={() => updateQuantity(item.id, item.quantity - 1)}
                    hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}>
                    <Icon name="minus" size={12} color="#15803D" />
                  </TouchableOpacity>
                  <Text style={styles.receiptQtyText}>{item.quantity}</Text>
                  <TouchableOpacity
                    style={styles.receiptQtyBtn}
                    onPress={() => updateQuantity(item.id, item.quantity + 1)}
                    hitSlop={{ top: 5, bottom: 5, left: 5, right: 5 }}>
                    <Icon name="plus" size={12} color="#15803D" />
                  </TouchableOpacity>
                </View>

                {/* Line Total & Remove */}
                <View style={[styles.receiptPriceCol, { flex: 1.6 }]}>
                  <Text style={styles.receiptItemTotal}>
                    {formatCurrency(item.total_price)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => removeFromCart(item.id)}
                    style={styles.receiptDeleteBtn}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                    <Icon name="trash-2" size={13} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {/* Dashed Separator */}
            <View style={styles.dashedDivider} />

            {/* Calculations & Totals */}
            <View style={styles.receiptSummarySection}>
              <View style={styles.receiptSummaryRow}>
                <Text style={styles.receiptSummaryLabel}>Total Packages:</Text>
                <Text style={styles.receiptSummaryVal}>{getTotalItems()} pkts</Text>
              </View>
              <View style={styles.receiptSummaryRow}>
                <Text style={styles.receiptSummaryLabel}>Total Net Weight:</Text>
                <Text style={styles.receiptSummaryVal}>{formatWeight(getTotalGrams())}</Text>
              </View>
              <View style={styles.receiptSummaryRow}>
                <Text style={styles.receiptSummaryLabel}>Subtotal:</Text>
                <Text style={styles.receiptSummaryVal}>{formatCurrency(getSubtotal())}</Text>
              </View>

              {calculatedDiscount > 0 && (
                <View style={styles.receiptSummaryRow}>
                  <Text style={[styles.receiptSummaryLabel, { color: '#DC2626', fontWeight: fonts.weight.bold }]}>
                    Discount {discountType === 'percentage' ? `(${numericDiscountVal}%)` : ''}:
                  </Text>
                  <Text style={[styles.receiptSummaryVal, { color: '#DC2626' }]}>
                    -{formatCurrency(calculatedDiscount)}
                  </Text>
                </View>
              )}
            </View>

            {/* Double Border Line for Grand Total */}
            <View style={styles.doubleDivider} />

            {/* Grand Total Row */}
            <View style={styles.receiptGrandTotalRow}>
              <View>
                <Text style={styles.receiptGrandTotalLabel}>TOTAL PAYABLE</Text>
                <Text style={styles.receiptGrandTotalSub}>මුළු එකතුව (LKR)</Text>
              </View>
              <Text style={styles.receiptGrandTotalAmount}>
                {formatCurrency(getTotal())}
              </Text>
            </View>

            <View style={styles.doubleDivider} />

            {/* Realistic Thermal Barcode & Thank You */}
            <View style={styles.receiptBarcodeWrapper}>
              <View style={styles.barcodeStrip}>
                {[3, 1, 4, 2, 5, 1, 2, 6, 1, 3, 4, 2, 5, 1, 4, 2, 6, 1, 3, 2, 4, 1, 5, 2, 3, 1].map((w, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.barcodeBar,
                      { width: w, marginHorizontal: idx % 2 === 0 ? 1.5 : 2.5 },
                    ]}
                  />
                ))}
              </View>
              <Text style={styles.barcodeSerial}>* BIO-RECEIPT-{getTotalItems()}PKT *</Text>
              <Text style={styles.receiptFooterThanks}>*** THANK YOU! COME AGAIN ***</Text>
              <Text style={styles.receiptFooterGuarantee}>🌿 100% Pure Natural Spices Guaranteed 🌿</Text>
            </View>
          </View>

          {/* Sawtooth Bottom Edge */}
          <View style={styles.sawtoothBottomRow}>
            {Array.from({ length: 28 }).map((_, i) => (
              <View key={`bot-${i}`} style={styles.sawtoothBottomTeeth} />
            ))}
          </View>
        </View>

        {/* Add More Button */}
        <CustomButton
          title="+ Scan More Items (තව භාණ්ඩ Scan කරන්න)"
          onPress={() => navigation.goBack()}
          variant="outline"
          icon="plus"
          size="sm"
          style={{ marginBottom: spacing.lg }}
        />

        {/* Customer Details */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Customer Details</Text>
          <TouchableOpacity
            style={styles.quickCustomerBtn}
            onPress={handleQuickWalkIn}
            activeOpacity={0.7}>
            <Icon name="zap" size={13} color="#16A34A" />
            <Text style={styles.quickCustomerBtnText}>⚡ Quick Walk-in (සාමාන්‍ය)</Text>
          </TouchableOpacity>
        </View>
        <CustomCard>
          <CustomInput
            label="Mobile Number"
            placeholder="07X-XXXXXXX"
            value={customerPhone}
            onChangeText={searchCustomer}
            icon="phone"
            keyboardType="phone-pad"
            error={errors.mobile_number}
            required
          />

          {/* Search Results */}
          {searchResults.length > 0 && (
            <View style={styles.searchResults}>
              <Text style={styles.searchTitle}>Existing Customers:</Text>
              {searchResults.map((cust) => (
                <TouchableOpacity
                  key={cust.id}
                  style={styles.searchItem}
                  onPress={() => selectCustomer(cust)}>
                  <Icon name="user-check" size={16} color={colors.primary} />
                  <View style={styles.searchItemInfo}>
                    <Text style={styles.searchItemName}>{cust.full_name}</Text>
                    <Text style={styles.searchItemPhone}>
                      {cust.mobile_number} • {cust.total_purchases} purchases
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={16} color={colors.textLight} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {selectedCustomer && (
            <View style={styles.selectedCustomerBadge}>
              <Icon name="check-circle" size={16} color={colors.success} />
              <Text style={styles.selectedCustomerText}>
                Existing customer selected
              </Text>
              <TouchableOpacity onPress={() => {
                setSelectedCustomer(null);
                setCustomerName('');
                setCustomerNIC('');
              }}>
                <Icon name="x" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          )}

          <CustomInput
            label="Customer Name"
            placeholder="Full name"
            value={customerName}
            onChangeText={setCustomerName}
            icon="user"
            error={errors.full_name}
            required
          />

          <Text style={styles.dropdownLabel}>ID Type (හැඳුනුම්පත් වර්ගය)</Text>
          <View style={styles.selectorChipsRow}>
            {[
              { id: 'nic', label: '🪪 NIC' },
              { id: 'driving_license', label: '🚗 License' },
            ].map((it) => {
              const isSelected = idType === it.id;
              return (
                <TouchableOpacity
                  key={it.id}
                  style={[styles.selectorChip, isSelected && styles.selectorChipSelected]}
                  onPress={() => setIdType(it.id)}>
                  <Text
                    style={[
                      styles.selectorChipText,
                      isSelected && styles.selectorChipTextSelected,
                    ]}>
                    {it.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <CustomInput
            label={idType === 'driving_license' ? 'Driving License Number' : 'NIC Number'}
            placeholder={idType === 'driving_license' ? 'e.g. B1234567' : 'e.g. 199012345678 or 901234567V'}
            value={customerNIC}
            onChangeText={setCustomerNIC}
            icon="credit-card"
            error={errors.nic_number}
            autoCapitalize="characters"
          />

          <CustomInput
            label="Location / Shop Name (ස්ථානය / කඩේ නම)"
            placeholder="e.g. Kandy Super City or Peradeniya"
            value={customerAddress}
            onChangeText={setCustomerAddress}
            icon="map-pin"
          />
        </CustomCard>

        {/* Payment & Discount Section */}
        <Text style={styles.sectionTitle}>Payment & Discount</Text>
        <CustomCard>
          <Text style={styles.dropdownLabel}>Payment Method (ගෙවීම් ක්‍රමය)</Text>
          <View style={styles.selectorChipsRow}>
            {[
              { id: 'cash', label: '💵 Cash (මුදල්)' },
              { id: 'card', label: '💳 Card' },
              { id: 'bank_transfer', label: '🏦 Transfer' },
              { id: 'credit', label: '📝 Credit (ණය)' },
            ].map((pm) => {
              const isSelected = paymentMethod === pm.id;
              return (
                <TouchableOpacity
                  key={pm.id}
                  style={[styles.selectorChip, isSelected && styles.selectorChipSelected]}
                  onPress={() => {
                    setPaymentMethod(pm.id);
                    if (pm.id === 'credit') {
                      // Prompt initial 0 (Full Credit), while allowing user to type partial advance received
                      if (paidAmountInput === '' || parseFloat(paidAmountInput) === totalPayable) {
                        setPaidAmountInput('0');
                      }
                    }
                  }}>
                  <Text
                    style={[
                      styles.selectorChipText,
                      isSelected && styles.selectorChipTextSelected,
                    ]}>
                    {pm.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Discount Type Selector */}
          <Text style={styles.dropdownLabel}>Discount Type (වට්ටම් වර්ගය)</Text>
          <View style={styles.discountTypeToggle}>
            <TouchableOpacity
              style={[
                styles.discountTypeBtn,
                discountType === 'percentage' && styles.discountTypeBtnActive,
              ]}
              onPress={() => setDiscountType('percentage')}>
              <Icon
                name="percent"
                size={13}
                color={discountType === 'percentage' ? '#FFFFFF' : colors.textPrimary}
              />
              <Text
                style={[
                  styles.discountTypeBtnText,
                  discountType === 'percentage' && styles.discountTypeBtnTextActive,
                ]}>
                Percentage (% ප්‍රතිශතය)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.discountTypeBtn,
                discountType === 'fixed' && styles.discountTypeBtnActive,
              ]}
              onPress={() => setDiscountType('fixed')}>
              <Icon
                name="tag"
                size={13}
                color={discountType === 'fixed' ? '#FFFFFF' : colors.textPrimary}
              />
              <Text
                style={[
                  styles.discountTypeBtnText,
                  discountType === 'fixed' && styles.discountTypeBtnTextActive,
                ]}>
                Fixed LKR (ස්ථාවර මුදල)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Quick Percentage Presets */}
          {discountType === 'percentage' && (
            <View style={styles.quickPresetRow}>
              {[0, 3, 5, 10, 15, 20].map((pct) => (
                <TouchableOpacity
                  key={pct}
                  style={[
                    styles.quickPresetBtn,
                    discountInput === String(pct) && styles.quickPresetBtnActive,
                  ]}
                  onPress={() => setDiscountInput(pct === 0 ? '' : String(pct))}>
                  <Text
                    style={[
                      styles.quickPresetText,
                      discountInput === String(pct) && styles.quickPresetTextActive,
                    ]}>
                    {pct === 0 ? 'Clear' : `${pct}%`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <CustomInput
            label={
              discountType === 'percentage'
                ? 'Discount Percentage (%) (උදා: 5% සඳහා 5)'
                : 'Discount Amount (LKR)'
            }
            placeholder={discountType === 'percentage' ? 'e.g. 5' : '0.00'}
            value={discountInput}
            onChangeText={(text) => {
              const sanitized = text.replace(/[^0-9.]/g, '');
              if (discountType === 'percentage' && parseFloat(sanitized) > 100) {
                setDiscountInput('100');
              } else {
                setDiscountInput(sanitized);
              }
            }}
            icon={discountType === 'percentage' ? 'percent' : 'tag'}
            keyboardType="numeric"
          />

          {calculatedDiscount > 0 && (
            <View style={styles.discountPreviewBadge}>
              <Icon name="check-circle" size={14} color="#16A34A" />
              <Text style={styles.discountPreviewText}>
                {discountType === 'percentage'
                  ? `Applied ${numericDiscountVal}% = -${formatCurrency(calculatedDiscount)} OFF (බිල්පතෙන් අඩු විය)`
                  : `Discount applied = -${formatCurrency(calculatedDiscount)} OFF`}
              </Text>
            </View>
          )}

          {/* Amount Paid / Received (ලැබුණු මුදල) */}
          <Text style={[styles.dropdownLabel, { marginTop: spacing.md }]}>
            Amount Received (ලැබුණු මුදල - LKR)
          </Text>
          <View style={styles.quickPaidRow}>
            <TouchableOpacity
              style={[
                styles.quickPaidBtn,
                (paidAmountInput !== '0' && (paidAmountInput === '' || parseFloat(paidAmountInput) === totalPayable)) &&
                  styles.quickPaidBtnActive,
              ]}
              onPress={() => setPaidAmountInput(String(totalPayable))}>
              <Text
                style={[
                  styles.quickPaidBtnText,
                  (paidAmountInput !== '0' && (paidAmountInput === '' || parseFloat(paidAmountInput) === totalPayable)) &&
                    styles.quickPaidBtnTextActive,
                ]}>
                Full ({formatCurrency(totalPayable)})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.quickPaidBtn,
                paidAmountInput === '0' && styles.quickPaidBtnActive,
              ]}
              onPress={() => setPaidAmountInput('0')}>
              <Text
                style={[
                  styles.quickPaidBtnText,
                  paidAmountInput === '0' && styles.quickPaidBtnTextActive,
                ]}>
                Zero Paid (රු. 0)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.quickPaidBtn,
                paidAmountInput !== '' && paidAmountInput !== '0' && parseFloat(paidAmountInput) < totalPayable &&
                  styles.quickPaidBtnActive,
              ]}
              onPress={() => {
                if (paidAmountInput === '' || paidAmountInput === '0' || parseFloat(paidAmountInput) === totalPayable) {
                  setPaidAmountInput('');
                }
              }}>
              <Text
                style={[
                  styles.quickPaidBtnText,
                  paidAmountInput !== '' && paidAmountInput !== '0' && parseFloat(paidAmountInput) < totalPayable &&
                    styles.quickPaidBtnTextActive,
                ]}>
                Partial (අත්තිකාරම්)
              </Text>
            </TouchableOpacity>
          </View>

          <CustomInput
            label="Received Amount (අත්තිකාරම් හෝ ලැබුණු මුදල මෙහි ඇතුළත් කරන්න)"
            placeholder="0.00"
            value={paidAmountInput}
            onChangeText={(text) => {
              const sanitized = text.replace(/[^0-9.]/g, '');
              setPaidAmountInput(sanitized);
            }}
            icon="dollar-sign"
            keyboardType="numeric"
            editable={true}
          />

          {calculatedDue > 0 ? (
            <View style={styles.dueAlertBadge}>
              <Icon name="alert-triangle" size={16} color="#DC2626" />
              <View style={{ marginLeft: 8, flex: 1 }}>
                <Text style={styles.dueAlertTitle}>
                  ණය / හිඟ මුදල (Due): {formatCurrency(calculatedDue)}
                </Text>
                <Text style={styles.dueAlertSubtitle}>
                  පාරිභෝගිකයාගෙන් තව ලැබිය යුතු ණය මුදලක් ලෙස Invoice එකට සටහන් වේ.
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.fullPaidBadge}>
              <Icon name="check-circle" size={15} color="#16A34A" />
              <Text style={styles.fullPaidText}>
                සම්පූර්ණ මුදල ගෙවා ඇත (Full Paid - ණය මුදලක් නොමැත).
              </Text>
            </View>
          )}
        </CustomCard>

        {/* Submit Button */}
        <CustomButton
          title="Submit & Print Invoice 🖨️"
          onPress={handleSubmit}
          size="lg"
          icon="printer"
          loading={isSubmitting}
          style={{ marginBottom: spacing.xxxl }}
        />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Confirm Modal */}
      <ConfirmModal
        visible={showConfirm}
        title="Create Invoice?"
        message={`Total: ${formatCurrency(totalPayable)}\nPaid (ලැබුණු): ${formatCurrency(enteredPaid)}${
          calculatedDue > 0 ? `\n⚠️ Due / ණය මුදල: ${formatCurrency(calculatedDue)}` : ''
        }\nCustomer: ${customerName}\n${getTotalItems()} items will be invoiced and printed.`}
        icon="file-text"
        iconColor={colors.primary}
        confirmText="Submit & Print"
        onConfirm={confirmSubmit}
        onCancel={() => setShowConfirm(false)}
        loading={isSubmitting}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: Platform.OS === 'android' ? 140 : 160,
  },
  sectionTitle: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    fontSize: fonts.size.sm,
    color: colors.primary,
    fontWeight: fonts.weight.semiBold,
  },
  quickCustomerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    gap: 4,
  },
  quickCustomerBtnText: {
    color: '#15803D',
    fontSize: 11.5,
    fontWeight: '700',
  },
  // POS Receipt / Bill Paper Styles
  receiptContainer: {
    marginVertical: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  sawtoothRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    overflow: 'hidden',
    height: 9,
    backgroundColor: 'transparent',
  },
  sawtoothTeeth: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#FFFFFF',
  },
  sawtoothBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    overflow: 'hidden',
    height: 9,
    backgroundColor: 'transparent',
  },
  sawtoothBottomTeeth: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FFFFFF',
  },
  receiptPaper: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E2E8F0',
  },
  receiptHeader: {
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  receiptStoreLogo: {
    fontSize: 28,
    marginBottom: 2,
  },
  receiptStoreName: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.extraBold,
    color: '#0F172A',
    letterSpacing: 1.5,
  },
  receiptStoreSub: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.semiBold,
    color: '#475569',
    letterSpacing: 0.8,
    marginTop: 2,
  },
  receiptMetaText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 3,
    textAlign: 'center',
  },
  receiptBadge: {
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#0F172A',
    borderStyle: 'dashed',
    borderRadius: 4,
  },
  receiptBadgeText: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: '#0F172A',
    letterSpacing: 1.2,
  },
  receiptInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 10,
    paddingTop: 6,
  },
  receiptInfoText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: fonts.weight.medium,
  },
  receiptCustomerRow: {
    width: '100%',
    marginTop: 4,
  },
  receiptCustomerText: {
    fontSize: 11,
    fontWeight: fonts.weight.semiBold,
    color: '#1E293B',
  },
  dashedDivider: {
    borderBottomWidth: 1,
    borderColor: '#94A3B8',
    borderStyle: 'dashed',
    marginVertical: 10,
  },
  doubleDivider: {
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#0F172A',
    height: 5,
    marginVertical: 8,
  },
  receiptTableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  receiptTableCol: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: '#334155',
    letterSpacing: 0.5,
  },
  receiptItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: '#F1F5F9',
  },
  receiptItemName: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: '#0F172A',
  },
  receiptItemWeight: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  receiptQtyContainer: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  receiptQtyBtn: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptQtyText: {
    fontSize: 12,
    fontWeight: fonts.weight.bold,
    color: '#0F172A',
    marginHorizontal: 6,
    minWidth: 14,
    textAlign: 'center',
  },
  receiptPriceCol: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  receiptItemTotal: {
    fontSize: 12,
    fontWeight: fonts.weight.bold,
    color: '#0F172A',
    textAlign: 'right',
    marginRight: 6,
  },
  receiptDeleteBtn: {
    padding: 3,
  },
  receiptSummarySection: {
    marginVertical: 4,
  },
  receiptSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  receiptSummaryLabel: {
    fontSize: 11,
    color: '#475569',
  },
  receiptSummaryVal: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: '#0F172A',
  },
  receiptGrandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  receiptGrandTotalLabel: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.extraBold,
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  receiptGrandTotalSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  receiptGrandTotalAmount: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.extraBold,
    color: '#15803D',
  },
  receiptBarcodeWrapper: {
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 8,
  },
  barcodeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    marginVertical: 4,
  },
  barcodeBar: {
    height: '100%',
    backgroundColor: '#1E293B',
    borderRadius: 0.5,
  },
  barcodeSerial: {
    fontSize: 10,
    letterSpacing: 2,
    color: '#475569',
    fontWeight: fonts.weight.semiBold,
    marginTop: 2,
  },
  receiptFooterThanks: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: '#0F172A',
    letterSpacing: 1,
    marginTop: 8,
  },
  receiptFooterGuarantee: {
    fontSize: 9,
    color: '#16A34A',
    fontWeight: fonts.weight.medium,
    marginTop: 3,
  },
  cartItem: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary,
  },
  itemWeight: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLightest,
    borderRadius: 8,
    padding: 2,
    marginRight: spacing.md,
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyNum: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    marginHorizontal: 10,
    color: colors.textPrimary,
  },
  itemPrice: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
    marginRight: spacing.md,
    minWidth: 80,
    textAlign: 'right',
  },
  removeBtn: {
    padding: 4,
  },
  searchResults: {
    backgroundColor: colors.surfaceLight,
    borderRadius: spacing.radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.primaryLighter,
  },
  searchTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  searchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  searchItemInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  searchItemName: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.medium,
    color: colors.textPrimary,
  },
  searchItemPhone: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
  },
  selectedCustomerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successLight,
    padding: spacing.md,
    borderRadius: spacing.radius.md,
    marginBottom: spacing.md,
  },
  selectedCustomerText: {
    flex: 1,
    marginLeft: 8,
    fontSize: fonts.size.sm,
    color: colors.success,
    fontWeight: fonts.weight.medium,
  },
  dropdownLabel: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.medium,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  dropdown: {
    borderColor: colors.border,
    borderRadius: spacing.radius.md,
    marginBottom: spacing.base,
    minHeight: 48,
  },
  dropdownContainer: {
    borderColor: colors.border,
    borderRadius: spacing.radius.md,
  },
  summaryCard: {
    padding: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  summaryLabel: {
    fontSize: fonts.size.md,
    color: colors.textSecondary,
  },
  summaryValue: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.medium,
    color: colors.textPrimary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 2,
    borderTopColor: colors.primary,
    paddingTop: spacing.md,
    marginTop: spacing.sm,
  },
  totalLabel: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.extraBold,
    color: colors.textPrimary,
  },
  totalValue: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.extraBold,
    color: colors.primary,
  },
  discountTypeToggle: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: spacing.radius.md,
    padding: 3,
    marginBottom: spacing.md,
  },
  discountTypeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: spacing.radius.sm,
  },
  discountTypeBtnActive: {
    backgroundColor: colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  discountTypeBtnText: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
    color: colors.textSecondary,
    marginLeft: 6,
  },
  discountTypeBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: fonts.weight.bold,
  },
  quickPresetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    gap: 6,
  },
  quickPresetBtn: {
    flex: 1,
    paddingVertical: 8,
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPresetBtnActive: {
    backgroundColor: '#DCFCE7',
    borderColor: '#16A34A',
  },
  quickPresetText: {
    fontSize: 12,
    fontWeight: fonts.weight.bold,
    color: colors.textSecondary,
  },
  quickPresetTextActive: {
    color: '#15803D',
  },
  discountPreviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: -4,
    marginBottom: spacing.xs,
  },
  discountPreviewText: {
    fontSize: 12,
    fontWeight: fonts.weight.semiBold,
    color: '#15803D',
    marginLeft: 6,
    flex: 1,
  },
  quickPaidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: 8,
  },
  quickPaidBtn: {
    flex: 1,
    paddingVertical: 9,
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPaidBtnActive: {
    backgroundColor: '#E0F2FE',
    borderColor: '#0284C7',
  },
  quickPaidBtnText: {
    fontSize: 12,
    fontWeight: fonts.weight.semiBold,
    color: '#475569',
  },
  quickPaidBtnTextActive: {
    color: '#0369A1',
    fontWeight: fonts.weight.bold,
  },
  dueAlertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    borderRadius: 8,
    padding: spacing.md,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  dueAlertTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: '#DC2626',
  },
  dueAlertSubtitle: {
    fontSize: 11,
    color: '#991B1B',
    marginTop: 2,
  },
  fullPaidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  fullPaidText: {
    fontSize: 12,
    fontWeight: fonts.weight.semiBold,
    color: '#15803D',
    marginLeft: 6,
  },
  selectorChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  selectorChip: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorChipSelected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#16A34A',
  },
  selectorChipText: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary,
  },
  selectorChipTextSelected: {
    color: '#15803D',
    fontWeight: fonts.weight.bold,
  },
});

export default CartScreen;