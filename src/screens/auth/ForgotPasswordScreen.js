// src/screens/auth/ForgotPasswordScreen.js

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StatusBar,
  ScrollView,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { colors, fonts, spacing } from '../../theme';
import Toast from 'react-native-toast-message';

const ForgotPasswordScreen = ({ navigation }) => {
  const [employeeId, setEmployeeId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focusedInput, setFocusedInput] = useState(false);

  const handleSubmit = async () => {
    if (!employeeId.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Employee ID Required',
        text2: 'Enter your employee ID or username to continue.',
      });
      return;
    }

    try {
      setIsSubmitting(true);
      Toast.show({
        type: 'info',
        text1: 'Contact System Admin',
        text2: 'Password reset requests are authorized offline by your administrator.',
        visibilityTime: 4000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor="#1B5E20" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        bounces={false}>
        {/* Top Header */}
        <View style={styles.heroSection}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Icon name="arrow-left" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.heroTitle}>Password Reset</Text>
          <Text style={styles.heroSubtitle}>
            BioEnhance Offline Secure Access
          </Text>
        </View>

        {/* Bottom Card */}
        <View style={styles.bottomCard}>
          <View style={styles.iconCircle}>
            <Icon name="lock" size={28} color="#2E7D32" />
          </View>

          <Text style={styles.cardTitle}>Need help signing in?</Text>
          <Text style={styles.cardDescription}>
            Enter your employee ID below. Offline passwords can be safely reset or updated directly by the Administrator.
          </Text>

          {/* Pill Input */}
          <View
            style={[
              styles.pillInputContainer,
              focusedInput && styles.pillInputFocused,
            ]}>
            <Icon
              name="user"
              size={19}
              color={focusedInput ? colors.primary : '#9CA3AF'}
              style={{ marginRight: 12 }}
            />
            <TextInput
              style={styles.pillTextInput}
              placeholder="Enter Employee ID (e.g. kavi or admin)"
              placeholderTextColor="#9CA3AF"
              value={employeeId}
              onChangeText={setEmployeeId}
              autoCapitalize="none"
              autoCorrect={false}
              onFocus={() => setFocusedInput(true)}
              onBlur={() => setFocusedInput(false)}
            />
          </View>

          {/* Submit Pill Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.primaryPillButton, isSubmitting && styles.buttonDisabled]}
            disabled={isSubmitting}
            onPress={handleSubmit}>
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.buttonContentRow}>
                <Text style={styles.primaryButtonText}>Get Reset Instructions</Text>
                <Icon name="help-circle" size={17} color="#FFFFFF" style={{ marginLeft: 8 }} />
              </View>
            )}
          </TouchableOpacity>

          {/* Return to Login */}
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.outlinePillButton}
            onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={16} color="#2E7D32" style={{ marginRight: 6 }} />
            <Text style={styles.outlineButtonText}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E6F34',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#1E6F34',
  },
  heroSection: {
    backgroundColor: '#1E6F34',
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 14,
    color: '#C8E6C9',
    marginTop: 4,
    fontWeight: '500',
  },
  bottomCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 40,
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 8,
    textAlign: 'center',
  },
  cardDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 12,
  },
  pillInputContainer: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F5F7',
    borderRadius: 25,
    paddingHorizontal: 18,
    height: 52,
    borderWidth: 1.5,
    borderColor: 'transparent',
    marginBottom: 20,
  },
  pillInputFocused: {
    borderColor: '#2E7D32',
    backgroundColor: '#FFFFFF',
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  pillTextInput: {
    flex: 1,
    fontSize: 15,
    color: '#1A1A2E',
    paddingVertical: 0,
  },
  primaryPillButton: {
    width: '100%',
    backgroundColor: '#2E7D32',
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 14,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  outlinePillButton: {
    width: '100%',
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineButtonText: {
    color: '#2E7D32',
    fontSize: 15,
    fontWeight: '600',
  },
});

export default ForgotPasswordScreen;
