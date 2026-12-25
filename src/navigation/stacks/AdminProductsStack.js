// src/navigation/stacks/AdminProductsStack.js

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import ProductsScreen from '../../screens/admin/ProductsScreen';
import AddProductScreen from '../../screens/admin/AddProductScreen';
import StockManagementScreen from '../../screens/admin/StockManagementScreen';

const Stack = createStackNavigator();

const AdminProductsStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Products" component={ProductsScreen} />
      <Stack.Screen name="AddProduct" component={AddProductScreen} />
      <Stack.Screen name="StockManagement" component={StockManagementScreen} />
    </Stack.Navigator>
  );
};

export default AdminProductsStack;
