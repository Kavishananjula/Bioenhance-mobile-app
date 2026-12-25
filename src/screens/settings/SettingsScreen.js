// src/screens/settings/SettingsScreen.js

import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { CommonActions } from '@react-navigation/native';
import { AuthContext } from '../../context/AuthContext';
import { reportDB } from '../../database/reportDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import ConfirmModal from '../../components/common/ConfirmModal';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency } from '../../utils/helpers';

const SettingsScreen = ({ navigation }) => {
  const { user, logout, isAdmin } = useContext(AuthContext);
  const [showLogout, setShowLogout] = useState(false);
  const [weeklyData, setWeeklyData] = useState(null);
  const [monthlyData, setMonthlyData] = useState(null);

  useEffect(() => {
    fetchReportSummary();
  }, []);

  const fetchReportSummary = async () => {
    try {
      const [weeklyData, monthlyData] = await Promise.all([
        reportDB.getWeeklyReports(1),
        reportDB.getMonthlyReports(1),
      ]);
      setWeeklyData(weeklyData?.[0]);
      setMonthlyData(monthlyData?.[0]);
    } catch (error) {
      console.log('Report fetch error:', error);
    }
  };

  const menuItems = [
    ...(isAdmin ? [{
      section: 'Admin Management',
      items: [
        {
          icon: 'package',
          label: 'Products & Pricing',
          sublabel: 'Add, edit, deactivate products',
          screen: 'Products',
          color: colors.primary,
        },
        {
          icon: 'layers',
          label: 'Stock Management',
          sublabel: 'Restock, adjustments & audit logs',
          screen: 'StockManagement',
          color: '#7C3AED',
        },
        {
          icon: 'users',
          label: 'User Management',
          sublabel: 'Manage Sales Rep accounts & passwords',
          screen: 'UserManagement',
          color: '#2563EB',
        },
        {
          icon: 'file-text',
          label: 'Master Invoices',
          sublabel: 'View all bills, void & reprint',
          screen: 'AdminInvoices',
          color: '#EA580C',
        },
        {
          icon: 'bar-chart-2',
          label: 'Sales & Rep Reports',
          sublabel: 'Filter analytics by Date & Sales Rep',
          screen: 'AdminReports',
          color: '#0284C7',
        },
        {
          icon: 'database',
          label: 'Backup & Recovery',
          sublabel: 'Export database and view stats',
          screen: 'Backup',
          color: '#059669',
        },
      ],
    }] : []),
    {
      section: 'Account',
      items: [
        {
          icon: 'user',
          label: 'Profile',
          sublabel: user?.employee_id,
          screen: 'Profile',
          color: colors.primary,
        },
        {
          icon: 'lock',
          label: 'Change Password',
          screen: 'ChangePassword',
          color: colors.secondary,
        },
        {
          icon: 'printer',
          label: 'Printer Setup',
          sublabel: 'Goojprt MTP-3B (80mm) & POS',
          screen: 'PrinterSetup',
          color: colors.info,
        },
      ],
    },
    {
      section: 'My Reports',
      items: [
        {
          icon: 'calendar',
          label: 'Weekly Reports',
          sublabel: weeklyData
            ? `This week: ${formatCurrency(weeklyData.total_sales || 0)}`
            : 'View weekly stats',
          screen: 'WeeklyReport',
          color: '#8B5CF6',
        },
        {
          icon: 'bar-chart-2',
          label: 'Monthly Reports',
          sublabel: monthlyData
            ? `This month: ${formatCurrency(monthlyData.total_sales || 0)}`
            : 'View monthly stats',
          screen: 'MonthlyReport',
          color: '#EC4899',
        },
      ],
    },
  ];

  return (
    <View style={styles.container}>
      <HeaderBar title="Settings" />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Profile Card */}
        <CustomCard style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
            </Text>
          </View>
          <Text style={styles.profileName}>{user?.full_name}</Text>
          <Text style={styles.profileId}>{user?.employee_id}</Text>
          {user?.assigned_route && (
            <View style={styles.routeBadge}>
              <Icon name="map-pin" size={12} color={colors.primary} />
              <Text style={styles.routeText}>{user.assigned_route}</Text>
            </View>
          )}
        </CustomCard>

        {/* Menu Sections */}
        {menuItems.map((section) => (
          <View key={section.section}>
            <Text style={styles.sectionTitle}>{section.section}</Text>
            <CustomCard>
              {section.items.map((item, index) => (
                <TouchableOpacity
                  key={item.label}
                  style={[
                    styles.menuItem,
                    index < section.items.length - 1 && styles.menuItemBorder,
                  ]}
                  onPress={() => navigation.navigate(item.screen)}>
                  <View style={[styles.menuIcon, { backgroundColor: item.color + '15' }]}>
                    <Icon name={item.icon} size={18} color={item.color} />
                  </View>
                  <View style={styles.menuInfo}>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                    {item.sublabel && (
                      <Text style={styles.menuSublabel}>{item.sublabel}</Text>
                    )}
                  </View>
                  <Icon name="chevron-right" size={18} color={colors.textLight} />
                </TouchableOpacity>
              ))}
            </CustomCard>
          </View>
        ))}

        {/* Logout */}
        <CustomCard
          onPress={() => setShowLogout(true)}
          style={styles.logoutCard}>
          <View style={styles.logoutRow}>
            <Icon name="log-out" size={20} color={colors.error} />
            <Text style={styles.logoutText}>Logout</Text>
          </View>
        </CustomCard>

        {/* App Info */}
        <View style={styles.appInfo}>
          <View style={styles.appLogoCard}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.appLogoImage}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.appName}>BioEnhance</Text>
          <Text style={styles.appVersion}>Version 1.0.0</Text>
          <Text style={styles.appUrl}>bioenhanceinfo.lk</Text>
        </View>
      </ScrollView>

      {/* Logout Modal */}
      <ConfirmModal
        visible={showLogout}
        title="Logout?"
        message="Are you sure you want to logout?"
        icon="log-out"
        iconColor={colors.error}
        confirmText="Logout"
        confirmVariant="danger"
        onConfirm={() => {
          setShowLogout(false);
          logout();
        }}
        onCancel={() => setShowLogout(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base },
  profileCard: {
    alignItems: 'center', padding: spacing.xl,
  },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: colors.primaryLightest,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: spacing.md,
    borderWidth: 2, borderColor: colors.primaryLighter,
  },
  avatarText: {
    fontSize: fonts.size.xxl, fontWeight: fonts.weight.bold, color: colors.primary,
  },
  profileName: {
    fontSize: fonts.size.xl, fontWeight: fonts.weight.bold, color: colors.textPrimary,
  },
  profileId: {
    fontSize: fonts.size.md, color: colors.textSecondary, marginTop: 2,
  },
  routeBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.primaryLightest,
    paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
    borderRadius: spacing.radius.full, marginTop: spacing.sm,
  },
  routeText: {
    fontSize: fonts.size.sm, color: colors.primary,
    fontWeight: fonts.weight.medium, marginLeft: 4,
  },
  sectionTitle: {
    fontSize: fonts.size.md, fontWeight: fonts.weight.bold,
    color: colors.textSecondary, marginBottom: spacing.sm,
    marginTop: spacing.lg, textTransform: 'uppercase', letterSpacing: 1,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md,
  },
  menuItemBorder: {
    borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  menuIcon: {
    width: 40, height: 40, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  menuInfo: { flex: 1 },
  menuLabel: {
    fontSize: fonts.size.base, fontWeight: fonts.weight.medium, color: colors.textPrimary,
  },
  menuSublabel: { fontSize: fonts.size.sm, color: colors.textSecondary, marginTop: 1 },
  logoutCard: {
    marginTop: spacing.xl, borderLeftWidth: 4, borderLeftColor: colors.error,
  },
  logoutRow: { flexDirection: 'row', alignItems: 'center' },
  logoutText: {
    fontSize: fonts.size.base, fontWeight: fonts.weight.semiBold,
    color: colors.error, marginLeft: spacing.md,
  },
  appInfo: {
    alignItems: 'center', marginTop: spacing.xl, marginBottom: spacing.xxxl,
  },
  appLogoCard: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  appLogoImage: {
    width: '100%',
    height: '100%',
  },
  appName: { fontSize: fonts.size.lg, fontWeight: fonts.weight.bold, color: colors.primary },
  appVersion: { fontSize: fonts.size.sm, color: colors.textLight, marginTop: 4 },
  appUrl: { fontSize: fonts.size.sm, color: colors.textSecondary, marginTop: 2 },
});

export default SettingsScreen;