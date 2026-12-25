// src/screens/admin/BackupScreen.js
// Admin screen to view offline DB health, export database backup, and share

import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  Platform,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { backupDB } from '../../database/backupDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomCard from '../../components/common/CustomCard';
import CustomButton from '../../components/common/CustomButton';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import Toast from 'react-native-toast-message';

const BackupScreen = ({ navigation }) => {
  const { user: currentUser } = useContext(AuthContext);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [lastExport, setLastExport] = useState(null);
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [resettingData, setResettingData] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const data = await backupDB.getDatabaseStats();
      setStats(data);
    } catch (err) {
      console.log('Error fetching DB stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const res = await backupDB.exportBackup();
      setLastExport(res.fileName);
      Toast.show({
        type: 'success',
        text1: 'Backup Exported!',
        text2: `Saved as ${res.fileName}`,
      });
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Export Failed',
        text2: err.message || 'Could not export database',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleImportWebData = async () => {
    if (!importJsonText.trim()) {
      Toast.show({ type: 'error', text1: 'Validation Error', text2: 'Paste JSON data first' });
      return;
    }

    try {
      setIsImporting(true);
      const res = await backupDB.importWebData(importJsonText.trim());
      Toast.show({
        type: 'success',
        text1: 'Import Succeeded!',
        text2: `Successfully imported ${res.importedCount} records`,
      });
      setImportModalVisible(false);
      setImportJsonText('');
      await fetchStats();
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Import Failed',
        text2: err.message || 'Invalid JSON format',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleCleanSlateReset = () => {
    Alert.alert(
      '⚠️ Fresh Start / සම්පූර්ණ Reset',
      'සියලුම විකුණුම් (Sales Invoices), තැන්පතු රිසිට්පත් (CDM Receipts), ගෙවීම් සාරාංශ (Payment Summaries) සහ හානි වූ භාණ්ඩ (Damaged Items) 0 කර භාණ්ඩ 50 ම තොග 10 බැගින් Fresh Start එකකට සැකසීමට අවශ්‍යද?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'ඔව්, 0 කරන්න (Fresh Start)',
          style: 'destructive',
          onPress: async () => {
            try {
              setResettingData(true);
              await backupDB.cleanSlateReset();
              await fetchStats();
              Toast.show({
                type: 'success',
                text1: '✅ Fresh Start Done!',
                text2: 'සියලුම විකුණුම් හා තැන්පතු 0 කර තොග 10 බැගින් සකසන ලදී.',
              });
            } catch (err) {
              Toast.show({
                type: 'error',
                text1: 'Reset Failed',
                text2: err.message || 'දත්ත reset කිරීම අසාර්ථක විය',
              });
            } finally {
              setResettingData(false);
            }
          },
        },
      ]
    );
  };

  if (currentUser?.role !== 'admin' && currentUser?.role !== 'super_admin') {
    return (
      <View style={styles.container}>
        <HeaderBar title="Access Denied" showBack onBack={() => navigation.goBack()} />
        <EmptyState
          icon="lock"
          title="Admin Access Required"
          message="You do not have administrative permission to manage database backups."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <HeaderBar
        title="Backup & Data Recovery"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Offline Status Badge */}
        <CustomCard style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View style={styles.iconCircle}>
              <Icon name="database" size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.statusTitle}>Local SQLite Database</Text>
              <Text style={styles.statusSubtitle}>
                On-device persistent storage (`bioenhance.db`)
              </Text>
              <View style={styles.activePill}>
                <Text style={styles.activePillText}>● 100% Offline Active</Text>
              </View>
            </View>
          </View>
        </CustomCard>

        {/* Database Stats */}
        <Text style={styles.sectionTitle}>Current Database Contents</Text>
        {loading ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ margin: 20 }} />
        ) : (
          <CustomCard>
            <StatRow
              icon="package"
              label="Products Catalog"
              value={`${stats?.products || 0} items`}
              color={colors.primary}
            />
            <StatRow
              icon="file-text"
              label="Sales Invoices"
              value={`${stats?.invoices || 0} bills`}
              color="#2563EB"
            />
            <StatRow
              icon="users"
              label="Customer Records"
              value={`${stats?.customers || 0} customers`}
              color="#D97706"
            />
            <StatRow
              icon="layers"
              label="Stock Movements Audit Log"
              value={`${stats?.stock_movements || 0} logs`}
              color="#7C3AED"
            />
            <StatRow
              icon="upload"
              label="Bank Receipts Recorded"
              value={`${stats?.receipts || 0} receipts`}
              color="#059669"
              isLast
            />
          </CustomCard>
        )}

        {/* Export Action Card */}
        <Text style={styles.sectionTitle}>Data Backup & Export</Text>
        <CustomCard style={styles.actionCard}>
          <Text style={styles.actionDesc}>
            Export all invoices, inventory, stock adjustments, and customer records into a standard JSON backup file. You can save it to Google Drive, WhatsApp, Email, or an SD Card.
          </Text>

          {lastExport && (
            <View style={styles.lastExportRow}>
              <Icon name="check-circle" size={14} color={colors.success} />
              <Text style={styles.lastExportText}>Last: {lastExport}</Text>
            </View>
          )}

          <CustomButton
            title="Export & Share Backup"
            onPress={handleExport}
            loading={exporting}
            icon="share-2"
            style={{ marginTop: spacing.md }}
          />
        </CustomCard>

        {/* Web Data Migration Import Card */}
        <Text style={styles.sectionTitle}>Web Admin Data Migration</Text>
        <CustomCard style={styles.actionCard}>
          <Text style={styles.actionDesc}>
            Migrate existing products or customers from your web-based Admin Panel. Paste or input your exported JSON payload to save records directly into local SQLite.
          </Text>

          <CustomButton
            title="Import Web Admin Data (JSON)"
            variant="outline"
            onPress={() => setImportModalVisible(true)}
            icon="download"
            style={{ marginTop: spacing.md }}
          />
        </CustomCard>

        {/* Clean Slate Fresh Start Card (Danger Zone) */}
        <Text style={[styles.sectionTitle, { color: colors.error }]}>Full Fresh Start (සම්පූර්ණ Reset)</Text>
        <CustomCard style={[styles.actionCard, { borderColor: '#FECACA', backgroundColor: '#FEF2F2' }]}>
          <Text style={[styles.actionDesc, { color: '#991B1B' }]}>
            සියලුම පරීක්ෂණ විකුණුම් (Today Sold / Invoices), CDM තැන්පතු රිසිට්පත්, හිඟ මුදල් සහ ගෙවීම් සාරාංශ 0 කර භාණ්ඩ 50 ම තොග 10 බැගින් නැවුම් ආරම්භයකට සකසන්න.
          </Text>

          <CustomButton
            title="Reset All Sales to 0 (Fresh Start)"
            variant="danger"
            onPress={handleCleanSlateReset}
            loading={resettingData}
            icon="trash-2"
            style={{ marginTop: spacing.md, backgroundColor: '#DC2626' }}
          />
        </CustomCard>

        {/* Persistence & Recovery Tips */}
        <Text style={styles.sectionTitle}>Offline Persistence Guarantees</Text>
        <CustomCard style={styles.tipsCard}>
          <TipItem
            icon="shield"
            title="App Force-Close Safe"
            desc="Data is saved instantly in SQLite with WAL journal mode. Force-closing the app never loses completed sales."
          />
          <TipItem
            icon="smartphone"
            title="Phone Restart Safe"
            desc="The SQLite database is stored in internal persistent storage. Rebooting the device preserves all records."
          />
          <TipItem
            icon="wifi-off"
            title="Zero Network Dependency"
            desc="No remote API or server is contacted. The application functions flawlessly with Airplane mode turned ON."
          />
        </CustomCard>
      </ScrollView>

      {/* Web Data Import Modal */}
      <Modal
        visible={importModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setImportModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Icon name="download" size={20} color={colors.primary} />
              <Text style={styles.modalTitle}>Import Web Data</Text>
            </View>
            <Text style={styles.modalSubtitle}>
              Paste your Web Admin JSON data (array of products or customers, or full backup object):
            </Text>

            <TextInput
              style={styles.modalTextInput}
              placeholder='Paste JSON: { "products": [ ... ] }'
              placeholderTextColor={colors.textLight}
              value={importJsonText}
              onChangeText={setImportJsonText}
              multiline
              numberOfLines={8}
            />

            <View style={styles.modalButtonsRow}>
              <CustomButton
                title="Cancel"
                variant="outline"
                onPress={() => setImportModalVisible(false)}
                style={{ flex: 1, marginRight: 8 }}
              />
              <CustomButton
                title="Import Data"
                onPress={handleImportWebData}
                loading={isImporting}
                style={{ flex: 1, marginLeft: 8 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const StatRow = ({ icon, label, value, color, isLast = false }) => (
  <View style={[styles.statRow, !isLast && styles.statRowBorder]}>
    <View style={[styles.statIconBox, { backgroundColor: color + '15' }]}>
      <Icon name={icon} size={16} color={color} />
    </View>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
  </View>
);

const TipItem = ({ icon, title, desc }) => (
  <View style={styles.tipItem}>
    <View style={styles.tipIconBox}>
      <Icon name={icon} size={16} color={colors.primary} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.tipTitle}>{title}</Text>
      <Text style={styles.tipDesc}>{desc}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.base, paddingBottom: spacing.xxl * 2 },
  statusCard: { marginBottom: spacing.md, padding: spacing.md },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  statusTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  statusSubtitle: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  activePill: {
    backgroundColor: '#ECFDF5',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 6,
  },
  activePillText: {
    fontSize: 10,
    fontWeight: fonts.weight.bold,
    color: colors.success,
  },
  sectionTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  statRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  statIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  statLabel: {
    flex: 1,
    fontSize: fonts.size.sm,
    color: colors.textPrimary,
    fontWeight: fonts.weight.medium,
  },
  statValue: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
  },
  actionCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  actionDesc: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  lastExportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderRadius: spacing.radius.sm,
    marginTop: spacing.sm,
    gap: 6,
  },
  lastExportText: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
  },
  tipsCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  tipItem: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  tipIconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
    marginTop: 2,
  },
  tipTitle: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  tipDesc: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: spacing.radius.lg,
    padding: spacing.lg,
    maxHeight: '80%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  modalTextInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: spacing.radius.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: spacing.md,
    height: 140,
    textAlignVertical: 'top',
    fontSize: fonts.size.xs,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: colors.textPrimary,
  },
  modalButtonsRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
  },
});

export default BackupScreen;
