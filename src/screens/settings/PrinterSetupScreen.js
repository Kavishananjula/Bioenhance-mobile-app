// src/screens/settings/PrinterSetupScreen.js

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Platform,
  Linking,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomInput from '../../components/common/CustomInput';
import CustomButton from '../../components/common/CustomButton';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { colors, fonts, spacing } from '../../theme';
import { usePrinter } from '../../hooks/usePrinter';
import Toast from 'react-native-toast-message';

const PRESET_NAMES = ['Goojprt MTP-3B', 'MTP-3', 'MTP-3B', 'POS-80', 'InnerPrinter'];

const PrinterSetupScreen = ({ navigation }) => {
  const {
    printerConfig,
    loadingConfig,
    saveConfig,
    printTestReceipt,
    openBluetooth,
    isPrinting,
  } = usePrinter();

  const [connectionType, setConnectionType] = useState('bluetooth');
  const [printerName, setPrinterName] = useState('Goojprt MTP-3B');
  const [paperSize, setPaperSize] = useState('80mm');
  const [printMethod, setPrintMethod] = useState('system');
  const [printerIP, setPrinterIP] = useState('');
  const [printerPort, setPrinterPort] = useState('9100');
  const [autoPrint, setAutoPrint] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (printerConfig) {
      setConnectionType(printerConfig.type || 'bluetooth');
      setPrinterName(printerConfig.name || 'Goojprt MTP-3B');
      setPaperSize(printerConfig.paperSize || '80mm');
      setPrintMethod(printerConfig.method || 'system');
      setPrinterIP(printerConfig.ip || '');
      setPrinterPort(printerConfig.port || '9100');
      setAutoPrint(!!printerConfig.autoPrint);
    }
  }, [printerConfig]);

  const handleOpenBluetooth = async () => {
    try {
      await openBluetooth();
      Toast.show({
        type: 'info',
        text1: 'Bluetooth Settings',
        text2: 'Pair with "MTP-3" or "MTP-3B" (PIN: 0000 or 1234)',
      });
    } catch (_) {
      Toast.show({
        type: 'error',
        text1: 'Bluetooth',
        text2: 'Please open your device Bluetooth settings manually.',
      });
    }
  };

  const handleOpenPlayStoreRawBT = async () => {
    try {
      const marketUrl = 'market://details?id=ru.a402d.rawbtprinter';
      const webUrl = 'https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter';
      const canOpen = await Linking.canOpenURL(marketUrl);
      if (canOpen) {
        await Linking.openURL(marketUrl);
      } else {
        await Linking.openURL(webUrl);
      }
    } catch (_) {
      Linking.openURL('https://play.google.com/store/apps/details?id=ru.a402d.rawbtprinter');
    }
  };

  const handleTestPrint = async () => {
    try {
      // Save current configuration first
      await saveConfig({
        type: connectionType,
        name: printerName,
        paperSize,
        method: printMethod,
        ip: printerIP,
        port: printerPort,
        autoPrint,
      });

      Toast.show({
        type: 'info',
        text1: '🖨️ Sending to Printer...',
        text2: 'Printing 80mm test slip for Goojprt MTP-3B',
      });

      await printTestReceipt();

      Toast.show({
        type: 'success',
        text1: '✅ Test Print Sent!',
        text2: 'Check your Goojprt MTP-3B 80mm printer paper output.',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Print Failed',
        text2: error.message || 'Could not reach printer. Check Bluetooth pairing.',
      });
    }
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      await saveConfig({
        type: connectionType,
        name: printerName,
        paperSize,
        method: printMethod,
        ip: printerIP,
        port: printerPort,
        autoPrint,
      });

      Toast.show({
        type: 'success',
        text1: 'Settings Saved',
        text2: 'Goojprt MTP-3B printer configuration updated!',
      });
      navigation.goBack();
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to save printer settings',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (loadingConfig) {
    return <LoadingSpinner fullScreen message="Loading printer configuration..." />;
  }

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Printer Setup"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Device Banner */}
        <CustomCard style={styles.deviceCard}>
          <View style={styles.deviceHeader}>
            <View style={styles.printerIconWrap}>
              <Icon name="printer" size={28} color={colors.primary} />
            </View>
            <View style={styles.deviceInfo}>
              <View style={styles.deviceBadgeRow}>
                <Text style={styles.deviceTitle}>Goojprt MTP-3B</Text>
                <View style={styles.statusChip}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusText}>80mm (3-Inch)</Text>
                </View>
              </View>
              <Text style={styles.deviceSubtitle}>
                Thermal Wireless Mobile POS Printer
              </Text>
              <Text style={styles.deviceSpec}>
                Bluetooth 4.0/2.0 • Android & Windows • ESC/POS
              </Text>
            </View>
          </View>

          {/* Quick Specs Chips */}
          <View style={styles.specsRow}>
            <View style={styles.specChip}>
              <Icon name="bluetooth" size={13} color="#2563EB" />
              <Text style={styles.specChipText}>Bluetooth Wireless</Text>
            </View>
            <View style={styles.specChip}>
              <Icon name="maximize-2" size={13} color="#059669" />
              <Text style={styles.specChipText}>80mm Roll (72mm Print)</Text>
            </View>
            <View style={styles.specChip}>
              <Icon name="key" size={13} color="#D97706" />
              <Text style={styles.specChipText}>PIN: 0000 / 1234</Text>
            </View>
          </View>

          {/* Bluetooth Action Button */}
          <TouchableOpacity
            style={styles.bluetoothActionBtn}
            onPress={handleOpenBluetooth}
            activeOpacity={0.8}>
            <Icon name="bluetooth" size={18} color={colors.white} />
            <Text style={styles.bluetoothActionBtnText}>
              Open Bluetooth Settings & Pair
            </Text>
          </TouchableOpacity>
        </CustomCard>

        {/* Connection Type Tabs */}
        <Text style={styles.sectionTitle}>Connection Mode</Text>
        <View style={styles.tabsRow}>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              connectionType === 'bluetooth' && styles.tabBtnActive,
            ]}
            onPress={() => setConnectionType('bluetooth')}>
            <Icon
              name="bluetooth"
              size={16}
              color={
                connectionType === 'bluetooth' ? colors.primary : colors.textSecondary
              }
            />
            <Text
              style={[
                styles.tabBtnText,
                connectionType === 'bluetooth' && styles.tabBtnTextActive,
              ]}>
              Bluetooth (MTP-3B)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              connectionType === 'system' && styles.tabBtnActive,
            ]}
            onPress={() => setConnectionType('system')}>
            <Icon
              name="smartphone"
              size={16}
              color={
                connectionType === 'system' ? colors.primary : colors.textSecondary
              }
            />
            <Text
              style={[
                styles.tabBtnText,
                connectionType === 'system' && styles.tabBtnTextActive,
              ]}>
              System Spooler
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              connectionType === 'wifi' && styles.tabBtnActive,
            ]}
            onPress={() => setConnectionType('wifi')}>
            <Icon
              name="wifi"
              size={16}
              color={
                connectionType === 'wifi' ? colors.primary : colors.textSecondary
              }
            />
            <Text
              style={[
                styles.tabBtnText,
                connectionType === 'wifi' && styles.tabBtnTextActive,
              ]}>
              WiFi / LAN
            </Text>
          </TouchableOpacity>
        </View>

        {/* Printer Configuration Form */}
        <Text style={styles.sectionTitle}>Printer Settings</Text>
        <CustomCard>
          <CustomInput
            label="Printer Name / Bluetooth Identifier"
            placeholder="Goojprt MTP-3B"
            value={printerName}
            onChangeText={setPrinterName}
            icon="tag"
          />

          {/* Preset Chips */}
          <Text style={styles.presetLabel}>Quick Select Name:</Text>
          <View style={styles.presetRow}>
            {PRESET_NAMES.map((preset) => (
              <TouchableOpacity
                key={preset}
                style={[
                  styles.presetChip,
                  printerName === preset && styles.presetChipActive,
                ]}
                onPress={() => setPrinterName(preset)}>
                <Text
                  style={[
                    styles.presetChipText,
                    printerName === preset && styles.presetChipTextActive,
                  ]}>
                  {preset}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Paper Size Selector */}
          <Text style={styles.fieldLabel}>Paper Size</Text>
          <View style={styles.radioRow}>
            <TouchableOpacity
              style={[
                styles.radioOption,
                paperSize === '80mm' && styles.radioOptionActive,
              ]}
              onPress={() => setPaperSize('80mm')}>
              <Icon
                name={paperSize === '80mm' ? 'check-circle' : 'circle'}
                size={18}
                color={paperSize === '80mm' ? colors.primary : colors.textSecondary}
              />
              <View style={styles.radioTextWrap}>
                <Text
                  style={[
                    styles.radioTitle,
                    paperSize === '80mm' && styles.radioTitleActive,
                  ]}>
                  80mm (3-Inch) — Goojprt MTP-3B
                </Text>
                <Text style={styles.radioSub}>Standard wide POS receipt (Recommended)</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.radioOption,
                paperSize === '58mm' && styles.radioOptionActive,
              ]}
              onPress={() => setPaperSize('58mm')}>
              <Icon
                name={paperSize === '58mm' ? 'check-circle' : 'circle'}
                size={18}
                color={paperSize === '58mm' ? colors.primary : colors.textSecondary}
              />
              <View style={styles.radioTextWrap}>
                <Text
                  style={[
                    styles.radioTitle,
                    paperSize === '58mm' && styles.radioTitleActive,
                  ]}>
                  58mm (2-Inch)
                </Text>
                <Text style={styles.radioSub}>Narrow portable pocket format</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Print Engine Selector */}
          <Text style={styles.fieldLabel}>Print Driver Engine</Text>
          <View style={styles.radioRow}>
            <TouchableOpacity
              style={[
                styles.radioOption,
                printMethod === 'system' && styles.radioOptionActive,
              ]}
              onPress={() => setPrintMethod('system')}>
              <Icon
                name={printMethod === 'system' ? 'check-circle' : 'circle'}
                size={18}
                color={printMethod === 'system' ? colors.primary : colors.textSecondary}
              />
              <View style={styles.radioTextWrap}>
                <Text
                  style={[
                    styles.radioTitle,
                    printMethod === 'system' && styles.radioTitleActive,
                  ]}>
                  Android / Windows Print Spooler (Default)
                </Text>
                <Text style={styles.radioSub}>
                  Prints via paired Bluetooth device directly from the OS
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.radioOption,
                printMethod === 'rawbt' && styles.radioOptionActive,
              ]}
              onPress={() => setPrintMethod('rawbt')}>
              <Icon
                name={printMethod === 'rawbt' ? 'check-circle' : 'circle'}
                size={18}
                color={printMethod === 'rawbt' ? colors.primary : colors.textSecondary}
              />
              <View style={styles.radioTextWrap}>
                <Text
                  style={[
                    styles.radioTitle,
                    printMethod === 'rawbt' && styles.radioTitleActive,
                  ]}>
                  RawBT ESC/POS Driver (Recommended)
                </Text>
                <Text style={styles.radioSub}>
                  Direct 1-tap Bluetooth background printing for Android
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Quick Play Store Button */}
          {Platform.OS === 'android' && (
            <TouchableOpacity
              style={styles.playStoreBannerBtn}
              onPress={handleOpenPlayStoreRawBT}
              activeOpacity={0.82}>
              <Icon name="download-cloud" size={18} color="#FFFFFF" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.playStoreBannerTitle}>
                  Install RawBT Driver from Google Play Store
                </Text>
                <Text style={styles.playStoreBannerSub}>
                  Goojprt MTP-3B printer එක auto අඳුනාගැනීමට මෙතන ඔබන්න
                </Text>
              </View>
              <Icon name="external-link" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          )}

          {/* WiFi Specific Inputs (If WiFi Mode Selected) */}
          {connectionType === 'wifi' && (
            <View style={styles.wifiInputs}>
              <CustomInput
                label="Printer IP Address"
                placeholder="192.168.1.100"
                value={printerIP}
                onChangeText={setPrinterIP}
                icon="wifi"
                keyboardType="numeric"
              />
              <CustomInput
                label="Port"
                placeholder="9100"
                value={printerPort}
                onChangeText={setPrinterPort}
                icon="hash"
                keyboardType="numeric"
              />
            </View>
          )}

          {/* Auto Print Toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleTextWrap}>
              <Text style={styles.toggleTitle}>Auto-Print Invoices</Text>
              <Text style={styles.toggleSub}>
                Automatically print receipt when order is placed in Cart
              </Text>
            </View>
            <Switch
              value={autoPrint}
              onValueChange={setAutoPrint}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={autoPrint ? colors.primary : '#f4f3f4'}
            />
          </View>
        </CustomCard>

        {/* Test Print Section */}
        <Text style={styles.sectionTitle}>Verification & Testing</Text>
        <CustomCard style={styles.testCard}>
          <Text style={styles.testDesc}>
            Verify your Goojprt MTP-3B printer by printing an 80mm test slip
            with company header, thermal test fonts, and barcode.
          </Text>
          <CustomButton
            title="Print Test Receipt (80mm)"
            onPress={handleTestPrint}
            icon="printer"
            variant="secondary"
            loading={isPrinting}
            style={styles.testButton}
          />
        </CustomCard>

        {/* Goojprt MTP-3B Step-by-Step Guide */}
        <Text style={styles.sectionTitle}>Goojprt MTP-3B Setup Guide (Sinhala & English)</Text>
        <CustomCard>
          <View style={styles.guideItem}>
            <View style={styles.guideStepCircle}>
              <Text style={styles.guideStepNum}>1</Text>
            </View>
            <View style={styles.guideTextWrap}>
              <Text style={styles.guideTitle}>Turn On Printer (Power On)</Text>
              <Text style={styles.guideBody}>
                Hold the Power button on your Goojprt MTP-3B for 3 seconds until the blue POWER indicator lights up.
              </Text>
              <Text style={styles.guideSinhala}>
                ප්‍රින්ටරයේ Power බටනය තත්පර 3ක් ඔබාගෙන සිටින්න (Blue LED ලයිට් එක දැල්වේ).
              </Text>
            </View>
          </View>

          <View style={styles.guideItem}>
            <View style={styles.guideStepCircle}>
              <Text style={styles.guideStepNum}>2</Text>
            </View>
            <View style={styles.guideTextWrap}>
              <Text style={styles.guideTitle}>Bluetooth Pairing</Text>
              <Text style={styles.guideBody}>
                Open phone Bluetooth, scan for "MTP-3" or "MTP-3B", and enter pairing PIN: 0000 or 1234.
              </Text>
              <Text style={styles.guideSinhala}>
                දුරකථනයේ Bluetooth On කර "MTP-3" තෝරා PIN අංකය 0000 හෝ 1234 ඇතුළත් කරන්න.
              </Text>
            </View>
          </View>

          <View style={styles.guideItem}>
            <View style={styles.guideStepCircle}>
              <Text style={styles.guideStepNum}>3</Text>
            </View>
            <View style={styles.guideTextWrap}>
              <Text style={styles.guideTitle}>Install Play Store Driver (Auto-Detect)</Text>
              <Text style={styles.guideBody}>
                Android OS does not show raw Bluetooth thermal printers by default. Install "RawBT ESC/POS Print Service" from Play Store so your MTP-3B is detected automatically!
              </Text>
              <Text style={styles.guideSinhala}>
                Android පද්ධතියට Bluetooth Thermal Printers auto හඳුනාගැනීමට Play Store වෙතින් "RawBT ESC/POS Print Service" install කර Bluetooth MTP-3 තෝරන්න.
              </Text>
              <TouchableOpacity
                style={styles.guideActionBtn}
                onPress={handleOpenPlayStoreRawBT}
                activeOpacity={0.8}>
                <Icon name="download" size={14} color="#FFFFFF" />
                <Text style={styles.guideActionBtnText}>Download RawBT (Google Play)</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.guideItem}>
            <View style={styles.guideStepCircle}>
              <Text style={styles.guideStepNum}>4</Text>
            </View>
            <View style={styles.guideTextWrap}>
              <Text style={styles.guideTitle}>Configure RawBT 80mm Width & Centering</Text>
              <Text style={styles.guideBody}>
                Open RawBT app → Settings (⚙️) → Printer → select "Paper width: 80 mm (576 dots)" and "Alignment: Center".
              </Text>
              <Text style={styles.guideSinhala}>
                RawBT Settings (⚙️) වෙත ගොස් Paper width එක 80 mm (576 dots) ලෙසත් Alignment එක Center ලෙසත් තෝරන්න. එවිට රිසිට්පත 80mm කොළය පුරා මැදට (center) වී අලංකාරව print වේ.
              </Text>
            </View>
          </View>

          <View style={styles.guideItem}>
            <View style={styles.guideStepCircle}>
              <Text style={styles.guideStepNum}>5</Text>
            </View>
            <View style={styles.guideTextWrap}>
              <Text style={styles.guideTitle}>Remove "FREE VERSION OF RAWBT" Watermark</Text>
              <Text style={styles.guideBody}>
                RawBT free version automatically prints this top/bottom banner. To remove it permanently, open RawBT app → Menu → buy the low-cost RawBT license from Google Play Store (~LKR 700).
              </Text>
              <Text style={styles.guideSinhala}>
                "FREE VERSION of RAWBT" යන අකුරු නැති කරගැනීමට: RawBT app එක open කර Menu එකෙන් "Buy License" (LKR 700ක් පමණ වන කුඩා ගෙවීම) Play Store හරහා active කරගන්න. එවිට එම watermark එක ස්ථිරවම නැතිවේ.
              </Text>
            </View>
          </View>

          <View style={styles.guideItem}>
            <View style={styles.guideStepCircle}>
              <Text style={styles.guideStepNum}>6</Text>
            </View>
            <View style={styles.guideTextWrap}>
              <Text style={styles.guideTitle}>Admin & Sales Rep Mobile Usage</Text>
              <Text style={styles.guideBody}>
                Both App Users (Sales Reps in Cart/Checkout) and Admins (in Admin Hub & Invoices) can print bills seamlessly.
              </Text>
              <Text style={styles.guideSinhala}>
                Admin සහ Mobile App Reps දෙදෙනාටම බිල්පත් ක්ෂණිකව ප්‍රින්ට් කළ හැක.
              </Text>
            </View>
          </View>
        </CustomCard>

        {/* Save Button */}
        <CustomButton
          title="Save Printer Settings"
          onPress={handleSave}
          icon="save"
          size="lg"
          loading={isSaving}
          style={styles.saveBtn}
        />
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
    paddingBottom: spacing.xxxl * 2,
  },
  deviceCard: {
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 5,
    borderLeftColor: colors.primary,
    marginBottom: spacing.md,
  },
  deviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  printerIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primaryLightest,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  deviceInfo: {
    flex: 1,
  },
  deviceBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  deviceTitle: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DEF7EC',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#059669',
    marginRight: 5,
  },
  statusText: {
    fontSize: fonts.size.xs,
    color: '#059669',
    fontWeight: fonts.weight.bold,
  },
  deviceSubtitle: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  deviceSpec: {
    fontSize: fonts.size.xs,
    color: colors.textLight,
    marginTop: 2,
  },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.md,
  },
  specChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  specChipText: {
    fontSize: fonts.size.xs,
    color: colors.textPrimary,
    fontWeight: fonts.weight.medium,
  },
  bluetoothActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 11,
    borderRadius: 8,
    gap: 8,
  },
  bluetoothActionBtnText: {
    color: colors.white,
    fontWeight: fonts.weight.bold,
    fontSize: fonts.size.sm,
  },
  sectionTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.sm,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 5,
  },
  tabBtnActive: {
    backgroundColor: colors.primaryLightest,
    borderColor: colors.primary,
  },
  tabBtnText: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
  tabBtnTextActive: {
    color: colors.primary,
    fontWeight: fonts.weight.bold,
  },
  presetLabel: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 4,
    marginBottom: 6,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: spacing.md,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  presetChipActive: {
    backgroundColor: colors.primaryLightest,
    borderColor: colors.primary,
  },
  presetChipText: {
    fontSize: fonts.size.xs,
    color: colors.textPrimary,
  },
  presetChipTextActive: {
    color: colors.primary,
    fontWeight: fonts.weight.bold,
  },
  fieldLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  radioRow: {
    gap: 8,
    marginBottom: spacing.md,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  radioOptionActive: {
    backgroundColor: colors.primaryLightest,
    borderColor: colors.primary,
  },
  radioTextWrap: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  radioTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  radioTitleActive: {
    color: colors.primary,
  },
  radioSub: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  wifiInputs: {
    marginTop: spacing.xs,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    marginTop: spacing.xs,
  },
  toggleTextWrap: {
    flex: 1,
    paddingRight: spacing.sm,
  },
  toggleTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  toggleSub: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  testCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
  },
  testDesc: {
    fontSize: fonts.size.sm,
    color: '#92400E',
    lineHeight: 19,
    marginBottom: spacing.sm,
  },
  testButton: {
    marginTop: spacing.xs,
  },
  guideItem: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  guideStepCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    marginTop: 2,
  },
  guideStepNum: {
    color: colors.white,
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
  },
  guideTextWrap: {
    flex: 1,
  },
  guideTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  guideBody: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  guideSinhala: {
    fontSize: fonts.size.xs,
    color: colors.primary,
    marginTop: 2,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  guideActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#059669',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
    gap: 6,
  },
  guideActionBtnText: {
    color: '#FFFFFF',
    fontSize: fonts.size.xs,
    fontWeight: '700',
  },
  playStoreBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F766E',
    padding: 12,
    borderRadius: 12,
    marginTop: 12,
    marginBottom: 6,
  },
  playStoreBannerTitle: {
    color: '#FFFFFF',
    fontSize: fonts.size.xs,
    fontWeight: '700',
  },
  playStoreBannerSub: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11,
    marginTop: 2,
  },
  saveBtn: {
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
});

export default PrinterSetupScreen;
