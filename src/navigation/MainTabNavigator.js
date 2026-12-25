import React from 'react';
import { StyleSheet, View, Text, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/Feather';
import { colors, fonts } from '../theme';

// Stack Navigators
import HomeStack from './stacks/HomeStack';
import ScannerStack from './stacks/ScannerStack';
import InvoiceStack from './stacks/InvoiceStack';
import PaymentStack from './stacks/PaymentStack';
import SettingsStack from './stacks/SettingsStack';

const Tab = createBottomTabNavigator();

const MainTabNavigator = () => {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 16);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          switch (route.name) {
            case 'HomeTab':
              iconName = 'home';
              break;
            case 'ScanTab':
              iconName = 'maximize';
              break;
            case 'InvoicesTab':
              iconName = 'file-text';
              break;
            case 'PaymentsTab':
              iconName = 'credit-card';
              break;
            case 'SettingsTab':
              iconName = 'settings';
              break;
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
            case 'HomeTab':
              label = 'Home';
              break;
            case 'ScanTab':
              label = 'Scan';
              break;
            case 'InvoicesTab':
              label = 'Invoices';
              break;
            case 'PaymentsTab':
              label = 'Payments';
              break;
            case 'SettingsTab':
              label = 'Settings';
              break;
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
      <Tab.Screen
        name="HomeTab"
        component={HomeStack}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('HomeTab', { screen: 'HomeScreen' });
          },
        })}
      />
      <Tab.Screen
        name="ScanTab"
        component={ScannerStack}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('ScanTab', { screen: 'Scanner' });
          },
        })}
      />
      <Tab.Screen
        name="InvoicesTab"
        component={InvoiceStack}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('InvoicesTab', { screen: 'InvoiceList' });
          },
        })}
      />
      <Tab.Screen
        name="PaymentsTab"
        component={PaymentStack}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('PaymentsTab', { screen: 'PaymentSummary' });
          },
        })}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsStack}
        listeners={({ navigation }) => ({
          tabPress: () => {
            navigation.navigate('SettingsTab', { screen: 'Settings' });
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

export default MainTabNavigator;