// src/screens/auth/LoginScreen.js

import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Pressable,
  Linking,
  TextInput,
  ActivityIndicator,
  StatusBar,
  Dimensions,
  Modal,
  Keyboard,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import Toast from 'react-native-toast-message';
import { AuthContext } from '../../context/AuthContext';
import { colors, fonts, spacing } from '../../theme';
import { validateLoginForm } from '../../utils/validators';

const { width } = Dimensions.get('window');
const REMEMBER_KEY = '@bioenhance_remembered_employee_id';
const MASTER_SETUP_PASSWORD = 'Charith2001@#$C';

class LoginScreenErrorBoundary extends React.Component {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(err, info) {
    console.error('LoginScreen Error:', err, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Text style={{ fontSize: 40, marginBottom: 12 }}>⚠️</Text>
          <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#DC2626', marginBottom: 8 }}>Login Screen Notice</Text>
          <Text style={{ color: '#4B5563', textAlign: 'center', marginBottom: 16 }}>
            {this.state.error?.message || String(this.state.error)}
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: '#2E7D32', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 }}
            onPress={() => this.setState({ hasError: false, error: null })}>
            <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Reload Form</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const LoginScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { login, isLoading } = useContext(AuthContext);
  const [roleTab, setRoleTab] = useState('user'); // 'user' | 'admin'
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [focusedInput, setFocusedInput] = useState(null);
  const [errors, setErrors] = useState({});

  // Security gate for Initial Admin Setup wizard
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [securityKeyInput, setSecurityKeyInput] = useState('');
  const [showSecurityKeyText, setShowSecurityKeyText] = useState(false);
  const [securityError, setSecurityError] = useState('');
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  // Monitor keyboard visibility so screen stays 100% fixed without touch scrolling
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setIsKeyboardVisible(true)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setIsKeyboardVisible(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Restore remembered employee ID on launch
  useEffect(() => {
    const loadRememberedUser = async () => {
      try {
        const savedId = await AsyncStorage.getItem(REMEMBER_KEY);
        if (savedId) {
          setEmployeeId(savedId);
          setRememberMe(true);
        }
      } catch (e) {
        console.log('Failed to load remembered ID', e);
      }
    };
    loadRememberedUser();
  }, []);

  const handleLogin = async () => {
    const validation = validateLoginForm(employeeId, password);

    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    const result = await login(employeeId.trim(), password);

    if (result.success) {
      if (rememberMe) {
        await AsyncStorage.setItem(REMEMBER_KEY, employeeId.trim());
      } else {
        await AsyncStorage.removeItem(REMEMBER_KEY);
      }
    } else {
      setErrors({ general: result.message });
    }
  };

  const handleRoleTabChange = (role) => {
    setRoleTab(role);
    setErrors({});
    if (role === 'admin' && !employeeId) {
      setEmployeeId('admin');
    } else if (role === 'user' && employeeId === 'admin') {
      setEmployeeId('');
    }
  };

  const handleOpenAdminSetup = () => {
    setSecurityKeyInput('');
    setSecurityError('');
    setShowSecurityKeyText(false);
    setShowSecurityModal(true);
  };

  const handleVerifyMasterKey = () => {
    if (securityKeyInput === MASTER_SETUP_PASSWORD) {
      setShowSecurityModal(false);
      setSecurityKeyInput('');
      setSecurityError('');
      Toast.show({
        type: 'success',
        text1: 'Master Authorization Verified',
        text2: 'Accessing Initial Admin Setup Wizard...',
        position: 'top',
      });
      navigation.navigate('AdminSetup');
    } else {
      setSecurityError('Invalid master authorization key. Access denied.');
      Toast.show({
        type: 'error',
        text1: 'Access Denied',
        text2: 'The master authorization password you entered is incorrect.',
        position: 'top',
      });
    }
  };

  const Container = KeyboardAvoidingView;

  return (
    <LoginScreenErrorBoundary>
      <Container
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" backgroundColor="#0D3F14" translucent={false} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          !isKeyboardVisible && { flex: 1, minHeight: '100%' },
        ]}
        scrollEnabled={true}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled={true}
        bounces={false}
        overScrollMode="never">

