// src/navigation/stacks/InvoiceStack.js

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import InvoiceListScreen from '../../screens/invoices/InvoiceListScreen';
import InvoiceDetailScreen from '../../screens/invoices/InvoiceDetailScreen';

const Stack = createStackNavigator();

const InvoiceStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="InvoiceList" component={InvoiceListScreen} />
      <Stack.Screen name="InvoiceDetail" component={InvoiceDetailScreen} />
    </Stack.Navigator>
  );
};

export default InvoiceStack;