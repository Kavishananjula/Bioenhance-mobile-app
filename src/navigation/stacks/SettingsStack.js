// src/navigation/stacks/SettingsStack.js

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import SettingsScreen from '../../screens/settings/SettingsScreen';
import ProfileScreen from '../../screens/settings/ProfileScreen';
import PrinterSetupScreen from '../../screens/settings/PrinterSetupScreen';
import ChangePasswordScreen from '../../screens/settings/ChangePasswordScreen';
import WeeklyReportScreen from '../../screens/reports/WeeklyReportScreen';
import MonthlyReportScreen from '../../screens/reports/MonthlyReportScreen';
import ProductsScreen from '../../screens/admin/ProductsScreen';
import AddProductScreen from '../../screens/admin/AddProductScreen';
import StockManagementScreen from '../../screens/admin/StockManagementScreen';
import BackupScreen from '../../screens/admin/BackupScreen';
import UserManagementScreen from '../../screens/admin/UserManagementScreen';
import AddUserScreen from '../../screens/admin/AddUserScreen';
import AdminReportsScreen from '../../screens/admin/AdminReportsScreen';
import AdminInvoicesScreen from '../../screens/admin/AdminInvoicesScreen';

const Stack = createStackNavigator();

const SettingsStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="PrinterSetup" component={PrinterSetupScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="WeeklyReport" component={WeeklyReportScreen} />
      <Stack.Screen name="MonthlyReport" component={MonthlyReportScreen} />
      <Stack.Screen name="Products" component={ProductsScreen} />
      <Stack.Screen name="AddProduct" component={AddProductScreen} />
      <Stack.Screen name="StockManagement" component={StockManagementScreen} />
      <Stack.Screen name="Backup" component={BackupScreen} />
      <Stack.Screen name="UserManagement" component={UserManagementScreen} />
      <Stack.Screen name="AddUser" component={AddUserScreen} />
      <Stack.Screen name="AdminReports" component={AdminReportsScreen} />
      <Stack.Screen name="AdminInvoices" component={AdminInvoicesScreen} />
    </Stack.Navigator>
  );
};

export default SettingsStack;