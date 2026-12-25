// src/components/common/ConfirmModal.js

import React from 'react';
import { View, Text, StyleSheet, Modal } from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { colors, fonts, spacing } from '../../theme';
import CustomButton from './CustomButton';

const ConfirmModal = ({
  visible,
  title = 'Confirm',
  message = 'Are you sure?',
  icon = 'alert-circle',
  iconColor = colors.warning,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant = 'primary',
  onConfirm,
  onCancel,
  loading = false,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.modal}>
          <View style={[styles.iconContainer, { backgroundColor: iconColor + '15' }]}>
            <Icon name={icon} size={32} color={iconColor} />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttons}>
            <CustomButton
              title={cancelText}
              onPress={onCancel}
              variant="outline"
              size="sm"
              style={{ flex: 1, marginRight: 8 }}
              disabled={loading}
            />
            <CustomButton
              title={confirmText}
              onPress={onConfirm}
              variant={confirmVariant}
              size="sm"
              style={{ flex: 1, marginLeft: 8 }}
              loading={loading}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radius.xl,
    padding: spacing.xl,
    width: '100%',
    alignItems: 'center',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.base,
  },
  title: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  message: {
    fontSize: fonts.size.md,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 20,
  },
  buttons: {
    flexDirection: 'row',
    width: '100%',
  },
});

export default ConfirmModal;