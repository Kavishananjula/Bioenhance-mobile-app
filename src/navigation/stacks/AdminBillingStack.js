// src/navigation/stacks/AdminBillingStack.js

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import HomeScreen from '../../screens/home/HomeScreen';
import ScannerScreen from '../../screens/scanner/ScannerScreen';
import CartScreen from '../../screens/scanner/CartScreen';
import InvoiceDetailScreen from '../../screens/invoices/InvoiceDetailScreen';
import InvoiceListScreen from '../../screens/invoices/InvoiceListScreen';
import AdminInvoicesScreen from '../../screens/admin/AdminInvoicesScreen';
import BalanceScreen from '../../screens/balance/BalanceScreen';
import TransactionHistoryScreen from '../../screens/balance/TransactionHistoryScreen';
import ReceiptUploadScreen from '../../screens/payments/ReceiptUploadScreen';
import ReceiptListScreen from '../../screens/payments/ReceiptListScreen';
import PaymentSummaryScreen from '../../screens/payments/PaymentSummaryScreen';
import WeeklyReportScreen from '../../screens/reports/WeeklyReportScreen';

const Stack = createStackNavigator();

const AdminBillingStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="BillingHome" component={HomeScreen} />
      <Stack.Screen name="Scanner" component={ScannerScreen} />
      <Stack.Screen name="Cart" component={CartScreen} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
      <Stack.Screen name="InvoiceList" component={InvoiceListScreen} />
      <Stack.Screen name="AdminInvoices" component={AdminInvoicesScreen} />
      <Stack.Screen name="Balance" component={BalanceScreen} />
      <Stack.Screen name="TransactionHistory" component={TransactionHistoryScreen} />
      <Stack.Screen name="ReceiptUpload" component={ReceiptUploadScreen} />
      <Stack.Screen name="ReceiptList" component={ReceiptListScreen} />
      <Stack.Screen name="PaymentSummary" component={PaymentSummaryScreen} />
      <Stack.Screen name="WeeklyReport" component={WeeklyReportScreen} />
    </Stack.Navigator>
  );
};

export default AdminBillingStack;
