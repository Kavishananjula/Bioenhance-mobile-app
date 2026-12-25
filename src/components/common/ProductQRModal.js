import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import QRCodeView from './QRCodeView';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatWeight } from '../../utils/helpers';
import { shareProductQRPdf, shareProductQRText } from '../../services/qrShareService';
import Toast from 'react-native-toast-message';

class ModalErrorBoundary extends React.Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(err) { console.error('ProductQRModal error:', err); }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export default function ProductQRModal({ visible, product, onClose }) {
  const [sharingPdf, setSharingPdf] = useState(false);
  const [sharingText, setSharingText] = useState(false);

  if (!visible || !product) return null;

  const handleSharePdf = async () => {
    try {
      setSharingPdf(true);
      await shareProductQRPdf(product);
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Sharing Failed',
        text2: err.message || 'Could not share PDF',
      });
    } finally {
      setSharingPdf(false);
    }
  };

  const handleShareText = async () => {
    try {
      setSharingText(true);
      await shareProductQRText(product);
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Sharing Failed',
        text2: err.message || 'Could not share text',
      });
    } finally {
      setSharingText(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <ModalErrorBoundary>
        <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.iconCircle}>
                <Icon name="maximize-2" size={16} color="#059669" />
              </View>
              <Text style={styles.headerTitle}>Product QR Code</Text>
            </View>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Icon name="x" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Product Info */}
          <View style={styles.infoContainer}>
            <Text style={styles.productName} numberOfLines={2}>
              {product.name}
            </Text>
            <Text style={styles.productMeta}>
              {formatWeight(product.weight_grams)} • {formatCurrency(product.selling_price)}
            </Text>
          </View>

          {/* QR Code Container */}
          <View style={styles.qrContainer}>
            {product.qr_code ? (
              <QRCodeView value={product.qr_code} size={180} padding={2} />
            ) : (
              <View style={styles.noQrBox}>
                <Icon name="alert-circle" size={40} color={colors.warning} />
                <Text style={styles.noQrText}>No QR Code Assigned</Text>
              </View>
            )}
          </View>

          {/* QR Code Label */}
          {product.qr_code ? (
            <View style={styles.qrBadge}>
              <Icon name="tag" size={13} color="#059669" style={{ marginRight: 6 }} />
              <Text style={styles.qrBadgeText}>{product.qr_code}</Text>
            </View>
          ) : null}

          {/* Action Buttons */}
          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={[styles.btn, styles.whatsappBtn]}
              onPress={handleSharePdf}
              disabled={sharingPdf || !product.qr_code}
              activeOpacity={0.8}>
              {sharingPdf ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Icon name="share-2" size={16} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.whatsappBtnText}>Share QR Sticker (WhatsApp)</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btn, styles.textShareBtn]}
              onPress={handleShareText}
              disabled={sharingText || !product.qr_code}
              activeOpacity={0.8}>
              {sharingText ? (
                <ActivityIndicator size="small" color="#059669" />
              ) : (
                <>
                  <Icon name="message-circle" size={16} color="#059669" style={{ marginRight: 8 }} />
                  <Text style={styles.textShareBtnText}>Share Details & Code (Text)</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ModalErrorBoundary>
  </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: spacing.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  headerTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  infoContainer: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  productName: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.extraBold,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
  },
  productMeta: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
    color: colors.primary,
  },
  qrContainer: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  noQrBox: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noQrText: {
    fontSize: fonts.size.xs,
    color: colors.textLight,
    marginTop: 8,
  },
  qrBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: spacing.lg,
  },
  qrBadgeText: {
    fontSize: fonts.size.xs,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  buttonGroup: {
    width: '100%',
    gap: 8,
  },
  btn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 10,
  },
  whatsappBtn: {
    backgroundColor: '#059669',
  },
  whatsappBtnText: {
    color: '#FFFFFF',
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
  },
  textShareBtn: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  textShareBtnText: {
    color: '#059669',
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.semiBold,
  },
  closeBtn: {
    marginTop: spacing.md,
    paddingVertical: 4,
  },
  closeBtnText: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
});
