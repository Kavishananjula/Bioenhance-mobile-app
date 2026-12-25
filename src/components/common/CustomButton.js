// src/components/common/CustomButton.js

import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  View,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { colors, fonts, spacing } from '../../theme';

const CustomButton = ({
  title,
  onPress,
  variant = 'primary', // primary, secondary, outline, danger, ghost
  size = 'md',         // sm, md, lg
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  fullWidth = true,
  style,
  textStyle,
}) => {
  const getVariantStyle = () => {
    switch (variant) {
      case 'primary':
        return {
          bg: colors.primary,
          text: colors.textWhite,
          border: colors.primary,
        };
      case 'secondary':
        return {
          bg: colors.secondary,
          text: colors.textWhite,
          border: colors.secondary,
        };
      case 'outline':
        return {
          bg: 'transparent',
          text: colors.primary,
          border: colors.primary,
        };
      case 'danger':
        return {
          bg: colors.error,
          text: colors.textWhite,
          border: colors.error,
        };
      case 'ghost':
        return {
          bg: 'transparent',
          text: colors.primary,
          border: 'transparent',
        };
      case 'light':
        return {
          bg: colors.primaryLightest,
          text: colors.primary,
          border: colors.primaryLightest,
        };
      default:
        return {
          bg: colors.primary,
          text: colors.textWhite,
          border: colors.primary,
        };
    }
  };

  const getSizeStyle = () => {
    switch (size) {
      case 'sm':
        return { paddingVertical: 8, paddingHorizontal: 16, fontSize: fonts.size.sm };
      case 'lg':
        return { paddingVertical: 16, paddingHorizontal: 28, fontSize: fonts.size.lg };
      default:
        return { paddingVertical: 13, paddingHorizontal: 24, fontSize: fonts.size.base };
    }
  };

  const variantStyle = getVariantStyle();
  const sizeStyle = getSizeStyle();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
      style={[
        styles.button,
        {
          backgroundColor: variantStyle.bg,
          borderColor: variantStyle.border,
          paddingVertical: sizeStyle.paddingVertical,
          paddingHorizontal: sizeStyle.paddingHorizontal,
          opacity: disabled ? 0.5 : 1,
          width: fullWidth ? '100%' : 'auto',
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variantStyle.text} size="small" />
      ) : (
        <View style={styles.content}>
          {icon && iconPosition === 'left' && (
            <Icon
              name={icon}
              size={sizeStyle.fontSize + 2}
              color={variantStyle.text}
              style={styles.iconLeft}
            />
          )}
          <Text
            style={[
              styles.text,
              {
                color: variantStyle.text,
                fontSize: sizeStyle.fontSize,
              },
              textStyle,
            ]}>
            {title}
          </Text>
          {icon && iconPosition === 'right' && (
            <Icon
              name={icon}
              size={sizeStyle.fontSize + 2}
              color={variantStyle.text}
              style={styles.iconRight}
            />
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: spacing.radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: fonts.weight.semiBold,
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  },
});

export default CustomButton;