        {/* ── TOP HERO SECTION (Full Green Hero Image) ── */}
        <View style={[styles.heroSection, isKeyboardVisible && styles.heroSectionKeyboard]} pointerEvents="none">
          <Image
            source={require('../../assets/images/login_hero.jpg')}
            style={styles.heroBannerImage}
            resizeMode="cover"
          />
        </View>

        {/* ── BOTTOM SHEET / LOGIN FORM CARD ─────────────── */}
        <View style={[styles.bottomCard, { paddingBottom: Math.max(insets.bottom + 8, 16) }]}>
          {/* Role Switcher Tab (Mobile Staff vs Admin) */}
          <View style={styles.roleTabContainer}>
            <TouchableOpacity
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={[
                styles.roleTabButton,
                roleTab === 'user' && styles.roleTabButtonActive,
              ]}
              onPress={() => handleRoleTabChange('user')}>
              <Icon
                name="users"
                size={16}
                color={roleTab === 'user' ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.roleTabText,
                  roleTab === 'user' && styles.roleTabTextActive,
                ]}>
                Mobile User
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={[
                styles.roleTabButton,
                roleTab === 'admin' && styles.roleTabButtonActive,
              ]}
              onPress={() => handleRoleTabChange('admin')}>
              <Icon
                name="shield"
                size={16}
                color={roleTab === 'admin' ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.roleTabText,
                  roleTab === 'admin' && styles.roleTabTextActive,
                ]}>
                Admin Portal
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form Header */}
          <View style={styles.formHeader}>
            <Text style={styles.loginTitle}>
              {roleTab === 'admin' ? 'Admin Login' : 'Login'}
            </Text>
            <View style={styles.signupPromptRow}>
              <Text style={styles.promptRegularText}>Don't Have An Account? </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={() => {
                  if (roleTab === 'admin') {
                    handleOpenAdminSetup();
                  } else {
                    navigation.navigate('ForgotPassword');
                  }
                }}>
                <Text style={styles.promptActionText}>
                  {roleTab === 'admin' ? 'Setup Admin' : 'Contact Admin'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* General Error Banner */}
          {errors.general && (
            <View style={styles.errorBanner}>
              <Icon name="alert-circle" size={18} color={colors.error} />
              <Text style={styles.errorBannerText}>{errors.general}</Text>
            </View>
          )}

          {/* Input 1: Username / Employee ID */}
          <View style={styles.inputWrapper}>
            <View
              style={[
                styles.pillInputContainer,
                focusedInput === 'employeeId' && styles.pillInputFocused,
                errors.employeeId && styles.pillInputError,
              ]}>
              <Icon
                name="user"
                size={19}
                color={focusedInput === 'employeeId' ? colors.primary : '#9CA3AF'}
                style={styles.pillInputIcon}
              />
              <TextInput
                style={styles.pillTextInput}
                placeholder={
                  roleTab === 'admin'
                    ? 'Enter admin username (e.g. admin)'
                    : 'Enter employee ID / username (e.g. kavi)'
                }
                placeholderTextColor="#9CA3AF"
                value={employeeId}
                onChangeText={(text) => {
                  setEmployeeId(text);
                  if (errors.employeeId) setErrors((prev) => ({ ...prev, employeeId: null }));
                }}
                autoCapitalize="none"
                autoCorrect={false}
                onFocus={() => setFocusedInput('employeeId')}
                onBlur={() => setFocusedInput(null)}
              />
            </View>
            {errors.employeeId && (
              <Text style={styles.fieldErrorText}>{errors.employeeId}</Text>
            )}
          </View>

          {/* Input 2: Password */}
          <View style={styles.inputWrapper}>
            <View
              style={[
                styles.pillInputContainer,
                focusedInput === 'password' && styles.pillInputFocused,
                errors.password && styles.pillInputError,
              ]}>
              <Icon
                name="lock"
                size={19}
                color={focusedInput === 'password' ? colors.primary : '#9CA3AF'}
                style={styles.pillInputIcon}
              />
              <TextInput
                style={styles.pillTextInput}
                placeholder="Enter your password"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: null }));
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                onFocus={() => setFocusedInput('password')}
                onBlur={() => setFocusedInput(null)}
              />
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIconButton}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <Icon
                  name={showPassword ? 'eye' : 'eye-off'}
                  size={18}
                  color="#9CA3AF"
                />
              </TouchableOpacity>
            </View>
            {errors.password && (
              <Text style={styles.fieldErrorText}>{errors.password}</Text>
            )}
          </View>

          {/* Options Row: Remember Me & Forgot Password? */}
          <View style={styles.optionsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.rememberMeContainer}
              onPress={() => setRememberMe(!rememberMe)}>
              <View
                style={[
                  styles.checkboxBox,
                  rememberMe && styles.checkboxBoxChecked,
                ]}>
                {rememberMe && <Icon name="check" size={13} color="#FFFFFF" />}
              </View>
              <Text style={styles.rememberMeText}>Remember Me</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => navigation.navigate('ForgotPassword')}>
              <Text style={styles.forgotPasswordLink}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          {/* Primary Action Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={[
              styles.loginPillButton,
              isLoading && styles.buttonDisabled,
            ]}
            disabled={isLoading}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            onPress={handleLogin}>
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <View style={styles.buttonContentRow}>
                <Text style={styles.loginPillButtonText}>
                  {roleTab === 'admin' ? 'Login as Admin' : 'Login'}
                </Text>
                <Icon name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
              </View>
            )}
          </TouchableOpacity>

          {/* Optional Admin Setup Link with Master Key Security */}
          {roleTab === 'admin' && (
            <TouchableOpacity
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={handleOpenAdminSetup}
              style={styles.setupWizardRow}>
              <Icon name="lock" size={15} color={colors.primary} />
              <Text style={styles.setupWizardText}>Initial Master Admin Setup Wizard</Text>
            </TouchableOpacity>
          )}

          {/* Footer note */}
          <View style={styles.footerSection}>
            <TouchableOpacity
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => {
                Linking.openURL('https://bioenhanceinfo.lk').catch((err) =>
                  console.log('Cannot open URL:', err)
                );
              }}>
              <Text style={styles.footerDomain}>bioenhanceinfo.lk</Text>
            </TouchableOpacity>
            <Text style={styles.footerVersion}>BioEnhance Management • v1.0.0</Text>
          </View>

          {/* Solid white overscroll extension below card */}
          <View style={styles.overscrollFill} pointerEvents="none" />
        </View>
      </ScrollView>

      {/* ── MASTER SECURITY KEY VERIFICATION MODAL ── */}
      <Modal
        visible={showSecurityModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSecurityModal(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <Icon name="shield" size={28} color="#1B5E20" />
            </View>

            <Text style={styles.modalTitle}>Master Verification</Text>
            <Text style={styles.modalSubtitle}>
              Please enter the master developer key to access the Initial Admin Setup wizard.
            </Text>

            {securityError ? (
              <View style={styles.modalErrorBanner}>
                <Icon name="alert-circle" size={15} color="#DC2626" />
                <Text style={styles.modalErrorText}>{securityError}</Text>
              </View>
            ) : null}

            <View style={styles.modalInputWrapper}>
              <View style={[styles.pillInputContainer, securityError ? styles.pillInputError : null]}>
                <Icon name="key" size={18} color="#9CA3AF" style={styles.pillInputIcon} />
                <TextInput
                  style={styles.pillTextInput}
                  placeholder="Enter Master Password"
                  placeholderTextColor="#9CA3AF"
                  value={securityKeyInput}
                  onChangeText={(t) => {
                    setSecurityKeyInput(t);
                    if (securityError) setSecurityError('');
                  }}
                  secureTextEntry={!showSecurityKeyText}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  onPress={() => setShowSecurityKeyText(!showSecurityKeyText)}
                  style={styles.eyeIconButton}>
                  <Icon
                    name={showSecurityKeyText ? 'eye' : 'eye-off'}
                    size={18}
                    color="#9CA3AF"
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.modalConfirmButton}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={handleVerifyMasterKey}>
              <Text style={styles.modalConfirmButtonText}>Verify & Proceed</Text>
              <Icon name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.modalCancelButton}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={() => {
                setShowSecurityModal(false);
                setSecurityKeyInput('');
                setSecurityError('');
              }}>
              <Text style={styles.modalCancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      </Container>
    </LoginScreenErrorBoundary>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D3F14',
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#0D3F14',
  },

  // ── HERO SECTION ────────────────────────────
  heroSection: {
    flex: 1,
    width: '100%',
    minHeight: 180,
    backgroundColor: '#0D3F14',
    overflow: 'hidden',
  },
  heroSectionKeyboard: {
    flex: 0,
    height: 90,
    minHeight: 90,
  },
  heroBannerImage: {
    width: '100%',
    height: '100%',
  },

  // ── BOTTOM FORM SHEET ────────────────────────────
  bottomCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -12,
    paddingHorizontal: 22,
    paddingTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  overscrollFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -600,
    height: 600,
    backgroundColor: '#FFFFFF',
  },

  // Role Switcher Tabs
  roleTabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 22,
    padding: 3,
    marginBottom: 10,
  },
  roleTabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 18,
    gap: 6,
  },
  roleTabButtonActive: {
    backgroundColor: '#2E7D32',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  roleTabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6B7280',
  },
  roleTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Title & prompt
  formHeader: {
    alignItems: 'center',
    marginBottom: 10,
  },
  loginTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1A2E',
    letterSpacing: -0.4,
    marginBottom: 2,
  },
  signupPromptRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  promptRegularText: {
    fontSize: 13,
    color: '#6B7280',
  },
  promptActionText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2E7D32',
  },

  // Error Banner
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 10,
    gap: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  errorBannerText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },

  // Pill Input
  inputWrapper: {
    marginBottom: 10,
  },
  pillInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4F5F7',
    borderRadius: 23,
    paddingHorizontal: 16,
    height: 46,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  pillInputFocused: {
    borderColor: '#2E7D32',
    backgroundColor: '#FFFFFF',
  },
  pillInputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  pillInputIcon: {
    marginRight: 12,
  },
  pillTextInput: {
    flex: 1,
    fontSize: 14,
    color: '#1A1A2E',
    paddingVertical: 0,
  },
  eyeIconButton: {
    padding: 6,
    marginLeft: 6,
  },
  fieldErrorText: {
    fontSize: 11,
    color: '#EF4444',
    marginLeft: 16,
    marginTop: 2,
    fontWeight: '500',
  },

  // Options: Remember Me & Forgot Password
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkboxBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.8,
    borderColor: '#9CA3AF',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    borderColor: '#2E7D32',
    backgroundColor: '#2E7D32',
  },
  rememberMeText: {
    fontSize: 12,
    color: '#4B5563',
    fontWeight: '500',
  },
  forgotPasswordLink: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '600',
  },

  // Login Button
  loginPillButton: {
    backgroundColor: '#2E7D32',
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginPillButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Admin Setup link
  setupWizardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    gap: 6,
    paddingVertical: 4,
  },
  setupWizardText: {
    fontSize: 12,
    color: '#2E7D32',
    fontWeight: '600',
  },

  // Footer
  footerSection: {
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 0,
  },
  footerDomain: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  footerVersion: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 1,
  },

  // ── SECURITY VERIFICATION MODAL ─────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  modalIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A1A2E',
    marginBottom: 6,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
    paddingHorizontal: 8,
  },
  modalErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 14,
    gap: 6,
    width: '100%',
  },
  modalErrorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  modalInputWrapper: {
    width: '100%',
    marginBottom: 16,
  },
  modalConfirmButton: {
    width: '100%',
    backgroundColor: '#2E7D32',
    height: 48,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
    marginBottom: 10,
  },
  modalConfirmButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalCancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  modalCancelButtonText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default LoginScreen;
