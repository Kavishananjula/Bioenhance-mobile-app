// src/components/common/EmptyState.js

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { colors, fonts, spacing } from '../../theme';
import CustomButton from './CustomButton';

const EmptyState = ({
  icon = 'inbox',
  title = 'No Data',
  message = 'Nothing to show here',
  actionTitle,
  onAction,
}) => {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Icon name={icon} size={48} color={colors.textLight} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionTitle && onAction && (
        <CustomButton
          title={actionTitle}
          onPress={onAction}
          variant="outline"
          size="sm"
          fullWidth={false}
          style={{ marginTop: spacing.base }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.base,
  },
  title: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.semiBold,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  message: {
    fontSize: fonts.size.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default EmptyState;