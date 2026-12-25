import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import HeaderBar from './HeaderBar';
import CustomCard from './CustomCard';
import { colors, fonts, spacing } from '../../theme';

const PlaceholderScreen = ({ navigation, title, message }) => {
  return (
    <View style={styles.container}>
      <HeaderBar
        title={title}
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={styles.content}>
        <CustomCard style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
        </CustomCard>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    padding: spacing.xl,
  },
  title: {
    fontSize: fonts.size.xxl,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  message: {
    fontSize: fonts.size.md,
    lineHeight: 22,
    color: colors.textSecondary,
  },
});

export default PlaceholderScreen;
