// src/components/common/CustomCard.js

import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, spacing } from '../../theme';

const CustomCard = ({
  children,
  onPress,
  style,
  padding = spacing.base,
  marginBottom = spacing.md,
  noBorder = false,
}) => {
  const CardComponent = onPress ? TouchableOpacity : View;

  return (
    <CardComponent
      onPress={onPress}
      activeOpacity={0.7}
      style={[
        styles.card,
        {
          padding,
          marginBottom,
          borderWidth: noBorder ? 0 : 1,
        },
        style,
      ]}>
      {children}
    </CardComponent>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radius.lg,
    borderColor: colors.borderLight,
    ...colors.cardShadow,
  },
});

export default CustomCard;