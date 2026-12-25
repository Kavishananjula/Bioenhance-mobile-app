// src/context/AuthContext.js
// Offline-first auth using local SQLite database (authDB)

import React, { createContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authDB } from '../database/authDB';
import { STORAGE_KEYS } from '../utils/constants';
import Toast from 'react-native-toast-message';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // On mount: restore saved session from AsyncStorage
  useEffect(() => {
    checkLoginStatus();
  }, []);

  const checkLoginStatus = async () => {
    try {
      const fetchPromise = AsyncStorage.getItem(STORAGE_KEYS.USER_DATA);
      const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 800));
      const userData = await Promise.race([fetchPromise, timeoutPromise]);
      if (userData) {
        const parsed = JSON.parse(userData);
        setUser(parsed);
        setIsLoggedIn(true);
      }
    } catch (error) {
      console.log('Auth restore error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Login using local SQLite auth — no network required.
   * Returns { success: true } or { success: false, message }.
   */
  const login = async (employeeId, password) => {
    try {
      setIsLoading(true);

      if (!employeeId?.trim()) {
        return { success: false, message: 'Employee ID is required' };
      }
      if (!password) {
        return { success: false, message: 'Password is required' };
      }

      // Authenticate against local SQLite
      const userData = await authDB.login(employeeId.trim().toLowerCase(), password);

      // Persist session in AsyncStorage (no sensitive data)
      await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(userData));

      setUser(userData);
      setIsLoggedIn(true);

      Toast.show({
        type: 'success',
        text1: 'Welcome!',
        text2: `Logged in as ${userData.full_name}`,
        position: 'top',
      });

      return { success: true };
    } catch (error) {
      const message = error.message || 'Login failed';
      Toast.show({
        type: 'error',
        text1: 'Login Failed',
        text2: message,
        position: 'top',
      });
      return { success: false, message };
    } finally {
      setIsLoading(false);
    }
  };

  /** Logout — clears AsyncStorage session, no API call needed */
  const logout = async () => {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.USER_DATA,
      STORAGE_KEYS.CART_DATA,
    ]);
    setUser(null);
    setIsLoggedIn(false);

    Toast.show({
      type: 'info',
      text1: 'Logged Out',
      text2: 'You have been logged out',
      position: 'top',
    });
  };

  /** Update the in-memory and stored user data */
  const updateUser = useCallback(async (updatedData) => {
    const updatedUser = { ...user, ...updatedData };
    setUser(updatedUser);
    await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(updatedUser));
  }, [user]);

  /** Change password via local SQLite */
  const changePassword = async (currentPassword, newPassword) => {
    if (!user?.id) throw new Error('Not logged in');
    await authDB.changePassword(user.id, currentPassword, newPassword);
  };

  /** Check if current user has admin role */
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isLoggedIn,
        isAdmin,
        login,
        logout,
        updateUser,
        changePassword,
        checkLoginStatus,
      }}>
      {children}
    </AuthContext.Provider>
  );
};
