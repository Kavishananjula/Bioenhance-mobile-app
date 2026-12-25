// src/screens/auth/AdminSetupScreen.js
// Safe initial Admin setup wizard — avoids relying on hardcoded production passwords

import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { authDB } from '../../database/authDB';
import { AuthContext } from '../../context/AuthContext';
import { colors, fonts, spacing } from '../../theme';
import Toast from 'react-native-toast-message';

const AdminSetupScreen = ({ navigation }) => {
  const { login } = useContext(AuthContext);
  const [fullName, setFullName] = useState('Administrator');
  const [employeeId, setEmployeeId] = useState('admin');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [focusedInput, setFocusedInput] = useState(null);

  const validate = () => {
    const errs = {};
    if (!fullName.trim()) errs.fullName = 'Full Name is required';
    if (!employeeId.trim()) errs.employeeId = 'Employee ID is required';
    if (!password || password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }
    if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSetup = async () => {
    if (!validate()) return;

    try {
      setIsSubmitting(true);

      await authDB.setupInitialAdmin({
        full_name: fullName.trim(),
        employee_id: employeeId.trim(),
        password,
      });

      Toast.show({
        type: 'success',
        text1: 'Admin Configured!',
        text2: 'Welcome to BioEnhance Offline Management',
      });

      // Auto login as admin
      await login(employeeId.trim(), password);
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Setup Failed',
        text2: err.message || 'Could not complete setup',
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
        {/* Top Hero Section */}
        <View style={styles.heroSection}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Icon name="arrow-left" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerBrandRow}>
            <View style={styles.logoBadge}>
              <Image
                source={require('../../assets/images/logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <View>
              <Text style={styles.heroTitle}>Admin Setup</Text>
              <Text style={styles.heroSubtitle}>Initialize Master Administrator</Text>
            </View>
          </View>
        </View>

        {/* Bottom Card */}
        <View style={styles.bottomCard}>
          <View style={styles.securityBanner}>
            <Icon name="shield" size={18} color="#1B5E20" />
            <Text style={styles.securityText}>
              Stored locally with salted cryptographic hashing. No default passwords are used.
            </Text>
          </View>

          {/* Full Name Input */}
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Admin Full Name</Text>
            <View
              style={[
                styles.pillInputContainer,
                focusedInput === 'fullName' && styles.pillInputFocused,
                errors.fullName && styles.pillInputError,
              ]}>
              <Icon
                name="user-check"
                size={18}
                color={focusedInput === 'fullName' ? colors.primary : '#9CA3AF'}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.pillTextInput}
                placeholder="e.g. Master Administrator"
                placeholderTextColor="#9CA3AF"
                value={fullName}
                onChangeText={(t) => {
                  setFullName(t);
                  if (errors.fullName) setErrors({ ...errors, fullName: null });
                }}
                onFocus={() => setFocusedInput('fullName')}
                onBlur={() => setFocusedInput(null)}
              />
            </View>
            {errors.fullName && <Text style={styles.fieldErrorText}>{errors.fullName}</Text>}
          </View>

          {/* Employee ID */}
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Admin Employee ID / Username</Text>
            <View
              style={[
                styles.pillInputContainer,
                focusedInput === 'employeeId' && styles.pillInputFocused,
                errors.employeeId && styles.pillInputError,
              ]}>
              <Icon
                name="user"
                size={18}
                color={focusedInput === 'employeeId' ? colors.primary : '#9CA3AF'}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.pillTextInput}
                placeholder="e.g. admin"
                placeholderTextColor="#9CA3AF"
                value={employeeId}
                onChangeText={(t) => {
                  setEmployeeId(t);
                  if (errors.employeeId) setErrors({ ...errors, employeeId: null });
                }}
                autoCapitalize="none"
                onFocus={() => setFocusedInput('employeeId')}
                onBlur={() => setFocusedInput(null)}
              />
            </View>
            {errors.employeeId && <Text style={styles.fieldErrorText}>{errors.employeeId}</Text>}
          </View>

          {/* Master Password */}
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Master Password</Text>
            <View
              style={[
                styles.pillInputContainer,
                focusedInput === 'password' && styles.pillInputFocused,
                errors.password && styles.pillInputError,
              ]}>
              <Icon
                name="lock"
                size={18}
                color={focusedInput === 'password' ? colors.primary : '#9CA3AF'}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.pillTextInput}
                placeholder="Minimum 6 characters"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  if (errors.password) setErrors({ ...errors, password: null });
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                onFocus={() => setFocusedInput('password')}
                onBlur={() => setFocusedInput(null)}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIconButton}>
                <Icon name={showPassword ? 'eye' : 'eye-off'} size={18} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
            {errors.password && <Text style={styles.fieldErrorText}>{errors.password}</Text>}
          </View>

          {/* Confirm Password */}
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Confirm Password</Text>
            <View
              style={[
                styles.pillInputContainer,
                focusedInput === 'confirmPassword' && styles.pillInputFocused,
                errors.confirmPassword && styles.pillInputError,
              ]}>
              <Icon
                name="check-circle"
                size={18}
                color={focusedInput === 'confirmPassword' ? colors.primary : '#9CA3AF'}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.pillTextInput}
                placeholder="Re-enter master password"
                placeholderTextColor="#9CA3AF"
                value={confirmPassword}
                onChangeText={(t) => {
                  setConfirmPassword(t);
                  if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: null });
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                onFocus={() => setFocusedInput('confirmPassword')}
                onBlur={() => setFocusedInput(null)}
              />
            </View>
            {errors.confirmPassword && (
              <Text style={styles.fieldErrorText}>{errors.confirmPassword}</Text>
            )}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.primaryPillButton, isSubmitting && styles.buttonDisabled]}
            disabled={isSubmitting}
            onPress={handleSetup}>
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.buttonContentRow}>
                <Text style={styles.primaryButtonText}>Save & Launch BioEnhance</Text>
                <Icon name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.outlinePillButton}
            onPress={() => navigation.goBack()}>
            <Text style={styles.outlineButtonText}>Return to Login</Text>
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
    paddingBottom: 28,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  headerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#C8E6C9',
    marginTop: 2,
    fontWeight: '500',
  },
  bottomCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 40,
  },
  securityBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    padding: 14,
    borderRadius: 18,
    marginBottom: 20,
    gap: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#2E7D32',
  },
  securityText: {
    flex: 1,
    fontSize: 12,
    color: '#1B5E20',
    lineHeight: 18,
    fontWeight: '500',
  },
  inputWrapper: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
    marginLeft: 4,
  },
  pillInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F5F7',
    borderRadius: 25,
    paddingHorizontal: 16,
    height: 50,
    borderWidth: 1.5,
    borderColor: 'transparent',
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
  pillInputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  inputIcon: {
    marginRight: 10,
  },
  pillTextInput: {
    flex: 1,
    fontSize: 14,
    color: '#1A1A2E',
    paddingVertical: 0,
  },
  eyeIconButton: {
    padding: 6,
  },
  fieldErrorText: {
    fontSize: 12,
    color: '#EF4444',
    marginLeft: 14,
    marginTop: 4,
    fontWeight: '500',
  },
  primaryPillButton: {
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
    marginTop: 8,
    marginBottom: 12,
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
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineButtonText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default AdminSetupScreen;
