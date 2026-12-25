// src/components/common/Badge.js

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { fonts } from '../../theme';

const Badge = ({ label, color, backgroundColor, size = 'sm' }) => {
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor,
          paddingVertical: size === 'sm' ? 3 : 5,
          paddingHorizontal: size === 'sm' ? 8 : 12,
        },
      ]}>
      <Text
        style={[
          styles.text,
          {
            color,
            fontSize: size === 'sm' ? fonts.size.xs : fonts.size.sm,
          },
        ]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '600',
  },
});

export default Badge;