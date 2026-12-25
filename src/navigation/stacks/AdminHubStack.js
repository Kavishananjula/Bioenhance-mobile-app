// src/navigation/stacks/AdminHubStack.js
// Master Stack Navigation for all Executive Admin Modules

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

// Main Hub & Settings
import AdminHubScreen from '../../screens/admin/AdminHubScreen';
import SettingsScreen from '../../screens/settings/SettingsScreen';
import ProfileScreen from '../../screens/settings/ProfileScreen';
import ChangePasswordScreen from '../../screens/settings/ChangePasswordScreen';
import PrinterSetupScreen from '../../screens/settings/PrinterSetupScreen';
import BackupScreen from '../../screens/admin/BackupScreen';
import AdminFirebaseScreen from '../../screens/admin/AdminFirebaseScreen';

// Main & Stock
import ProductsScreen from '../../screens/admin/ProductsScreen';
import AddProductScreen from '../../screens/admin/AddProductScreen';
import StockManagementScreen from '../../screens/admin/StockManagementScreen';

// Sales
import AdminSalesScreen from '../../screens/admin/AdminSalesScreen';
import AdminInvoicesScreen from '../../screens/admin/AdminInvoicesScreen';
import InvoiceDetailScreen from '../../screens/invoices/InvoiceDetailScreen';
import AdminPurchaseOrdersScreen from '../../screens/admin/AdminPurchaseOrdersScreen';
import AdminReturnsScreen from '../../screens/admin/AdminReturnsScreen';

// Finance
import AdminWalletsScreen from '../../screens/admin/AdminWalletsScreen';
import AdminProfitDistributionScreen from '../../screens/admin/AdminProfitDistributionScreen';
import AdminReceiptsScreen from '../../screens/admin/AdminReceiptsScreen';
import AdminExpensesScreen from '../../screens/admin/AdminExpensesScreen';
import ReceiptUploadScreen from '../../screens/payments/ReceiptUploadScreen';
import ReceiptListScreen from '../../screens/payments/ReceiptListScreen';
import PaymentSummaryScreen from '../../screens/payments/PaymentSummaryScreen';

// People & Operations
import UserManagementScreen from '../../screens/admin/UserManagementScreen';
import AddUserScreen from '../../screens/admin/AddUserScreen';
import AdminCustomersScreen from '../../screens/admin/AdminCustomersScreen';
import AdminSuppliersScreen from '../../screens/admin/AdminSuppliersScreen';
import AdminGroupPurchasesScreen from '../../screens/admin/AdminGroupPurchasesScreen';
import AdminPackingSessionsScreen from '../../screens/admin/AdminPackingSessionsScreen';
import AdminReportsScreen from '../../screens/admin/AdminReportsScreen';
import WeeklyReportScreen from '../../screens/reports/WeeklyReportScreen';
import MonthlyReportScreen from '../../screens/reports/MonthlyReportScreen';

const Stack = createStackNavigator();

const AdminHubStack = () => {
  return (
    <Stack.Navigator
      initialRouteName="AdminHub"
      screenOptions={{ headerShown: false }}>
      {/* Central Hub Screen */}
      <Stack.Screen name="AdminHub" component={AdminHubScreen} />

      {/* Main & Inventory */}
      <Stack.Screen name="Products" component={ProductsScreen} />
      <Stack.Screen name="AddProduct" component={AddProductScreen} />
      <Stack.Screen name="StockManagement" component={StockManagementScreen} />

      {/* Sales Category */}
      <Stack.Screen name="AdminSales" component={AdminSalesScreen} />
      <Stack.Screen name="AdminInvoices" component={AdminInvoicesScreen} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
      <Stack.Screen name="AdminPurchaseOrders" component={AdminPurchaseOrdersScreen} />
      <Stack.Screen name="AdminReturns" component={AdminReturnsScreen} />

      {/* Finance Category */}
      <Stack.Screen name="AdminWallets" component={AdminWalletsScreen} />
      <Stack.Screen name="AdminProfitDistribution" component={AdminProfitDistributionScreen} />
      <Stack.Screen name="AdminReceipts" component={AdminReceiptsScreen} />
      <Stack.Screen name="ReceiptUpload" component={ReceiptUploadScreen} />
      <Stack.Screen name="ReceiptList" component={ReceiptListScreen} />
      <Stack.Screen name="PaymentSummary" component={PaymentSummaryScreen} />
      <Stack.Screen name="AdminExpenses" component={AdminExpensesScreen} />

      {/* People & Operations Category */}
      <Stack.Screen name="UserManagement" component={UserManagementScreen} />
      <Stack.Screen name="AddUser" component={AddUserScreen} />
      <Stack.Screen name="AdminCustomers" component={AdminCustomersScreen} />
      <Stack.Screen name="AdminSuppliers" component={AdminSuppliersScreen} />
      <Stack.Screen name="AdminGroupPurchases" component={AdminGroupPurchasesScreen} />
      <Stack.Screen name="AdminPackingSessions" component={AdminPackingSessionsScreen} />
      <Stack.Screen name="AdminReports" component={AdminReportsScreen} />

      {/* System & Settings */}
      <Stack.Screen name="AdminSettings" component={SettingsScreen} />
      <Stack.Screen name="Backup" component={BackupScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="PrinterSetup" component={PrinterSetupScreen} />
      <Stack.Screen name="AdminFirebase" component={AdminFirebaseScreen} />
      <Stack.Screen name="WeeklyReport" component={WeeklyReportScreen} />
      <Stack.Screen name="MonthlyReport" component={MonthlyReportScreen} />
    </Stack.Navigator>
  );
};

export default AdminHubStack;
