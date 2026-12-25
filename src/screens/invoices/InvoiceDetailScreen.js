// src/screens/invoices/InvoiceDetailScreen.js

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { invoiceDB } from '../../database/invoiceDB';
import { usePrinter } from '../../hooks/usePrinter';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomButton from '../../components/common/CustomButton';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatDateTime, formatWeight } from '../../utils/helpers';
import { getStatusConfig } from '../../utils/formatters';
import Toast from 'react-native-toast-message';

const InvoiceDetailScreen = ({ route, navigation }) => {
  const { invoiceId } = route.params;
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reprinting, setReprinting] = useState(false);
  const { printInvoice } = usePrinter();

  // Credit / Due payment modal state
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payNoteInput, setPayNoteInput] = useState('Cash');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  useEffect(() => {
    fetchInvoice();
  }, [invoiceId]);

  const fetchInvoice = async () => {
    try {
      const data = await invoiceDB.getInvoiceById(invoiceId);
      if (data) {
        setInvoice(data);
      } else {
        Toast.show({ type: 'error', text1: 'Not Found', text2: 'Invoice not found in local database' });
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Failed to load invoice' });
    } finally {
      setLoading(false);
    }
  };

  const handleRecordPayment = async () => {
    const amt = parseFloat(payAmountInput);
    if (isNaN(amt) || amt <= 0) {
      Toast.show({
        type: 'error',
        text1: 'Invalid Amount',
        text2: 'Please enter a valid payment amount',
      });
      return;
    }

    try {
      setIsSubmittingPayment(true);
      const updated = await invoiceDB.recordDuePayment(invoiceId, amt, payNoteInput);
      setInvoice(updated);
      setShowPayModal(false);
      setPayAmountInput('');

      Toast.show({
        type: 'success',
        text1: 'Payment Recorded! 💰',
        text2: `+${formatCurrency(amt)} received. Remaining due: ${formatCurrency(updated.due_amount)}`,
        visibilityTime: 3000,
      });
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Payment Failed',
        text2: err.message,
      });
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handleReprint = async () => {
    try {
      setReprinting(true);
      await printInvoice(invoice);
      Toast.show({
        type: 'success',
        text1: '🖨️ Sent to Printer!',
        text2: '80mm receipt sent to Goojprt MTP-3B',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Print Error',
        text2: error.message || 'Could not print. Check Bluetooth connection.',
      });
    } finally {
      setReprinting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;
  if (!invoice) return null;

  const finalPaid =
    invoice.paid_amount !== undefined && invoice.paid_amount !== null
      ? invoice.paid_amount
      : invoice.total_amount;
  const finalDue =
    invoice.due_amount !== undefined && invoice.due_amount !== null
      ? invoice.due_amount
      : Math.max(0, invoice.total_amount - finalPaid);
  const statusConfig = getStatusConfig(invoice.payment_status);
  const totalItemsCount =
    invoice.items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;
  const totalNetWeight =
    invoice.items?.reduce(
      (sum, item) => sum + (item.weight_grams || 0) * (item.quantity || 1),
      0
    ) || 0;

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Invoice Details"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Invoice Header */}
        <CustomCard>
          <View style={styles.invoiceHeader}>
            <View style={styles.brandRow}>
              <View style={styles.brandLeft}>
                <Image
                  source={require('../../assets/images/logo.png')}
                  style={styles.brandLogo}
                  resizeMode="contain"
                />
                <Text style={styles.brand}>BioEnhance</Text>
              </View>
              {finalDue <= 0 ? (
                <View style={styles.headerPaidWatermark}>
                  <View style={styles.headerPaidWatermarkInner}>
                    <Text style={styles.headerPaidWatermarkText}>PAID</Text>
                    <Text style={styles.headerPaidWatermarkSub}>සම්පූර්ණයි</Text>
                  </View>
                </View>
              ) : finalPaid > 0 ? (
                <View style={styles.headerPartialWatermark}>
                  <View style={styles.headerPartialWatermarkInner}>
                    <Text style={styles.headerPartialWatermarkText}>PARTIAL</Text>
                    <Text style={styles.headerPartialWatermarkSub}>අර්ධ ගෙවීම්</Text>
                  </View>
                </View>
              ) : (
                <Badge
                  label={statusConfig.label}
                  color={statusConfig.color}
                  backgroundColor={statusConfig.bg}
                  size="md"
                />
              )}
            </View>
            <Text style={styles.invoiceNum}>{invoice.invoice_number}</Text>
            <Text style={styles.invoiceDate}>{formatDateTime(invoice.sale_date)}</Text>
          </View>

          {/* 2-Column: Customer Details (Left) & Payment / Debt Details (Right) */}
          <View style={styles.customerSectionTwoCol}>
            {/* Left Column: Customer Details */}
            <View style={styles.customerColLeft}>
              <Text style={styles.sectionLabel}>Customer (පාරිභෝගිකයා)</Text>
              <View style={styles.infoRow}>
                <Icon name="user" size={14} color={colors.primary} />
                <Text style={styles.customerNameBold}>{invoice.customer_name || 'Walk-in'}</Text>
              </View>
              {invoice.customer_phone ? (
                <View style={styles.customerPhoneLocationRow}>
                  <View style={styles.infoRowInline}>
                    <Icon name="phone" size={13} color={colors.textSecondary} />
                    <Text style={styles.infoTextSmall}>{invoice.customer_phone}</Text>
                  </View>
                  {invoice.customer_address ? (
                    <View style={styles.shopLocationBadge}>
                      <Icon name="map-pin" size={11} color={colors.primary} />
                      <Text style={styles.shopLocationText} numberOfLines={1}>
                        {invoice.customer_address}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : invoice.customer_address ? (
                <View style={styles.infoRow}>
                  <Icon name="map-pin" size={13} color={colors.primary} />
                  <Text style={styles.infoTextSmall}>{invoice.customer_address}</Text>
                </View>
              ) : null}
              {invoice.customer_nic ? (
                <View style={styles.infoRow}>
                  <Icon name="credit-card" size={13} color={colors.textSecondary} />
                  <Text style={styles.infoTextSmall}>{invoice.customer_nic}</Text>
                </View>
              ) : null}
            </View>

            {/* Vertical Divider */}
            <View style={styles.colDivider} />

            {/* Right Column: Payment & Debt (ණය) Info */}
            <View style={styles.customerColRight}>
              <Text style={styles.sectionLabel}>Payment & Debt (ණය)</Text>

              <View style={styles.miniPaymentRow}>
                <Text style={styles.miniLabel}>Total Bill:</Text>
                <Text style={styles.miniValBold}>{formatCurrency(invoice.total_amount)}</Text>
              </View>

              <View style={styles.miniPaymentRow}>
                <Text style={[styles.miniLabel, { color: '#16A34A' }]}>Paid (ලැබුණු):</Text>
                <Text style={[styles.miniValBold, { color: '#16A34A' }]}>
                  {formatCurrency(finalPaid)}
                </Text>
              </View>

              {finalDue > 0 ? (
                <View style={styles.debtCardMini}>
                  <View style={styles.debtCardHeader}>
                    <Icon name="alert-triangle" size={12} color="#DC2626" />
                    <Text style={styles.debtCardLabel}>ණය මුදල (Due):</Text>
                  </View>
                  <Text style={styles.debtCardAmount}>{formatCurrency(finalDue)}</Text>
                  <Text style={styles.debtCardTag}>⚠️ පාරිභෝගික ණය</Text>

                  {/* Collect / Edit Payment Button */}
                  <TouchableOpacity
                    style={styles.settleDebtBtn}
                    onPress={() => {
                      setPayAmountInput(String(finalDue));
                      setShowPayModal(true);
                    }}>
                    <Icon name="edit-3" size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.settleDebtBtnText}>ගෙවීමක් එකතු කරන්න</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.paidCardMini}>
                  <Icon name="check-circle" size={13} color="#16A34A" />
                  <Text style={styles.paidCardText}>සම්පූර්ණ ගෙවා ඇත</Text>
                </View>
              )}
            </View>
          </View>
        </CustomCard>

        {/* Realistic POS Thermal Cash Receipt */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>🧾 Bill Slip (මුද්‍රිත බිල්පත)</Text>
          <Text style={styles.sectionSubtitle}>{invoice.invoice_number}</Text>
        </View>

        <View style={styles.receiptContainer}>
          {/* Sawtooth Top Edge */}
          <View style={styles.sawtoothRow}>
            {Array.from({ length: 28 }).map((_, i) => (
              <View key={`top-${i}`} style={styles.sawtoothTeeth} />
            ))}
          </View>

          <View style={styles.receiptPaper}>
            {/* Red Rubber Stamp Watermark for PAID (English only) */}
            {finalDue <= 0 && (
              <View style={styles.receiptWatermarkStamp} pointerEvents="none">
                <View style={styles.receiptWatermarkBorder}>
                  <Text style={styles.receiptWatermarkTitle}>PAID</Text>
                </View>
              </View>
            )}

            {/* Blue Rubber Stamp Watermark for PARTIAL payment */}
            {finalPaid > 0 && finalDue > 0 && (
              <View style={styles.receiptWatermarkStamp} pointerEvents="none">
                <View style={styles.receiptPartialWatermarkBorder}>
                  <Text style={styles.receiptPartialWatermarkTitle}>PARTIAL</Text>
                </View>
              </View>
            )}

            {/* Receipt Header */}
            <View style={styles.receiptHeader}>
              <Text style={styles.receiptStoreLogo}>🌿</Text>
              <Text style={styles.receiptStoreName}>BIOENHANCE SPICES</Text>
              <Text style={styles.receiptStoreSub}>NATURAL & ORGANIC SPICES (PVT) LTD</Text>
              <Text style={styles.receiptMetaText}>No. 45, Temple Road, Kandy • Tel: 077 123 4567</Text>
              <View style={styles.receiptBadge}>
                <Text style={styles.receiptBadgeText}>OFFICIAL CASH RECEIPT / BILL SLIP</Text>
              </View>
              <View style={styles.receiptInfoRow}>
                <Text style={styles.receiptInfoText}>Date: {formatDateTime(invoice.sale_date)}</Text>
                <Text style={styles.receiptInfoText}>Inv: {invoice.invoice_number}</Text>
              </View>
              {invoice.customer_name ? (
                <View style={styles.receiptCustomerRow}>
                  <Text style={styles.receiptCustomerText}>
                    Customer: {invoice.customer_name} {invoice.customer_phone ? `(${invoice.customer_phone})` : ''}
                    {invoice.customer_address ? ` • 📍 ${invoice.customer_address}` : ''}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Dashed Separator */}
            <View style={styles.dashedDivider} />

            {/* Table Header */}
            <View style={styles.receiptTableHeader}>
              <Text style={[styles.receiptTableCol, { flex: 2.3 }]}>ITEM & GRAMS</Text>
              <Text style={[styles.receiptTableCol, { flex: 1.0, textAlign: 'center' }]}>QTY</Text>
              <Text style={[styles.receiptTableCol, { flex: 1.7, textAlign: 'right' }]}>AMOUNT (LKR)</Text>
            </View>

            <View style={styles.dashedDivider} />

            {/* Receipt Items List (Read-Only) */}
            {invoice.items?.map((item, index) => (
              <View key={item.id || index} style={styles.receiptItemRow}>
                <View style={{ flex: 2.3 }}>
                  <Text style={styles.receiptItemName}>{item.product_name}</Text>
                  <Text style={styles.receiptItemWeight}>
                    {formatWeight(item.weight_grams)} • @{formatCurrency(item.unit_price || item.total_price / (item.quantity || 1))}
                  </Text>
                </View>

                {/* Read-Only Quantity Display */}
                <View style={styles.receiptQtyContainer}>
                  <Text style={styles.receiptQtyText}>x{item.quantity}</Text>
                </View>

                {/* Line Total */}
                <View style={[styles.receiptPriceCol, { flex: 1.7 }]}>
                  <Text style={styles.receiptItemTotal}>
                    {formatCurrency(item.total_price)}
                  </Text>
                </View>
              </View>
            ))}

            {/* Dashed Separator */}
            <View style={styles.dashedDivider} />

            {/* Calculations & Totals */}
            <View style={styles.receiptSummarySection}>
              <View style={styles.receiptSummaryRow}>
                <Text style={styles.receiptSummaryLabel}>Total Packages:</Text>
                <Text style={styles.receiptSummaryVal}>{totalItemsCount} pkts</Text>
              </View>
              <View style={styles.receiptSummaryRow}>
                <Text style={styles.receiptSummaryLabel}>Total Net Weight:</Text>
                <Text style={styles.receiptSummaryVal}>{formatWeight(totalNetWeight)}</Text>
              </View>
              <View style={styles.receiptSummaryRow}>
                <Text style={styles.receiptSummaryLabel}>Subtotal:</Text>
                <Text style={styles.receiptSummaryVal}>{formatCurrency(invoice.subtotal)}</Text>
              </View>

              {invoice.discount_amount > 0 && (
                <View style={styles.receiptSummaryRow}>
                  <Text style={[styles.receiptSummaryLabel, { color: '#DC2626', fontWeight: fonts.weight.bold }]}>
                    Discount {invoice.notes && invoice.notes.includes('%') ? `(${invoice.notes.replace('Discount: ', '')})` : ''}:
                  </Text>
                  <Text style={[styles.receiptSummaryVal, { color: '#DC2626' }]}>
                    -{formatCurrency(invoice.discount_amount)}
                  </Text>
                </View>
              )}

              <View style={styles.receiptSummaryRow}>
                <Text style={styles.receiptSummaryLabel}>Payment Method:</Text>
                <Text style={[styles.receiptSummaryVal, { textTransform: 'capitalize' }]}>
                  {invoice.payment_method || 'Cash'}
                </Text>
              </View>
            </View>

            {/* Double Border Line for Grand Total */}
            <View style={styles.doubleDivider} />

            {/* Grand Total Row */}
            <View style={styles.receiptGrandTotalRow}>
              <View>
                <Text style={styles.receiptGrandTotalLabel}>TOTAL BILL</Text>
                <Text style={styles.receiptGrandTotalSub}>මුළු බිල්පත (LKR)</Text>
              </View>
              <Text style={styles.receiptGrandTotalAmount}>
                {formatCurrency(invoice.total_amount)}
              </Text>
            </View>

            {/* Payment & Due breakdown on thermal slip */}
            <View style={styles.receiptPaymentBreakdown}>
              <View style={styles.receiptSummaryRow}>
                <Text style={styles.receiptSummaryLabel}>Amount Paid (ලැබුණු මුදල):</Text>
                <Text style={[styles.receiptSummaryVal, { color: '#16A34A', fontWeight: fonts.weight.bold }]}>
                  {formatCurrency(finalPaid)}
                </Text>
              </View>
              {finalDue > 0 ? (
                <View style={styles.receiptSummaryRow}>
                  <Text style={[styles.receiptSummaryLabel, { color: '#DC2626', fontWeight: fonts.weight.bold }]}>
                    Balance Due (ණය මුදල):
                  </Text>
                  <Text style={[styles.receiptSummaryVal, { color: '#DC2626', fontWeight: fonts.weight.extraBold }]}>
                    {formatCurrency(finalDue)}
                  </Text>
                </View>
              ) : (
                <View style={styles.receiptSummaryRow}>
                  <Text style={styles.receiptSummaryLabel}>Status:</Text>
                  <Text style={[styles.receiptSummaryVal, { color: '#DC2626', fontWeight: fonts.weight.extraBold }]}>
                    PAID
                  </Text>
                </View>
              )}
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
              <Text style={styles.barcodeSerial}>* {invoice.invoice_number} *</Text>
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

        {/* Reprint Button */}
        <CustomButton
          title="Reprint Invoice 🖨️"
          onPress={handleReprint}
          icon="printer"
          variant="outline"
          loading={reprinting}
          style={{ marginTop: spacing.lg, marginBottom: spacing.xxxl }}
        />
      </ScrollView>

      {/* Settle Due / Record Payment Modal */}
      <Modal
        visible={showPayModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPayModal(false)}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.modalScrollCenter}
            keyboardShouldPersistTaps="handled"
            bounces={false}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderIcon}>
                  <Icon name="dollar-sign" size={20} color="#16A34A" />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.modalTitle}>ණය මුදල පියවීම (Record Payment)</Text>
                  <Text style={styles.modalSubtitle}>
                    Current Due: {formatCurrency(finalDue)}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setShowPayModal(false)}>
                  <Icon name="x" size={20} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalBody}>
                <Text style={styles.inputLabel}>
                  දැන් ලැබුණු මුදල (Amount Paid Now - LKR):
                </Text>
                <TextInput
                  style={styles.modalInput}
                  keyboardType="numeric"
                  placeholder={`උදා: ${finalDue}`}
                  value={payAmountInput}
                  onChangeText={(t) => setPayAmountInput(t.replace(/[^0-9.]/g, ''))}
                />

                {/* Quick Presets */}
                <View style={styles.presetButtonsRow}>
                  <TouchableOpacity
                    style={styles.presetBtn}
                    onPress={() => setPayAmountInput(String(finalDue))}>
                    <Text style={styles.presetBtnText}>
                      සම්පූර්ණ මුදල ({formatCurrency(finalDue)})
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Real-time remaining balance preview */}
                {payAmountInput !== '' && parseFloat(payAmountInput) > 0 && (
                  <View style={styles.previewBox}>
                    <Text style={styles.previewText}>
                      ඉතිරි ණය මුදල (New Due):{' '}
                      <Text style={{ fontWeight: 'bold', color: '#DC2626' }}>
                        {formatCurrency(Math.max(0, finalDue - (parseFloat(payAmountInput) || 0)))}
                      </Text>
                    </Text>
                  </View>
                )}

                <Text style={[styles.inputLabel, { marginTop: 12 }]}>
                  ගෙවීම් ක්‍රමය / සටහන (Payment Method / Note):
                </Text>
                <TextInput
                  style={styles.modalInputSmall}
                  placeholder="උදා: Cash, Bank Transfer"
                  value={payNoteInput}
                  onChangeText={setPayNoteInput}
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setShowPayModal(false)}>
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalConfirmBtn}
                  onPress={handleRecordPayment}
                  disabled={isSubmittingPayment}>
                  {isSubmittingPayment ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalConfirmText}>Save Payment (තහවුරු කරන්න)</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base },
  invoiceHeader: { marginBottom: spacing.md },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandLogo: {
    width: 28,
    height: 28,
    marginRight: 8,
  },
  brand: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  invoiceNum: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary,
  },
  invoiceDate: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  customerSection: {
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  customerSectionTwoCol: {
    flexDirection: 'row',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  customerColLeft: {
    flex: 1.1,
    paddingRight: spacing.sm,
  },
  customerColRight: {
    flex: 1.1,
    paddingLeft: spacing.sm,
  },
  colDivider: {
    width: 1,
    backgroundColor: colors.borderLight,
    marginHorizontal: 4,
  },
  customerNameBold: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginLeft: 6,
    flexShrink: 1,
  },
  infoTextSmall: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginLeft: 6,
    flexShrink: 1,
  },
  customerPhoneLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  infoRowInline: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shopLocationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLightest,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    marginLeft: 6,
  },
  shopLocationText: {
    fontSize: 10,
    fontWeight: fonts.weight.semiBold,
    color: colors.primary,
    marginLeft: 3,
  },
  miniPaymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  miniLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
  miniValBold: {
    fontSize: 11,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  debtCardMini: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 6,
    padding: 6,
    marginTop: 4,
  },
  debtCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  debtCardLabel: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
    color: '#DC2626',
    marginLeft: 4,
  },
  debtCardAmount: {
    fontSize: 13,
    fontWeight: fonts.weight.extraBold,
    color: '#DC2626',
    marginTop: 1,
  },
  debtCardTag: {
    fontSize: 9.5,
    color: '#991B1B',
    marginTop: 1,
    fontWeight: fonts.weight.medium,
  },
  headerPaidWatermark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPaidWatermarkInner: {
    borderWidth: 2,
    borderColor: '#DC2626',
    borderStyle: 'dashed',
    backgroundColor: '#FEF2F2',
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  headerPaidWatermarkText: {
    fontSize: 13,
    fontWeight: fonts.weight.extraBold,
    color: '#DC2626',
    letterSpacing: 2,
  },
  headerPaidWatermarkSub: {
    fontSize: 9,
    fontWeight: fonts.weight.bold,
    color: '#DC2626',
    letterSpacing: 0.5,
    marginTop: -1,
  },
  headerPartialWatermark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPartialWatermarkInner: {
    borderWidth: 2,
    borderColor: '#2563EB',
    borderStyle: 'dashed',
    backgroundColor: '#EFF6FF',
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  headerPartialWatermarkText: {
    fontSize: 12.5,
    fontWeight: fonts.weight.extraBold,
    color: '#2563EB',
    letterSpacing: 1.5,
  },
  headerPartialWatermarkSub: {
    fontSize: 9,
    fontWeight: fonts.weight.bold,
    color: '#1D4ED8',
    letterSpacing: 0.5,
    marginTop: -1,
  },
  paidCardMini: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderRadius: 6,
    paddingVertical: 5,
    paddingHorizontal: 6,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  paidCardText: {
    fontSize: 10,
    fontWeight: fonts.weight.semiBold,
    color: '#16A34A',
    marginLeft: 4,
  },
  sectionLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  infoText: {
    fontSize: fonts.size.md,
    color: colors.textPrimary,
    marginLeft: 8,
  },
  sectionTitle: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  itemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  itemInfo: { flex: 1 },
  itemName: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.medium,
    color: colors.textPrimary,
  },
  itemDetail: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  summarySection: {
    borderTopWidth: 2,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
    marginTop: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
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
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    fontSize: fonts.size.sm,
    color: colors.primary,
    fontWeight: fonts.weight.semiBold,
  },
  // POS Receipt / Bill Paper Styles
  receiptContainer: {
    marginVertical: spacing.sm,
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
    position: 'relative',
    overflow: 'hidden',
  },
  receiptWatermarkStamp: {
    position: 'absolute',
    top: '36%',
    alignSelf: 'center',
    zIndex: 10,
    transform: [{ rotate: '-16deg' }],
    opacity: 0.28,
  },
  receiptWatermarkBorder: {
    borderWidth: 3.5,
    borderColor: '#DC2626',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(254, 226, 226, 0.25)',
  },
  receiptWatermarkTitle: {
    fontSize: 36,
    fontWeight: fonts.weight.extraBold,
    color: '#DC2626',
    letterSpacing: 6,
  },
  receiptPartialWatermarkBorder: {
    borderWidth: 3.5,
    borderColor: '#2563EB',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 246, 255, 0.3)',
  },
  receiptPartialWatermarkTitle: {
    fontSize: 32,
    fontWeight: fonts.weight.extraBold,
    color: '#2563EB',
    letterSpacing: 5,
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
    paddingVertical: 7,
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
    flex: 1.0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  receiptQtyText: {
    fontSize: 12,
    fontWeight: fonts.weight.bold,
    color: '#0F172A',
  },
  receiptPriceCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  receiptItemTotal: {
    fontSize: 12,
    fontWeight: fonts.weight.bold,
    color: '#0F172A',
    textAlign: 'right',
  },
  receiptSummarySection: {
    marginVertical: 4,
  },
  receiptSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2.5,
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
  receiptPaymentBreakdown: {
    marginTop: 4,
    borderTopWidth: 0.5,
    borderTopColor: '#CBD5E1',
    paddingTop: 4,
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
  settleDebtBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 6,
  },
  settleDebtBtnText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: fonts.weight.bold,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  modalScrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
    paddingVertical: 40,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: spacing.lg,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalHeaderIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: fonts.weight.semiBold,
    marginTop: 2,
  },
  modalBody: {
    marginBottom: spacing.md,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  modalInputSmall: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.textPrimary,
  },
  presetButtonsRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  presetBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  presetBtnText: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: fonts.weight.bold,
  },
  previewBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 6,
    padding: 8,
    marginTop: 8,
  },
  previewText: {
    fontSize: 12,
    color: '#92400E',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: fonts.weight.semiBold,
    color: colors.textSecondary,
  },
  modalConfirmBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    backgroundColor: '#16A34A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 13,
    fontWeight: fonts.weight.bold,
    color: '#FFFFFF',
  },
});

export default InvoiceDetailScreen;