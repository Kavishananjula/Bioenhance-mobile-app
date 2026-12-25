// src/navigation/stacks/PaymentStack.js

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import PaymentSummaryScreen from '../../screens/payments/PaymentSummaryScreen';
import ReceiptUploadScreen from '../../screens/payments/ReceiptUploadScreen';
import ReceiptListScreen from '../../screens/payments/ReceiptListScreen';

const Stack = createStackNavigator();

const PaymentStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="PaymentSummary" component={PaymentSummaryScreen} />
      <Stack.Screen name="ReceiptUpload" component={ReceiptUploadScreen} />
      <Stack.Screen name="ReceiptList" component={ReceiptListScreen} />
    </Stack.Navigator>
  );
};

export default PaymentStack;