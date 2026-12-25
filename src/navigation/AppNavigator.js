// src/navigation/AppNavigator.js

import React, { useContext, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';

import SplashScreen from '../screens/splash/SplashScreen';
import AuthNavigator from './AuthNavigator';
import MainTabNavigator from './MainTabNavigator';
import AdminTabNavigator from './AdminTabNavigator';

const AppNavigator = () => {
  const { isLoggedIn, isLoading, isAdmin } = useContext(AuthContext);
  const [splashFinished, setSplashFinished] = useState(false);

  // Show splash screen on launch; when finished, mount NavigationContainer directly
  if (!splashFinished) {
    return <SplashScreen onFinish={() => setSplashFinished(true)} />;
  }

  return (
    <NavigationContainer>
      {isLoggedIn ? (isAdmin ? <AdminTabNavigator /> : <MainTabNavigator />) : <AuthNavigator />}
    </NavigationContainer>
  );
};

export default AppNavigator;