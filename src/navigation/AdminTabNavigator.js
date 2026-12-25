// src/navigation/AdminTabNavigator.js
// Dedicated bottom tab navigation for Administrator role

import React from 'react';
import { StyleSheet, View, Text, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/Feather';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminProductsStack from './stacks/AdminProductsStack';
import AdminBillingStack from './stacks/AdminBillingStack';
import AdminStockStack from './stacks/AdminStockStack';
import AdminHubStack from './stacks/AdminHubStack';

const Tab = createBottomTabNavigator();

const AdminTabNavigator = () => {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 16);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color }) => {
          let iconName;

          switch (route.name) {
            case 'AdminDashboard':
              iconName = 'activity';
              break;
            case 'ProductsTab':
              iconName = 'package';
              break;
            case 'BillingTab':
              iconName = 'shopping-cart';
              break;
            case 'StockTab':
              iconName = 'layers';
              break;
            case 'AdminHubTab':
              iconName = 'sliders';
              break;
            default:
              iconName = 'circle';
          }

          return (
            <View style={[styles.tabIconContainer, focused && styles.tabIconActive]}>
              <Icon name={iconName} size={20} color={color} />
            </View>
          );
        },
        tabBarLabel: ({ focused, color }) => {
          let label;

          switch (route.name) {
            case 'AdminDashboard':
              label = 'Dashboard';
              break;
            case 'ProductsTab':
              label = 'Products & QR';
              break;
            case 'BillingTab':
              label = 'Billing POS';
              break;
            case 'StockTab':
              label = 'Stock';
              break;
            case 'AdminHubTab':
              label = 'Admin Hub';
              break;
            default:
              label = route.name;
          }

          return (
            <Text style={[styles.tabLabel, { color, fontWeight: focused ? '800' : '600' }]}>
              {label}
            </Text>
          );
        },
        tabBarActiveTintColor: '#1E6F2B',
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: '#FFF6F5',
          borderTopWidth: 1,
          borderTopColor: '#F3E8E2',
          paddingTop: 8,
          paddingBottom: bottomInset,
          height: 60 + bottomInset,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.07,
          shadowRadius: 5,
        },
      })}>
      <Tab.Screen name="AdminDashboard" component={AdminDashboardScreen} />
      <Tab.Screen
        name="ProductsTab"
        component={AdminProductsStack}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('ProductsTab', { screen: 'Products' });
          },
        })}
      />
      <Tab.Screen
        name="BillingTab"
        component={AdminBillingStack}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('BillingTab', { screen: 'BillingHome' });
          },
        })}
      />
      <Tab.Screen
        name="StockTab"
        component={AdminStockStack}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('StockTab', { screen: 'StockManagement' });
          },
        })}
      />
      <Tab.Screen
        name="AdminHubTab"
        component={AdminHubStack}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('AdminHubTab', { screen: 'AdminHub' });
          },
        })}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabIconContainer: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tabIconActive: {
    backgroundColor: '#ECFDF5',
  },
  tabLabel: {
    fontSize: 9.5,
  },
});

export default AdminTabNavigator;
