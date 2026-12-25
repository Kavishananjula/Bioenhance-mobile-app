// src/screens/admin/AddUserScreen.js
// Admin screen to add a new Sales Rep or edit an existing user account offline

import React, { useState, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { authDB } from '../../database/authDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomInput from '../../components/common/CustomInput';
import CustomButton from '../../components/common/CustomButton';
import CustomCard from '../../components/common/CustomCard';
import { colors, fonts, spacing } from '../../theme';
import Toast from 'react-native-toast-message';

const ROLES = [
  { id: 'sales_rep', label: '🚶 Sales Rep', desc: 'Can scan, bill & create invoices' },
  { id: 'admin', label: '👑 Admin', desc: 'Full access to products, stock & staff' },
];

const AddUserScreen = ({ route, navigation }) => {
  const { user: currentUser } = useContext(AuthContext);
  const existingUser = route.params?.user || null;
  const isEditing = Boolean(existingUser);

  const [employeeId, setEmployeeId] = useState(existingUser?.employee_id || '');
  const [fullName, setFullName] = useState(existingUser?.full_name || '');
  const [role, setRole] = useState(existingUser?.role || 'sales_rep');
  const [phone, setPhone] = useState(existingUser?.phone || '');
  const [assignedRoute, setAssignedRoute] = useState(existingUser?.assigned_route || '');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!employeeId.trim()) errs.employeeId = 'Employee ID is required';
    if (!fullName.trim()) errs.fullName = 'Full Name is required';
    if (!isEditing && (!password || password.length < 6)) {
      errs.password = 'Password must be at least 6 characters';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please check the required fields',
      });
      return;
    }

    try {
      setIsSubmitting(true);

      if (isEditing) {
        await authDB.updateUser(existingUser.id, {
          full_name: fullName.trim(),
          phone: phone.trim(),
          assigned_route: assignedRoute.trim(),
          role,
        });

        if (password && password.length >= 6) {
          await authDB.resetUserPassword(existingUser.id, password);
        }

        Toast.show({
          type: 'success',
          text1: 'User Updated',
          text2: `${fullName} has been updated successfully`,
        });
      } else {
        await authDB.createUser({
          employee_id: employeeId.trim(),
          full_name: fullName.trim(),
          password,
          role,
          phone: phone.trim(),
          assigned_route: assignedRoute.trim(),
        });

        Toast.show({
          type: 'success',
          text1: 'User Created',
          text2: `Account created for ${fullName} (${employeeId})`,
        });
      }

      navigation.goBack();
    } catch (error) {
      console.log('Save user error:', error);
      Toast.show({
        type: 'error',
        text1: 'Save Failed',
        text2: error.message || 'Could not save user account',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (currentUser?.role !== 'admin' && currentUser?.role !== 'super_admin') {
    return (
      <View style={styles.container}>
        <HeaderBar title="Access Denied" showBack onBack={() => navigation.goBack()} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <Text style={{ fontSize: 16, color: colors.textSecondary, textAlign: 'center' }}>
            Only administrators have permission to create or edit accounts.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <HeaderBar
          title={isEditing ? 'Edit User Account' : 'Add New Sales Rep'}
          showBack
          onBack={() => navigation.goBack()}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">

          {/* Account Details Card */}
          <CustomCard style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Account Details</Text>

            <CustomInput
              label="Employee ID / Username *"
              placeholder="e.g. kavi or REP-001"
              value={employeeId}
              onChangeText={(text) => {
                setEmployeeId(text);
                if (errors.employeeId) setErrors({ ...errors, employeeId: null });
              }}
              icon="user"
              editable={!isEditing}
              error={errors.employeeId}
              autoCapitalize="none"
            />

            <CustomInput
              label="Full Name *"
              placeholder="e.g. Kavinda Perera"
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                if (errors.fullName) setErrors({ ...errors, fullName: null });
              }}
              icon="user-check"
              error={errors.fullName}
            />

            {/* Role Selection */}
            <Text style={styles.fieldLabel}>Account Role</Text>
            <View style={styles.rolesGrid}>
              {ROLES.map((r) => {
                const isSelected = role === r.id;
                return (
                  <TouchableOpacity
                    key={r.id}
                    style={[
                      styles.roleCard,
                      isSelected && styles.roleCardSelected,
                    ]}
                    onPress={() => setRole(r.id)}
                    activeOpacity={0.8}>
                    <Text
                      style={[
                        styles.roleLabel,
                        isSelected && styles.roleLabelSelected,
                      ]}>
                      {r.label}
                    </Text>
                    <Text style={styles.roleDesc}>{r.desc}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </CustomCard>

          {/* Contact & Territory Card */}
          <CustomCard style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Contact & Territory</Text>

            <CustomInput
              label="Mobile Number (Optional)"
              placeholder="e.g. 0771234567"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              icon="phone"
            />

            <CustomInput
              label="Assigned Route / Territory (Optional)"
              placeholder="e.g. Colombo North / Route A"
              value={assignedRoute}
              onChangeText={setAssignedRoute}
              icon="map-pin"
            />
          </CustomCard>

          {/* Password Card */}
          <CustomCard style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>
              {isEditing ? 'Change Password (Leave blank to keep)' : 'Initial Password *'}
            </Text>

            <CustomInput
              label={isEditing ? 'New Password' : 'Password *'}
              placeholder="Minimum 6 characters"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: null });
              }}
              secureTextEntry
              icon="lock"
              error={errors.password}
            />
          </CustomCard>

          {/* Save Button */}
          <CustomButton
            title={isEditing ? 'Update Account' : 'Create Sales Rep Account'}
            onPress={handleSave}
            loading={isSubmitting}
            icon={isEditing ? 'check' : 'user-plus'}
            style={styles.submitBtn}
          />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base, paddingBottom: spacing.xxl * 2 },
  sectionCard: { marginBottom: spacing.md, padding: spacing.md },
  sectionHeading: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  fieldLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.medium,
    color: colors.textPrimary,
    marginBottom: 6,
    marginTop: 4,
  },
  rolesGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.sm,
  },
  roleCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: spacing.radius.md,
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  roleCardSelected: {
    backgroundColor: '#E8F5E9',
    borderColor: colors.primary,
  },
  roleLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  roleLabelSelected: {
    color: colors.primary,
  },
  roleDesc: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
});

export default AddUserScreen;
