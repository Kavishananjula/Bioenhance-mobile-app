// App.js

import React, { useState, useEffect } from 'react';
import { StatusBar, LogBox, View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import AppNavigator from './src/navigation/AppNavigator';
import Toast from 'react-native-toast-message';
import { colors } from './src/theme';
import { initDatabase } from './src/database/db';

// Ignore specific harmless warnings
LogBox.ignoreLogs([
  'VirtualizedLists should never be nested',
  'Non-serializable values were found in the navigation state',
  'Sending `onAnimatedValueUpdate`',
]);

import { GestureHandlerRootView } from 'react-native-gesture-handler';

// Prevent native crashes / process termination on unhandled JS exceptions
if (global.ErrorUtils) {
  global.ErrorUtils.setGlobalHandler((error, isFatal) => {
    console.warn('⚠️ Intercepted Unhandled JS Error (process kept alive):', error?.message || error);
    // Note: Calling defaultHandler in release mode can kill the process; we intentionally keep it alive.
  });
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('App ErrorBoundary caught error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Application Error</Text>
          <Text style={styles.errorMessage}>
            {this.state.error?.message || String(this.state.error)}
          </Text>
          <Text style={styles.errorHint}>Please restart the app.</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const App = () => {
  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState(null);

  useEffect(() => {
    const setup = async () => {
      try {
        await initDatabase();
        setDbReady(true);
      } catch (err) {
        console.error('❌ DB init failed:', err);
        setDbError(err.message || 'Failed to initialize database');
      }
    };
    setup();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ErrorBoundary>
        <SafeAreaProvider>
          {dbError ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorIcon}>⚠️</Text>
              <Text style={styles.errorTitle}>Database Error</Text>
              <Text style={styles.errorMessage}>{dbError}</Text>
              <Text style={styles.errorHint}>Please restart the app.</Text>
            </View>
          ) : !dbReady ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingEmoji}>🌿</Text>
              <ActivityIndicator size="large" color="#1E6F2B" style={{ marginTop: 16 }} />
              <Text style={styles.loadingText}>Initializing BioEnhance...</Text>
            </View>
          ) : (
            <AuthProvider>
              <CartProvider>
                <StatusBar
                  barStyle="dark-content"
                  backgroundColor={colors.surface}
                />
                <AppNavigator />
                <View style={styles.toastWrapper} pointerEvents="box-none">
                  <Toast />
                </View>
              </CartProvider>
            </AuthProvider>
          )}
        </SafeAreaProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F9FBF9',
  },
  loadingEmoji: { fontSize: 56 },
  loadingText: { marginTop: 12, fontSize: 16, color: '#1E6F2B', fontWeight: '600' },
  errorContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFF', padding: 32,
  },
  errorIcon: { fontSize: 48 },
  errorTitle: { fontSize: 22, fontWeight: 'bold', color: '#DC2626', marginTop: 12 },
  errorMessage: { fontSize: 14, color: '#6B7280', textAlign: 'center', marginTop: 8 },
  errorHint: { fontSize: 13, color: '#9CA3AF', marginTop: 16 },
  toastWrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
});

export default App;