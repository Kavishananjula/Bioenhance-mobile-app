// src/screens/admin/AdminFirebaseScreen.js
// Firebase Cloud Sync & Configuration Management for Admin

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomButton from '../../components/common/CustomButton';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { colors, fonts, spacing } from '../../theme';
import { isFirebaseConfigured, firebaseConfig } from '../../config/firebase';
import {
  syncAllDataToCloud,
  pullProductsFromCloud,
  pullInvoicesFromCloud,
  pullAllFromCloud,
} from '../../services/firebaseSyncService';
import { getDB } from '../../database/db';
import Toast from 'react-native-toast-message';

const AdminFirebaseScreen = ({ navigation }) => {
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [pullingInvoices, setPullingInvoices] = useState(false);
  const [stats, setStats] = useState({ invoices: 0, products: 0, customers: 0 });

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    try {
      setConfigured(isFirebaseConfigured());
      const localDb = getDB();
      const [invRow, prodRow, custRow] = await Promise.all([
        localDb.getFirstAsync('SELECT COUNT(*) as count FROM invoices'),
        localDb.getFirstAsync('SELECT COUNT(*) as count FROM products'),
        localDb.getFirstAsync('SELECT COUNT(*) as count FROM customers'),
      ]);

      setStats({
        invoices: invRow?.count || 0,
        products: prodRow?.count || 0,
        customers: custRow?.count || 0,
      });
    } catch (e) {
      console.warn('Failed to load local stats:', e);
    } finally {
      setLoading(false);
    }
  };

  const handlePushAll = async () => {
    if (!configured) {
      Toast.show({
        type: 'info',
        text1: 'Firebase Keys Required',
        text2: 'Please add your Firebase project keys to .env file first.',
      });
      return;
    }

    try {
      setSyncing(true);
      Toast.show({
        type: 'info',
        text1: '☁️ Syncing...',
        text2: 'Pushing local SQLite data to Cloud Firestore',
      });

      const res = await syncAllDataToCloud();
      if (res.success) {
        Toast.show({
          type: 'success',
          text1: 'Sync Complete!',
          text2: res.message,
        });
        loadStatus();
      } else {
        Toast.show({
          type: 'error',
          text1: 'Sync Failed',
          text2: res.error || res.message,
        });
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message });
    } finally {
      setSyncing(false);
    }
  };

  const handlePullProducts = async () => {
    if (!configured) {
      Toast.show({
        type: 'info',
        text1: 'Firebase Keys Required',
        text2: 'Please add your Firebase project keys to .env file first.',
      });
      return;
    }

    try {
      setPulling(true);
      const res = await pullProductsFromCloud();
      if (res.success) {
        Toast.show({
          type: 'success',
          text1: 'Products Updated',
          text2: res.message,
        });
        loadStatus();
      } else {
        Toast.show({
          type: 'error',
          text1: 'Pull Failed',
          text2: res.error || res.message,
        });
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message });
    } finally {
      setPulling(false);
    }
  };

  const handlePullInvoices = async () => {
    if (!configured) {
      Toast.show({
        type: 'info',
        text1: 'Firebase Keys Required',
        text2: 'Please add your Firebase project keys to .env file first.',
      });
      return;
    }

    try {
      setPullingInvoices(true);
      Toast.show({
        type: 'info',
        text1: '☁️ Pulling Online Sales...',
        text2: 'Checking Firebase for user sales invoices',
      });
      const res = await pullInvoicesFromCloud();
      if (res.success) {
        Toast.show({
          type: 'success',
          text1: 'Sales Invoices Updated',
          text2: res.message,
        });
        await loadStatus();
      } else {
        Toast.show({
          type: 'error',
          text1: 'Sync Error',
          text2: res.error || res.message,
        });
      }
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Error', text2: err.message });
    } finally {
      setPullingInvoices(false);
    }
  };

  const handleFullTwoWaySync = async () => {
    if (!configured) {
      Toast.show({
        type: 'info',
        text1: 'Firebase Keys Required',
        text2: 'Please add your Firebase project keys to .env file first.',
      });
      return;
    }

    try {
      setSyncing(true);
      Toast.show({
        type: 'info',
        text1: '🔄 Two-Way Syncing...',
        text2: 'Pulling online data and syncing local changes',
      });
      const res = await pullAllFromCloud();
      await syncAllDataToCloud();
      Toast.show({
        type: 'success',
        text1: 'Two-Way Sync Complete',
        text2: res.message,
      });
      await loadStatus();
    } catch (err) {
      Toast.show({ type: 'error', text1: 'Sync Error', text2: err.message });
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen message="Checking Firebase connection..." />;
  }

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Firebase Cloud Sync"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status Banner */}
        <CustomCard
          style={[
            styles.statusCard,
            { borderLeftColor: configured ? colors.success : colors.warning },
          ]}>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusIconWrap,
                { backgroundColor: configured ? '#D1FAE5' : '#FEF3C7' },
              ]}>
              <Icon
                name={configured ? 'cloud' : 'cloud-off'}
                size={24}
                color={configured ? colors.success : colors.warning}
              />
            </View>
            <View style={styles.statusInfo}>
              <Text style={styles.statusTitle}>
                {configured ? 'Firebase Connected' : 'Firebase Standby'}
              </Text>
              <Text style={styles.statusSub}>
                {configured
                  ? `Project: ${firebaseConfig.projectId}`
                  : 'Add your Firebase API keys to .env file'}
              </Text>
            </View>
          </View>
        </CustomCard>

        {/* Local Data Stats */}
        <Text style={styles.sectionTitle}>Local Offline Data Ready to Sync</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{stats.invoices}</Text>
            <Text style={styles.statLabel}>Invoices</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{stats.products}</Text>
            <Text style={styles.statLabel}>Products</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{stats.customers}</Text>
            <Text style={styles.statLabel}>Customers</Text>
          </View>
        </View>

        {/* Sync Actions */}
        <Text style={styles.sectionTitle}>Cloud Synchronization Actions</Text>
        <CustomCard>
          <CustomButton
            title="Pull Online Sales & Invoices 📲"
            onPress={handlePullInvoices}
            icon="download"
            variant="primary"
            loading={pullingInvoices}
            style={styles.actionBtn}
          />

          <CustomButton
            title="Full Two-Way Sync (Cloud ↔ App) 🔄"
            onPress={handleFullTwoWaySync}
            icon="refresh-cw"
            variant="secondary"
            loading={syncing}
            style={styles.actionBtn}
          />

          <CustomButton
            title="Push All Data to Firebase ☁️"
            onPress={handlePushAll}
            icon="upload-cloud"
            variant="outline"
            loading={syncing}
            style={styles.actionBtn}
          />

          <CustomButton
            title="Pull Latest Products & Stock 📥"
            onPress={handlePullProducts}
            icon="download-cloud"
            variant="outline"
            loading={pulling}
            style={styles.actionBtn}
          />
        </CustomCard>

        {/* Step by Step Firebase Setup Guide */}
        <Text style={styles.sectionTitle}>Firebase Setup Guide (පියවරෙන් පියවර උපදෙස්)</Text>
        <CustomCard>
          <View style={styles.guideStep}>
            <Text style={styles.stepNum}>1.</Text>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Go to Firebase Console</Text>
              <Text style={styles.stepText}>
                Visit <Text style={styles.bold}>console.firebase.google.com</Text> and click "Add Project" (e.g. BioEnhance).
              </Text>
            </View>
          </View>

          <View style={styles.guideStep}>
            <Text style={styles.stepNum}>2.</Text>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Enable Firestore & Storage</Text>
              <Text style={styles.stepText}>
                In left menu, click <Text style={styles.bold}>Firestore Database</Text> &gt; Create Database. Then click <Text style={styles.bold}>Storage</Text> &gt; Get Started.
              </Text>
            </View>
          </View>

          <View style={styles.guideStep}>
            <Text style={styles.stepNum}>3.</Text>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Get Web Config Keys</Text>
              <Text style={styles.stepText}>
                Project Settings &gt; General &gt; Add app (&lt;/&gt; Web) &gt; Copy your config keys: apiKey, projectId, storageBucket, etc.
              </Text>
            </View>
          </View>

          <View style={styles.guideStep}>
            <Text style={styles.stepNum}>4.</Text>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Add to .env File</Text>
              <Text style={styles.stepText}>
                Paste the keys into your project's <Text style={styles.bold}>.env</Text> file. The app will automatically connect and sync!
              </Text>
            </View>
          </View>
        </CustomCard>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base, paddingBottom: spacing.xxxl * 2 },
  statusCard: { borderLeftWidth: 5, padding: spacing.md, marginBottom: spacing.md },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  statusInfo: { flex: 1 },
  statusTitle: { fontSize: fonts.size.md, fontWeight: fonts.weight.bold, color: colors.textPrimary },
  statusSub: { fontSize: fonts.size.xs, color: colors.textSecondary, marginTop: 2 },
  sectionTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: spacing.md },
  statBox: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  statNum: { fontSize: 22, fontWeight: fonts.weight.extraBold, color: colors.primary },
  statLabel: { fontSize: fonts.size.xs, color: colors.textSecondary, marginTop: 2 },
  actionBtn: { marginVertical: spacing.xs },
  guideStep: { flexDirection: 'row', marginBottom: spacing.md },
  stepNum: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
    marginRight: spacing.sm,
    width: 22,
  },
  stepContent: { flex: 1 },
  stepTitle: { fontSize: fonts.size.sm, fontWeight: fonts.weight.bold, color: colors.textPrimary },
  stepText: { fontSize: fonts.size.xs, color: colors.textSecondary, marginTop: 2, lineHeight: 18 },
  bold: { fontWeight: fonts.weight.bold, color: colors.textPrimary },
});

export default AdminFirebaseScreen;
