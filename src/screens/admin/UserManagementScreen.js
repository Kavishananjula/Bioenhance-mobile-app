// src/screens/admin/UserManagementScreen.js
// Admin screen to view, create, edit, deactivate, and reset passwords for Sales Reps

import React, { useState, useEffect, useCallback, useContext } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { AuthContext } from '../../context/AuthContext';
import { authDB } from '../../database/authDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomButton from '../../components/common/CustomButton';
import CustomInput from '../../components/common/CustomInput';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Badge from '../../components/common/Badge';
import { colors, fonts, spacing } from '../../theme';
import Toast from 'react-native-toast-message';

const UserManagementScreen = ({ navigation }) => {
  const { user: currentUser } = useContext(AuthContext);
  const [users, setUsers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Password Reset Modal State
  const [resetModalUser, setResetModalUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchUsers();
    }, [])
  );

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFiltered(users);
    } else {
      const q = searchQuery.toLowerCase();
      setFiltered(
        users.filter(
          (u) =>
            u.full_name.toLowerCase().includes(q) ||
            u.employee_id.toLowerCase().includes(q) ||
            (u.assigned_route && u.assigned_route.toLowerCase().includes(q))
        )
      );
    }
  }, [searchQuery, users]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await authDB.getAllUsers();
      setUsers(data || []);
      setFiltered(data || []);
    } catch (err) {
      console.log('Error fetching users:', err);
      Toast.show({ type: 'error', text1: 'Error', text2: 'Could not load users' });
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  }, []);

  const handleToggleStatus = (targetUser) => {
    if (targetUser.id === currentUser?.id) {
      Toast.show({ type: 'error', text1: 'Action Denied', text2: 'You cannot deactivate yourself' });
      return;
    }

    const action = targetUser.is_active ? 'Deactivate' : 'Activate';
    Alert.alert(
      `${action} User`,
      `Are you sure you want to ${action.toLowerCase()} ${targetUser.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: action,
          style: targetUser.is_active ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await authDB.toggleUserStatus(
                targetUser.id,
                !targetUser.is_active,
                currentUser?.id
              );
              Toast.show({
                type: 'success',
                text1: `User ${action}d`,
                text2: `${targetUser.full_name} is now ${targetUser.is_active ? 'inactive' : 'active'}`,
              });
              fetchUsers();
            } catch (e) {
              Toast.show({ type: 'error', text1: 'Error', text2: e.message });
            }
          },
        },
      ]
    );
  };

  const handleConfirmResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      Toast.show({ type: 'error', text1: 'Password Error', text2: 'Password must be at least 6 characters' });
      return;
    }

    try {
      setResetting(true);
      await authDB.resetUserPassword(resetModalUser.id, newPassword);
      Toast.show({
        type: 'success',
        text1: 'Password Reset',
        text2: `Password updated for ${resetModalUser.full_name}`,
      });
      setResetModalUser(null);
      setNewPassword('');
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Reset Failed', text2: err.message });
    } finally {
      setResetting(false);
    }
  };

  const renderUser = ({ item }) => {
    const isAdmin = item.role === 'admin';
    const isActive = Boolean(item.is_active);
    const isSelf = item.id === currentUser?.id;

    return (
      <CustomCard style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {item.full_name?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </View>
          <View style={styles.headerInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.userName} numberOfLines={1}>
                {item.full_name} {isSelf && '(You)'}
              </Text>
              <View
                style={[
                  styles.roleBadge,
                  { backgroundColor: isAdmin ? '#EFF6FF' : '#F5F3FF' },
                ]}>
                <Text
                  style={[
                    styles.roleBadgeText,
                    { color: isAdmin ? '#1D4ED8' : '#7C3AED' },
                  ]}>
                  {isAdmin ? 'Admin' : 'Sales Rep'}
                </Text>
              </View>
            </View>
            <Text style={styles.employeeId}>ID: {item.employee_id}</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: isActive ? '#ECFDF5' : '#FEE2E2' },
            ]}>
            <Text
              style={[
                styles.statusPillText,
                { color: isActive ? colors.success : colors.error },
              ]}>
              {isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>

        {/* Territory / Phone Details */}
        {(item.phone || item.assigned_route) && (
          <View style={styles.metaRow}>
            {item.phone && (
              <View style={styles.metaItem}>
                <Icon name="phone" size={12} color={colors.textSecondary} />
                <Text style={styles.metaText}>{item.phone}</Text>
              </View>
            )}
            {item.assigned_route && (
              <View style={styles.metaItem}>
                <Icon name="map-pin" size={12} color={colors.primary} />
                <Text style={[styles.metaText, { color: colors.primary }]}>
                  {item.assigned_route}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionButtonsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={() => navigation.navigate('AddUser', { user: item })}>
            <Icon name="edit-2" size={13} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>
              Edit
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.pwdBtn]}
            onPress={() => {
              setResetModalUser(item);
              setNewPassword('');
            }}>
            <Icon name="key" size={13} color="#D97706" />
            <Text style={[styles.actionBtnText, { color: '#D97706' }]}>
              Reset Password
            </Text>
          </TouchableOpacity>

          {!isSelf && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                isActive ? styles.deactivateBtn : styles.activateBtn,
              ]}
              onPress={() => handleToggleStatus(item)}>
              <Icon
                name={isActive ? 'user-x' : 'user-check'}
                size={13}
                color={isActive ? colors.error : colors.success}
              />
              <Text
                style={[
                  styles.actionBtnText,
                  { color: isActive ? colors.error : colors.success },
                ]}>
                {isActive ? 'Deactivate' : 'Activate'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </CustomCard>
    );
  };

  if (currentUser?.role !== 'admin' && currentUser?.role !== 'super_admin') {
    return (
      <View style={styles.container}>
        <HeaderBar title="Access Denied" showBack onBack={() => navigation.goBack()} />
        <EmptyState
          icon="lock"
          title="Admin Access Required"
          message="You do not have administrative permission to view or manage staff accounts."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderBar
        title="User Management"
        subtitle={`${users.length} accounts`}
        showBack
        onBack={() => navigation.goBack()}
        rightIcon="user-plus"
        onRightPress={() => navigation.navigate('AddUser')}
      />

      {/* Search Bar */}
      <View style={styles.searchBarContainer}>
        <Icon name="search" size={16} color={colors.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, ID, territory..."
          placeholderTextColor={colors.textLight}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Icon name="x" size={16} color={colors.textLight} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <LoadingSpinner fullScreen message="Loading staff accounts..." />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderUser}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="users"
              title="No Users Found"
              message="Tap '+' to create a new Sales Rep account offline"
            />
          }
        />
      )}

      {/* Password Reset Modal */}
      <Modal
        visible={Boolean(resetModalUser)}
        transparent
        animationType="fade"
        onRequestClose={() => setResetModalUser(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Icon name="key" size={20} color="#D97706" />
              <Text style={styles.modalTitle}>Reset Password</Text>
            </View>
            <Text style={styles.modalSubtitle}>
              Set a new offline password for {resetModalUser?.full_name} ({resetModalUser?.employee_id})
            </Text>

            <CustomInput
              label="New Password"
              placeholder="Minimum 6 characters"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              icon="lock"
            />

            <View style={styles.modalButtonsRow}>
              <CustomButton
                title="Cancel"
                variant="outline"
                onPress={() => setResetModalUser(null)}
                style={{ flex: 1, marginRight: 8 }}
              />
              <CustomButton
                title="Update"
                onPress={handleConfirmResetPassword}
                loading={resetting}
                style={{ flex: 1, marginLeft: 8 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    margin: spacing.base,
    marginBottom: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    height: 42,
  },
  searchInput: {
    flex: 1,
    marginLeft: spacing.sm,
    fontSize: fonts.size.sm,
    color: colors.textPrimary,
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: spacing.xxl * 2,
  },
  card: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  headerInfo: { flex: 1 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userName: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleBadgeText: {
    fontSize: 9,
    fontWeight: fonts.weight.bold,
  },
  employeeId: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: spacing.radius.full,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
  },
  metaRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
    gap: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: spacing.radius.sm,
    borderWidth: 1,
    gap: 4,
  },
  actionBtnText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.semiBold,
  },
  editBtn: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  pwdBtn: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  deactivateBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  activateBtn: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: spacing.radius.lg,
    padding: spacing.lg,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
});

export default UserManagementScreen;
