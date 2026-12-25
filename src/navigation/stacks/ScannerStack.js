// src/navigation/stacks/ScannerStack.js

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import ScannerScreen from '../../screens/scanner/ScannerScreen';
import CartScreen from '../../screens/scanner/CartScreen';
import InvoiceDetailScreen from '../../screens/invoices/InvoiceDetailScreen';

const Stack = createStackNavigator();

const ScannerStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Scanner" component={ScannerScreen} />
      <Stack.Screen name="ScannerScreen" component={ScannerScreen} />
      <Stack.Screen name="Cart" component={CartScreen} />
      <Stack.Screen name="CartScreen" component={CartScreen} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
    </Stack.Navigator>
  );
};

export default ScannerStack;