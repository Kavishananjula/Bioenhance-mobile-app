// src/navigation/stacks/AdminStockStack.js

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import StockManagementScreen from '../../screens/admin/StockManagementScreen';

const Stack = createStackNavigator();

const AdminStockStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StockManagement" component={StockManagementScreen} />
    </Stack.Navigator>
  );
};

export default AdminStockStack;
