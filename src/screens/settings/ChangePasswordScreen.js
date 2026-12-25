// src/screens/settings/ChangePasswordScreen.js

import React, { useState, useContext } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { AuthContext } from '../../context/AuthContext';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomInput from '../../components/common/CustomInput';
import CustomButton from '../../components/common/CustomButton';
import { colors, fonts, spacing } from '../../theme';
import Toast from 'react-native-toast-message';

const ChangePasswordScreen = ({ navigation }) => {
  const { changePassword } = useContext(AuthContext);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Toast.show({ type: 'error', text1: 'Validation', text2: 'All fields are required' });
      return;
    }
    if (newPassword.length < 6) {
      Toast.show({ type: 'error', text1: 'Validation', text2: 'New password must be at least 6 characters' });
      return;
    }
    if (newPassword !== confirmPassword) {
      Toast.show({ type: 'error', text1: 'Validation', text2: 'New passwords do not match' });
      return;
    }
    if (newPassword === currentPassword) {
      Toast.show({ type: 'error', text1: 'Validation', text2: 'New password cannot be the same as current' });
      return;
    }

    try {
      setLoading(true);
      await changePassword(currentPassword, newPassword);
      Toast.show({ type: 'success', text1: '✅ Password Changed', text2: 'Your password has been updated' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      navigation.goBack();
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Failed', text2: error.message || 'Could not change password' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="Change Password" showBack onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <CustomCard style={styles.card}>
          <View style={styles.iconWrap}>
            <Icon name="lock" size={32} color={colors.primary} />
          </View>
          <Text style={styles.cardTitle}>Update Your Password</Text>
          <Text style={styles.cardSubtitle}>
            Password must be at least 6 characters.
          </Text>

          <View style={styles.inputWrap}>
            <CustomInput
              label="Current Password"
              placeholder="Enter current password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              icon="lock"
              secureTextEntry={!showCurrent}
              required
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowCurrent(v => !v)}>
              <Icon name={showCurrent ? 'eye-off' : 'eye'} size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputWrap}>
            <CustomInput
              label="New Password"
              placeholder="Enter new password"
              value={newPassword}
              onChangeText={setNewPassword}
              icon="key"
              secureTextEntry={!showNew}
              required
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowNew(v => !v)}>
              <Icon name={showNew ? 'eye-off' : 'eye'} size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputWrap}>
            <CustomInput
              label="Confirm New Password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              icon="check"
              secureTextEntry={!showConfirm}
              required
            />
            <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowConfirm(v => !v)}>
              <Icon name={showConfirm ? 'eye-off' : 'eye'} size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <CustomButton
            title="Update Password"
            onPress={handleSubmit}
            icon="save"
            loading={loading}
            style={{ marginTop: spacing.md }}
          />
        </CustomCard>

        <View style={styles.noteBox}>
          <Icon name="info" size={14} color={colors.info} />
          <Text style={styles.noteText}>
            This is an offline app — your password is stored securely on this device only.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base },
  card: { padding: spacing.xl, alignItems: 'center' },
  iconWrap: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: colors.primaryLightest,
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md,
  },
  cardTitle: { fontSize: fonts.size.xl, fontWeight: fonts.weight.bold, color: colors.textPrimary },
  cardSubtitle: { fontSize: fonts.size.sm, color: colors.textSecondary, marginTop: 4, marginBottom: spacing.xl, textAlign: 'center' },
  inputWrap: { width: '100%', position: 'relative' },
  eyeBtn: {
    position: 'absolute', right: 12, top: 38, padding: 4,
  },
  noteBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#EFF6FF', borderRadius: spacing.radius.md,
    padding: spacing.md, marginTop: spacing.lg,
  },
  noteText: { flex: 1, fontSize: fonts.size.sm, color: colors.info, marginLeft: 8 },
});

export default ChangePasswordScreen;
