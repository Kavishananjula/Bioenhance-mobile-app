// src/screens/payments/ReceiptUploadScreen.js

import React, { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import DropDownPicker from 'react-native-dropdown-picker';
import { receiptDB } from '../../database/receiptDB';
import { scanReceiptImage } from '../../services/receiptOcrService';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomInput from '../../components/common/CustomInput';
import CustomButton from '../../components/common/CustomButton';
import { colors, fonts, spacing } from '../../theme';
import { RECEIPT_PAYMENT_METHODS } from '../../utils/constants';
import { validateReceiptForm } from '../../utils/validators';
import Toast from 'react-native-toast-message';
import moment from 'moment';

const ReceiptUploadScreen = ({ navigation }) => {
  const [receiptImage, setReceiptImage] = useState(null);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash_deposit');
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [bankName, setBankName] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentDate, setPaymentDate] = useState(moment().format('YYYY-MM-DD'));
  const [isScanning, setIsScanning] = useState(false);
  const [ocrStatus, setOcrStatus] = useState(null); // 'scanning' | 'success' | 'partial'
  const [lockedFields, setLockedFields] = useState({
    amount: false,
    bankName: false,
    referenceNumber: false,
    paymentDate: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  /**
   * Process receipt image with AI OCR to automatically extract:
   * 1. Amount
   * 2. Bank Name
   * 3. Reference Number
   * 4. Date
   */
  const processReceiptOcr = async (imageUri) => {
    if (!imageUri) return;
    setIsScanning(true);
    setOcrStatus('scanning');

    Toast.show({
      type: 'info',
      text1: '⚡ AI Scanning CDM Receipt...',
      text2: 'Extracting amount, bank name, reference & date',
      position: 'bottom',
    });

    try {
      const res = await scanReceiptImage(imageUri);
      if (res.success && res.parsed) {
        const { bank_name, amount: scAmount, reference_number, date: scDate } = res.parsed;
        let filledCount = 0;
        const newLocked = { ...lockedFields };

        console.log('[ReceiptUploadScreen] Auto-filling parsed details:', res.parsed);
        if (scAmount) {
          setAmount(String(scAmount));
          newLocked.amount = true;
          filledCount++;
          if (errors.amount) setErrors((prev) => ({ ...prev, amount: null }));
        }
        if (bank_name) {
          setBankName(String(bank_name));
          newLocked.bankName = true;
          filledCount++;
        }
        if (reference_number) {
          setReferenceNumber(String(reference_number));
          newLocked.referenceNumber = true;
          filledCount++;
        }
        if (scDate) {
          setPaymentDate(String(scDate));
          newLocked.paymentDate = true;
          filledCount++;
        }

        setLockedFields(newLocked);
        setPaymentMethod('cash_deposit');

        if (filledCount > 0) {
          setOcrStatus('success');
          Toast.show({
            type: 'success',
            text1: '✅ CDM Receipt Auto-Filled!',
            text2: `${bank_name || 'Bank'} • LKR ${scAmount || ''} • Ref: ${reference_number || 'OK'}`,
            position: 'top',
          });
        } else {
          setOcrStatus('partial');
          Toast.show({
            type: 'info',
            text1: 'Photo Loaded',
            text2: 'Please review and fill any missing details',
            position: 'bottom',
          });
        }
      } else {
        setOcrStatus('partial');
        Toast.show({
          type: 'info',
          text1: 'Image Captured',
          text2: res?.error || 'Could not read text clearly. Please review or enter details.',
          position: 'bottom',
        });
      }
    } catch (e) {
      console.log('OCR process error:', e);
      setOcrStatus('partial');
      Toast.show({
        type: 'error',
        text1: 'Scan Error',
        text2: e.message || 'Could not process receipt image',
        position: 'bottom',
      });
    } finally {
      setIsScanning(false);
    }
  };

  const pickImage = async (type) => {
    const options = {
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.5, // Compressed to <1MB for fast, reliable OCR upload
      maxWidth: 1600,
      maxHeight: 1600,
    };

    try {
      let result = null;

      if (type === 'camera') {
        const { status, canAskAgain } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          if (!canAskAgain) {
            Alert.alert(
              'Camera Access Required (කැමරාවට අවසර අවශ්‍යයි)',
              'CDM රිසිට්පත් ඡායාරූප ගැනීමට කැමරාවට අවසර අවශ්‍යයි. Settings වෙත ගොස් Camera access ලබා දෙන්න.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Open Settings', onPress: () => Linking.openSettings() },
              ]
            );
          } else {
            Toast.show({
              type: 'error',
              text1: 'Permission Required',
              text2: 'Allow camera access to capture receipt images',
            });
          }
          return;
        }
        result = await ImagePicker.launchCameraAsync(options);
      } else {
        // Modern Android Photo Picker does not require media permissions.
        // Directly launch image library, and only request if platform throws an error.
        try {
          result = await ImagePicker.launchImageLibraryAsync(options);
        } catch (libErr) {
          console.log('Direct gallery launch failed, requesting permissions:', libErr);
          const { status, canAskAgain } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== 'granted') {
            if (!canAskAgain) {
              Alert.alert(
                'Photos Access Required (Photos සඳහා අවසර අවශ්‍යයි)',
                'රිසිට්පත් තේරීමට Photo access අවශ්‍යයි. Settings වෙත ගොස් Photos access ලබා දෙන්න.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Open Settings', onPress: () => Linking.openSettings() },
                ]
              );
            } else {
              Toast.show({
                type: 'error',
                text1: 'Permission Required',
                text2: 'Allow photo library access to select receipt images',
              });
            }
            return;
          }
          result = await ImagePicker.launchImageLibraryAsync(options);
        }
      }

      if (!result || result.canceled) return;

      if (result.assets && result.assets[0]) {
        const asset = result.assets[0];
        setReceiptImage({
          uri: asset.uri,
          type: asset.mimeType || 'image/jpeg',
          fileName: asset.fileName || `receipt_${Date.now()}.jpg`,
        });
        if (errors.receipt_image) {
          setErrors((prev) => ({ ...prev, receipt_image: null }));
        }

        // Trigger Auto-OCR for CDM slip immediately
        processReceiptOcr(asset.uri);
      }
    } catch (error) {
      console.log('pickImage error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Could not open image picker',
      });
    }
  };

  const loadDemoReceipt = () => {
    setBankName('Commercial Bank');
    setAmount('36000');
    setReferenceNumber('TXN-8945201');
    setPaymentDate(moment().format('YYYY-MM-DD'));
    setPaymentMethod('cash_deposit');
    setOcrStatus('success');
    setLockedFields({
      amount: true,
      bankName: true,
      referenceNumber: true,
      paymentDate: true,
    });
    setErrors({});
    Toast.show({
      type: 'success',
      text1: '⚡ Demo CDM Slip Loaded & Locked!',
      text2: 'Commercial Bank • LKR 36,000 • Ref: TXN-8945201',
      position: 'top',
    });
  };

  const handleSubmit = async () => {
    const validation = validateReceiptForm({
      amount: parseFloat(amount),
      payment_method: paymentMethod,
      receipt_image: receiptImage,
    });

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    try {
      setIsSubmitting(true);

      await receiptDB.saveReceipt({
        amount: parseFloat(amount),
        payment_method: paymentMethod,
        bank_name: bankName.trim(),
        reference_number: referenceNumber.trim(),
        payment_date: paymentDate || moment().format('YYYY-MM-DD'),
        image_uri: receiptImage ? receiptImage.uri : null,
      });

      Toast.show({
        type: 'success',
        text1: 'Receipt Saved!',
        text2: 'Deposit record saved & reconciled with sales',
      });

      // Reset form
      setReceiptImage(null);
      setAmount('');
      setBankName('');
      setReferenceNumber('');
      setOcrStatus(null);
      setLockedFields({
        amount: false,
        bankName: false,
        referenceNumber: false,
        paymentDate: false,
      });

      navigation.goBack();
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Save Failed',
        text2: error.message || 'Could not save receipt',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Upload CDM Receipt"
        subtitle="Auto-read CDM slips & record bank deposit"
        showBack
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">

        {/* Image Upload Area */}
        <Text style={styles.sectionTitle}>CDM Receipt Photo</Text>
        <CustomCard>
          {receiptImage ? (
            <View style={styles.previewContainer}>
              <View style={styles.imagePreview}>
                <Image
                  source={{ uri: receiptImage.uri }}
                  style={styles.previewImage}
                  resizeMode="cover"
                />
                <TouchableOpacity
                  style={styles.removeImage}
                  onPress={() => {
                    setReceiptImage(null);
                    setOcrStatus(null);
                    setLockedFields({
                      amount: false,
                      bankName: false,
                      referenceNumber: false,
                      paymentDate: false,
                    });
                  }}>
                  <Icon name="x-circle" size={24} color={colors.error} />
                </TouchableOpacity>
              </View>

              {/* Scanning status banner */}
              {isScanning ? (
                <View style={styles.scanningBanner}>
                  <ActivityIndicator size="small" color="#2563EB" />
                  <Text style={styles.scanningBannerText}>
                    ⚡ AI Reading CDM Slip... (ස්වයංක්‍රීයව කියවමින් පවතී)
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.rescanButton}
                  onPress={() => processReceiptOcr(receiptImage.uri)}>
                  <Icon name="refresh-cw" size={13} color={colors.primary} />
                  <Text style={styles.rescanButtonText}>Re-scan Slip (නැවත Scan කරන්න)</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.uploadArea}>
              <View style={styles.uploadIconWrap}>
                <Icon name="camera" size={32} color={colors.primary} />
              </View>
              <Text style={styles.uploadTitle}>Take Photo of CDM Receipt</Text>
              <Text style={styles.uploadSubtitle}>
                Bank Name, Amount, Reference & Date will be auto-filled
              </Text>
              <View style={styles.uploadButtons}>
                <CustomButton
                  title="Take Photo 📸"
                  icon="camera"
                  onPress={() => pickImage('camera')}
                  size="sm"
                  style={{ flex: 1.1, marginRight: 8 }}
                />
                <CustomButton
                  title="Gallery 🖼️"
                  icon="image"
                  onPress={() => pickImage('gallery')}
                  variant="outline"
                  size="sm"
                  style={{ flex: 0.9, marginLeft: 8 }}
                />
              </View>
            </View>
          )}

          {errors.receipt_image && (
            <Text style={styles.errorText}>{errors.receipt_image}</Text>
          )}
        </CustomCard>

        {/* Payment Details Form */}
        <Text style={styles.sectionTitle}>Deposit Details</Text>
        <CustomCard>
          {/* Amount */}
          <CustomInput
            label={lockedFields.amount ? "Deposited Amount (තැන්පත් කළ මුදල LKR) 🔒" : "Deposited Amount (තැන්පත් කළ මුදල LKR)"}
            placeholder="e.g. 36000"
            value={amount}
            onChangeText={(text) => {
              if (lockedFields.amount) return;
              setAmount(text);
              if (errors.amount) setErrors((prev) => ({ ...prev, amount: null }));
            }}
            icon="dollar-sign"
            rightIcon={lockedFields.amount ? "lock" : null}
            editable={!lockedFields.amount}
            keyboardType="numeric"
            error={errors.amount}
            required
          />

          {/* Payment Method Dropdown */}
          <View style={{ zIndex: 1000 }}>
            <Text style={styles.dropdownLabel}>Payment Method</Text>
            <DropDownPicker
              open={paymentOpen}
              value={paymentMethod}
              items={RECEIPT_PAYMENT_METHODS}
              setOpen={setPaymentOpen}
              setValue={setPaymentMethod}
              disabled={lockedFields.amount}
              style={[
                styles.dropdown,
                lockedFields.amount && { opacity: 0.7, backgroundColor: colors.surfaceLight },
              ]}
              dropDownContainerStyle={styles.dropdownContainer}
            />
          </View>

          {/* Bank Name */}
          <CustomInput
            label={lockedFields.bankName ? "Bank Name (බැංකුවේ නම) 🔒" : "Bank Name (බැංකුවේ නම)"}
            placeholder="Commercial Bank, BOC, People's Bank, etc."
            value={bankName}
            onChangeText={(text) => {
              if (lockedFields.bankName) return;
              setBankName(text);
            }}
            icon="home"
            rightIcon={lockedFields.bankName ? "lock" : null}
            editable={!lockedFields.bankName}
          />

          {/* Reference Number */}
          <CustomInput
            label={lockedFields.referenceNumber ? "Reference / Transaction Number (රිසිට් අංකය) 🔒" : "Reference / Transaction Number (රිසිට් අංකය)"}
            placeholder="e.g. TXN-8945201 or SLIP NO"
            value={referenceNumber}
            onChangeText={(text) => {
              if (lockedFields.referenceNumber) return;
              setReferenceNumber(text);
            }}
            icon="hash"
            rightIcon={lockedFields.referenceNumber ? "lock" : null}
            editable={!lockedFields.referenceNumber}
          />

          {/* Deposit Date */}
          <CustomInput
            label={lockedFields.paymentDate ? "Deposit Date (තැන්පත් කළ දිනය) 🔒" : "Deposit Date (තැන්පත් කළ දිනය - YYYY-MM-DD)"}
            placeholder="2026-10-18"
            value={paymentDate}
            onChangeText={(text) => {
              if (lockedFields.paymentDate) return;
              setPaymentDate(text);
            }}
            icon="calendar"
            rightIcon={lockedFields.paymentDate ? "lock" : null}
            editable={!lockedFields.paymentDate}
          />
        </CustomCard>

        {/* Submit */}
        <CustomButton
          title="Save & Reconcile Deposit"
          onPress={handleSubmit}
          icon="check-circle"
          size="lg"
          loading={isSubmitting}
          style={{ marginTop: spacing.lg, marginBottom: spacing.xxxl }}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base },
  sectionTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  previewContainer: {
    borderRadius: spacing.radius.md,
    overflow: 'hidden',
  },
  imagePreview: {
    position: 'relative',
    borderRadius: spacing.radius.md,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 220,
    borderRadius: spacing.radius.md,
  },
  removeImage: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  scanningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  scanningBannerText: {
    fontSize: 12,
    fontWeight: fonts.weight.semiBold,
    color: '#2563EB',
    marginLeft: 8,
  },
  rescanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    marginTop: 6,
  },
  rescanButtonText: {
    fontSize: 11,
    fontWeight: fonts.weight.semiBold,
    color: colors.primary,
    marginLeft: 4,
  },
  uploadArea: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.borderLight,
    borderRadius: spacing.radius.md,
    backgroundColor: '#FAFAFA',
  },
  uploadIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primaryLightest,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  uploadTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  uploadSubtitle: {
    fontSize: 11.5,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 3,
    marginBottom: spacing.md,
  },
  uploadButtons: {
    flexDirection: 'row',
    width: '100%',
  },
  demoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 12,
    width: '100%',
  },
  demoButtonText: {
    fontSize: 12,
    fontWeight: fonts.weight.semibold,
    color: '#92400E',
    marginLeft: 6,
  },
  ocrSuccessBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 8,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  ocrSuccessTitle: {
    fontSize: 12,
    fontWeight: fonts.weight.bold,
    color: '#16A34A',
  },
  ocrSuccessDetails: {
    fontSize: 11,
    color: '#15803D',
    marginTop: 1,
  },
  errorText: {
    color: colors.error,
    fontSize: fonts.size.sm,
    marginTop: 4,
  },
  dropdownLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.medium,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  dropdown: {
    borderColor: colors.border,
    borderRadius: spacing.radius.md,
    marginBottom: spacing.base,
  },
  dropdownContainer: {
    borderColor: colors.border,
    borderRadius: spacing.radius.md,
  },
});

export default ReceiptUploadScreen;
