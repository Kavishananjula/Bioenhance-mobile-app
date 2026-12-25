// src/screens/home/HomeScreen.js

import React, { useState, useEffect, useContext, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
  Platform,
  Dimensions,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import * as Progress from 'react-native-progress';
import { AuthContext } from '../../context/AuthContext';
import { reportDB } from '../../database/reportDB';
import { productDB } from '../../database/productDB';
import moment from 'moment';
import CustomCard from '../../components/common/CustomCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, getGreeting, calculatePercentage } from '../../utils/helpers';

const getProductIcon = (name) => {
  if (!name) return '🌿';
  if (name.includes('මිරිස්') && !name.includes('ගම්මිරිස්')) return '🌶️';
  if (name.includes('ගම්මිරිස්')) return '⚫';
  if (name.includes('තුනපහ')) return '🍛';
  if (name.includes('කහ කැබලි')) return '🪵';
  if (name.includes('කහ')) return '🌿';
  return '🌿';
};
const getProductEmoji = getProductIcon;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SPICE_NAMES = [
  'අමු තුනපහ',
  'බැදපු තුනපහ',
  'කළු කුඩු',
  'කෑලි මිරිස්',
  'අබ කුඩු',
  'ගම්මිරිස් කුඩු',
  'කොත්තමල්ලි කුඩු',
  'කහ කුඩු',
  'මිරිස් කුඩු',
  'කලු අබ',
];

const DEFAULT_PRODUCT_GROUPS = SPICE_NAMES.map((name, idx) => ({
  id: `grp-${idx + 1}`,
  name,
  batch_no: `BATCH-${name}-2026`,
  variants: [
    { label: '50g', sold: 0, total: 10, grams: 50 },
    { label: '100g', sold: 0, total: 10, grams: 100 },
    { label: '250g', sold: 0, total: 10, grams: 250 },
    { label: '500g', sold: 0, total: 10, grams: 500 },
    { label: '1kg', sold: 0, total: 10, grams: 1000 },
  ],
  restock_qty: 0,
  restock_gram: '100g',
  restock_product_name: name,
  restock_date: moment().format('YYYY-MM-DD'),
  damage_count: 0,
  damage_grams: 0,
}));

const mapProductGroups = (prods, damagedList = [], restockList = []) => {
  if (!prods || prods.length === 0) return DEFAULT_PRODUCT_GROUPS;

  const groupMap = {};
  SPICE_NAMES.forEach((name, idx) => {
    groupMap[name] = {
      id: `grp-${idx + 1}`,
      name,
      batch_no: `BATCH-${name}-2026`,
      variants: [],
      restock_qty: 0,
      restock_gram: '100g',
      restock_product_name: name,
      restock_date: moment().format('YYYY-MM-DD'),
      damage_count: 0,
      damage_grams: 0,
    };
  });

  prods.forEach((p) => {
    const pName = p.name || 'කහ කුඩු';
    if (!groupMap[pName]) {
      groupMap[pName] = {
        id: `grp-${p.id || pName}`,
        name: pName,
        batch_no: p.batch_no || `BATCH-${pName}-2026`,
        variants: [],
        restock_qty: 0,
        restock_gram: '100g',
        restock_product_name: pName,
        restock_date: moment().format('YYYY-MM-DD'),
        damage_count: 0,
        damage_grams: 0,
      };
    }
    const soldPkts = p.sold_count || 0;
    const totalPkts = p.stock_quantity !== undefined ? p.stock_quantity : 10;
    const gLabel =
      p.weight_grams >= 1000
        ? `${p.weight_grams / 1000}kg`
        : `${p.weight_grams || 100}g`;
    groupMap[pName].variants.push({
      label: gLabel,
      sold: soldPkts,
      total: totalPkts,
      grams: p.weight_grams || 100,
    });
  });

  // Sort each group's variants by weight in ascending order (50g, 100g, 250g, 500g, 1000g)
  Object.values(groupMap).forEach((g) => {
    if (g.variants.length > 0) {
      g.variants.sort((a, b) => (a.grams || 0) - (b.grams || 0));
    }
  });

  (damagedList || []).forEach((d) => {
    const targetGroup = Object.values(groupMap).find(
      (g) => g.name === d.product_name || (d.product_name && g.name.includes(d.product_name))
    );
    if (targetGroup) {
      targetGroup.damage_count += d.quantity || 0;
      targetGroup.damage_grams += (d.quantity || 0) * (d.weight_grams || 0);
    }
  });

  (restockList || []).forEach((r) => {
    const rName = r.product_name || r.p_name;
    const targetGroup = Object.values(groupMap).find(
      (g) => g.name === rName || (rName && g.name.includes(rName)) || (rName && rName.includes(g.name))
    );
    if (targetGroup) {
      targetGroup.restock_qty = r.quantity || 0;
      targetGroup.restock_product_name = targetGroup.name;
      const gGrams = r.weight_grams;
      targetGroup.restock_gram = gGrams
        ? (gGrams >= 1000 ? `${gGrams / 1000}kg` : `${gGrams}g`)
        : targetGroup.variants?.[0]?.label || '100g';
      targetGroup.restock_date = r.created_at
        ? r.created_at.split(' ')[0]
        : moment().format('YYYY-MM-DD');
    }
  });

  const res = Object.values(groupMap).filter((g) => g.variants.length > 0);
  return res.length > 0 ? res : DEFAULT_PRODUCT_GROUPS;
};

const DEFAULT_SUMMARY = {
  total_sales_lkr: 0,
  daily_target_lkr: 50000,
  total_invoices: 0,
  total_invoices_all: 0,
  total_packages_sold: 0,
  total_packages_all: 0,
  total_grams_sold: 0,
  due_amount: 0,
  total_cash_collected: 0,
  total_deposited: 0,
  total_receipts_submitted: 0,
};

const DEFAULT_BALANCE = {
  available_balance: 0,
};

const HomeScreen = ({ navigation }) => {
  const { user } = useContext(AuthContext);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dailySummary, setDailySummary] = useState(DEFAULT_SUMMARY);
  const [balance, setBalance] = useState(DEFAULT_BALANCE);
  const [productGroups, setProductGroups] = useState(DEFAULT_PRODUCT_GROUPS);
  const [selectedProductIndex, setSelectedProductIndex] = useState(0);
  const [damagedSummary, setDamagedSummary] = useState({ count: 0, grams: 0 });
  const [latestRestock, setLatestRestock] = useState({
    qty: 0,
    date: moment().format('YYYY-MM-DD'),
  });
  const [lastHandoverTime, setLastHandoverTime] = useState('No handover yet');
  const [lastSoldPackageTime, setLastSoldPackageTime] = useState('No sales yet');
  const [productSoldHistory, setProductSoldHistory] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [])
  );

  const fetchData = async () => {
    try {
      setLoading(true);

      const [summary, products, damagedItems, recentRestocks, soldHistory] = await Promise.all([
        (reportDB.getDailySummary ? reportDB.getDailySummary() : Promise.resolve(null)).catch((e) => {
          console.log('Daily summary fetch error:', e);
          return null;
        }),
        productDB.getAllProducts().catch(() => null),
        productDB.getDamagedItems(true).catch(() => []),
        productDB.getRecentRestocks(10).catch(() => []),
        (reportDB.getProductSoldDailyHistory ? reportDB.getProductSoldDailyHistory(30) : Promise.resolve([])).catch(() => []),
      ]);

      if (summary) setDailySummary(summary);
      setProductSoldHistory(soldHistory || []);

      const totalDmgCount = (damagedItems || []).reduce((acc, d) => acc + (d.quantity || 1), 0);
      const totalDmgGrams = (damagedItems || []).reduce(
        (acc, d) => acc + (d.quantity || 1) * (d.weight_grams || 0),
        0
      );
      setDamagedSummary({ count: totalDmgCount, grams: totalDmgGrams });

      if (recentRestocks && recentRestocks.length > 0) {
        setLatestRestock({
          qty: recentRestocks[0].quantity !== undefined ? recentRestocks[0].quantity : 0,
          date: recentRestocks[0].created_at
            ? recentRestocks[0].created_at.split(' ')[0]
            : moment().format('YYYY-MM-DD'),
        });
      } else {
        setLatestRestock({
          qty: 0,
          date: moment().format('YYYY-MM-DD'),
        });
      }

      if (products && products.length > 0) {
        const groups = mapProductGroups(products, damagedItems, recentRestocks);
        setProductGroups(groups);
      } else {
        setProductGroups(DEFAULT_PRODUCT_GROUPS);
      }

      setLastSoldPackageTime(
        summary?.total_invoices > 0
          ? moment().format('YYYY-MM-DD • hh:mm A')
          : 'No sales yet'
      );
    } catch (error) {
      console.log('Home fetch error:', error);
      setDailySummary(DEFAULT_SUMMARY);
      setProductGroups(DEFAULT_PRODUCT_GROUPS);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, []);

  const targetPercentage = dailySummary
    ? calculatePercentage(dailySummary.total_sales_lkr, dailySummary.daily_target_lkr)
    : 0;

  const totalPackagesCount = productGroups.reduce((acc, grp) => {
    return acc + grp.variants.reduce((vSum, v) => vSum + (v.total || 0), 0);
  }, 0);

  const todayPackagesSold = productGroups.reduce((acc, grp) => {
    return acc + grp.variants.reduce((vSum, v) => vSum + (v.sold || 0), 0);
  }, 0);

  const gramBreakdown = productGroups.flatMap((grp) =>
    grp.variants.map((v, idx) => ({
      id: `${grp.name}-${v.label}-${idx}`,
      label: `${grp.name} (${v.label})`,
      sold: v.sold,
      total: v.total,
    }))
  ).slice(0, 6);

  const currentGroup =
    productGroups[selectedProductIndex] ||
    productGroups[0] ||
    DEFAULT_PRODUCT_GROUPS[0];
  const totalDamagedCount =
    currentGroup.damage_count > 0 ? currentGroup.damage_count : damagedSummary.count;

  const insets = useSafeAreaInsets();
  const topPadding = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 20
  ) + spacing.md;

  if (loading) {
    return <LoadingSpinner fullScreen message="Loading dashboard..." />;
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1B5E20" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFFFFF' }}
            resizeMode="contain"
          />
          <View>
            <Text style={styles.greeting}>{getGreeting()} 👋</Text>
            <Text style={styles.userName}>{user?.full_name}</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.salesBadgeButton}
          onPress={() => navigation.navigate('Balance')}
          activeOpacity={0.8}>
          <Icon name="trending-up" size={15} color="#1E6F2B" />
          <Text style={styles.salesBadgeText}>
            Sales: {formatCurrency(dailySummary?.total_sales_lkr || 0)}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={styles.scrollContent}>

        {/* Products & Stock Section (3 Compartments / Boxes separated by Lines) */}
        <View style={styles.productSectionHeader}>
          <View>
            <Text style={styles.productSectionTitle}>නිෂ්පාදන සහ තොග (Products & Stock)</Text>
            <Text style={styles.productSectionSubtitle}>
              තොග විස්තර • Admin Restock • Damage Count
            </Text>
          </View>
        </View>

        {/* Product selector pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.productPillsRow}>
          {productGroups.map((p, idx) => (
            <TouchableOpacity
              key={p.name + idx}
              activeOpacity={0.8}
              onPress={() => setSelectedProductIndex(idx)}
              style={[
                styles.productPill,
                selectedProductIndex === idx && styles.productPillActive,
              ]}>
              <Text
                style={[
                  styles.productPillText,
                  selectedProductIndex === idx && styles.productPillTextActive,
                ]}>
                {getProductIcon(p.name)} {p.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* 3-Box Card divided by lines */}
        <View style={styles.threeBoxCard}>
          {/* Box 1: Product, Batch ID, and Weight Sold/Total */}
          <View style={styles.boxColumn1}>
            <Text style={styles.boxProductName} numberOfLines={1}>
              {currentGroup.name}
            </Text>
            <Text style={styles.boxBatchNo} numberOfLines={1}>
              {currentGroup.batch_no}
            </Text>

            <View style={styles.weightsList}>
              {currentGroup.variants.map((v, i) => (
                <View key={i} style={styles.weightItem}>
                  <Text style={styles.weightLabel}>{v.label}</Text>
                  <Text style={styles.weightRatio}>
                    {v.sold}/{v.total}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Vertical Divider Line 1 */}
          <View style={styles.verticalDivider} />

          {/* Box 2: Admin Restock with Product Name, Gram on top right, and Packet Count underneath */}
          <View style={styles.boxColumn2}>
            <Text style={styles.boxHeaderTitle}>Admin Restock</Text>

            <View style={styles.restockCompactRow}>
              <View style={styles.restockLeftCol}>
                <Text style={styles.restockProductName} numberOfLines={1}>
                  {currentGroup.restock_product_name || currentGroup.name}
                </Text>
                <Text style={styles.restockDateText} numberOfLines={1}>
                  {currentGroup.restock_date || latestRestock.date}
                </Text>
              </View>

              <View style={styles.restockRightCol}>
                <Text style={styles.restockGramText}>
                  {currentGroup.restock_gram || currentGroup.variants?.[0]?.label || '100g'}
                </Text>
                <Text style={styles.restockQtyText}>
                  +{currentGroup.restock_qty || 0} pkts
                </Text>
              </View>
            </View>
          </View>

          {/* Vertical Divider Line 2 */}
          <View style={styles.verticalDivider} />

          {/* Box 3: User Reported Damage Count */}
          <View style={styles.boxColumn3}>
            <Text style={styles.boxHeaderTitle}>Damage Count</Text>
            <View
              style={[
                styles.damageQtyBox,
                totalDamagedCount > 0 && styles.damageQtyBoxActive,
              ]}>
              <Icon
                name="alert-triangle"
                size={13}
                color={totalDamagedCount > 0 ? '#DC2626' : '#6B7280'}
              />
              <Text
                style={[
                  styles.damageQtyText,
                  totalDamagedCount > 0 && styles.damageQtyTextActive,
                ]}>
                {totalDamagedCount} pkts
              </Text>
            </View>
            <Text style={styles.damageSubText}>
              {currentGroup.damage_grams > 0
                ? `${currentGroup.damage_grams}g damaged`
                : totalDamagedCount > 0
                ? 'Reported in shop'
                : 'Zero damage'}
            </Text>
            <View
              style={[
                styles.damagePill,
                totalDamagedCount > 0 && styles.damagePillActive,
              ]}>
              <Text
                style={[
                  styles.damagePillText,
                  totalDamagedCount > 0 && styles.damagePillTextActive,
                ]}>
                {totalDamagedCount > 0 ? 'User Reported' : 'Clean'}
              </Text>
            </View>
          </View>
        </View>

        {/* Centered Packages Stats under 3 Boxes */}
        <View style={styles.packagesStatsContainer}>
          <View style={styles.packagesStatsRow}>
            {/* 1. Today Sold */}
            <View style={styles.packagesStatCol}>
              <Text style={styles.packagesStatLabel}>Today Sold</Text>
              <Text style={[styles.packagesStatValue, { color: '#DC2626', fontSize: 21, fontWeight: '900' }]}>
                {dailySummary?.total_packages_sold || 0}{' '}
                <Text style={[styles.packagesStatUnit, { color: '#DC2626', fontWeight: '700' }]}>pkts</Text>
              </Text>
            </View>

            <View style={styles.packagesStatDivider} />

            {/* 2. Total Sold */}
            <View style={styles.packagesStatCol}>
              <Text style={styles.packagesStatLabel}>Total Sold</Text>
              <Text style={[styles.packagesStatValue, { color: '#2563EB' }]}>
                {todayPackagesSold}{' '}
                <Text style={styles.packagesStatUnit}>pkts</Text>
              </Text>
            </View>

            <View style={styles.packagesStatDivider} />

            {/* 3. Total Packages */}
            <View style={styles.packagesStatCol}>
              <Text style={styles.packagesStatLabel}>Total Packages</Text>
              <Text style={[styles.packagesStatValue, { color: '#0F172A' }]}>
                {totalPackagesCount}{' '}
                <Text style={styles.packagesStatUnit}>pkts</Text>
              </Text>
            </View>
          </View>

          {/* 4. Last Sell Package Date & Time (Centered) */}
          <View style={styles.lastSellCenterBanner}>
            <Icon name="calendar" size={13} color="#D97706" style={{ marginRight: 6 }} />
            <Text style={styles.lastSellLabel}>Last Sell Package:</Text>
            <Text style={styles.lastSellDateText}>
              {lastSoldPackageTime || 'No sales yet'}
            </Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <ActionCard
            icon="maximize"
            label="Scan & Sell"
            color="#15803D"
            bgColor="#FFFFFF"
            borderColor="#E2E8F0"
            iconBgColor="#DCFCE7"
            onPress={() => {
              try {
                // If in AdminBillingStack, 'Scanner' screen is directly in the stack
                navigation.navigate('Scanner');
              } catch (_) {
                try {
                  navigation.navigate('ScanTab', { screen: 'Scanner' });
                } catch (e) {
                  console.warn('Navigation to Scanner failed', e);
                }
              }
            }}
          />
          <ActionCard
            icon="upload"
            label="Upload Receipt"
            color="#0284C7"
            bgColor="#FFFFFF"
            borderColor="#E2E8F0"
            iconBgColor="#E0F2FE"
            onPress={() => {
              if (user?.role === 'admin' || user?.role === 'super_admin') {
                navigation.navigate('ReceiptUpload');
              } else {
                try {
                  navigation.navigate('PaymentsTab', {
                    screen: 'ReceiptUpload',
                  });
                } catch (_) {
                  navigation.navigate('ReceiptUpload');
                }
              }
            }}
          />
          <ActionCard
            icon="bar-chart-2"
            label="My Reports"
            color="#7C3AED"
            bgColor="#FFFFFF"
            borderColor="#E2E8F0"
            iconBgColor="#EDE9FE"
            onPress={() => {
              if (user?.role === 'admin' || user?.role === 'super_admin') {
                try {
                  navigation.navigate('AdminHubTab', { screen: 'AdminReports' });
                } catch (_) {
                  navigation.navigate('WeeklyReport');
                }
              } else {
                try {
                  navigation.navigate('SettingsTab', {
                    screen: 'WeeklyReport',
                  });
                } catch (_) {
                  navigation.navigate('WeeklyReport');
                }
              }
            }}
          />
          <ActionCard
            icon="credit-card"
            label="Balance"
            color="#D97706"
            bgColor="#FFFFFF"
            borderColor="#E2E8F0"
            iconBgColor="#FEF3C7"
            onPress={() => navigation.navigate('Balance')}
          />
        </View>

        {/* Products Sold Table (Right under Quick Actions) */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Products Sold (විකිණූ භාණ්ඩ)</Text>
          <View style={styles.soldBadgeTotal}>
            <Text style={styles.soldBadgeTotalText}>
              {productSoldHistory.reduce((sum, item) => sum + (item.qty || 0), 0)} pkts
            </Text>
          </View>
        </View>

        <CustomCard style={styles.soldTableCard}>
          {/* Table Header Row */}
          <View style={styles.soldTableHeader}>
            <Text style={[styles.soldThText, styles.colName]}>Name</Text>
            <Text style={[styles.soldThText, styles.colDate]}>Date</Text>
            <Text style={[styles.soldThText, styles.colGrams]}>Grams</Text>
            <Text style={[styles.soldThText, styles.colQty]}>Pcs</Text>
          </View>

          {/* Table Body Rows */}
          {productSoldHistory.length === 0 ? (
            <View style={styles.emptyTableBox}>
              <Text style={styles.emptyTableText}>විකිණූ භාණ්ඩ වාර්තා වී නොමැත</Text>
            </View>
          ) : (
            productSoldHistory.map((item, idx) => {
              const isLast = idx === productSoldHistory.length - 1;
              return (
                <View
                  key={item.id || idx}
                  style={[
                    styles.soldTableRow,
                    isLast && styles.soldTableRowLast,
                    item.is_today && styles.soldTableRowToday,
                  ]}>
                  {/* Name */}
                  <View style={styles.colName}>
                    <Text style={styles.soldRowName} numberOfLines={1}>
                      {item.product_name}
                    </Text>
                  </View>

                  {/* Date (in front of grams) */}
                  <View style={styles.colDate}>
                    {item.is_today ? (
                      <View style={styles.todayBadge}>
                        <Text style={styles.todayBadgeText}>Today</Text>
                      </View>
                    ) : (
                      <Text style={styles.soldRowDate} numberOfLines={1}>
                        {item.sale_date}
                      </Text>
                    )}
                  </View>

                  {/* Grams */}
                  <View style={styles.colGrams}>
                    <View style={styles.gramsBadge}>
                      <Text style={styles.gramsBadgeText}>{item.weight_label}</Text>
                    </View>
                  </View>

                  {/* Pcs */}
                  <View style={styles.colQty}>
                    <Text style={styles.soldRowQty}>{item.qty} pcs</Text>
                  </View>
                </View>
              );
            })
          )}
        </CustomCard>

        {/* Payment Summary Card */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            if (user?.role === 'admin' || user?.role === 'super_admin') {
              try {
                navigation.navigate('AdminHubTab', { screen: 'AdminWallets' });
              } catch (_) {
                navigation.navigate('Balance');
              }
            } else {
              try {
                navigation.navigate('PaymentsTab', { screen: 'PaymentSummary' });
              } catch (_) {
                navigation.navigate('PaymentSummary');
              }
            }
          }}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Payment Summary (ගෙවීම් සාරාංශය)</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.primary }}>View All</Text>
              <Icon name="chevron-right" size={14} color={colors.primary} />
            </View>
          </View>
        </TouchableOpacity>

        <CustomCard>
          <View style={styles.paymentRow}>
            <View style={styles.paymentItem}>
              <Text style={styles.paymentLabel}>Cash Collected</Text>
              <Text style={[styles.paymentValue, { color: colors.success }]}>
                {formatCurrency(dailySummary?.total_cash_collected || 0)}
              </Text>
              <Text style={{ fontSize: 10, color: colors.textSecondary, marginTop: 2 }}>
                මුළු ලැබුණු මුදල
              </Text>
            </View>

            <View style={{ width: 1, backgroundColor: colors.borderLight, marginHorizontal: spacing.sm }} />

            <View style={styles.paymentItem}>
              <Text style={styles.paymentLabel}>CDM Deposited</Text>
              <Text style={[styles.paymentValue, { color: colors.info }]}>
                {formatCurrency(dailySummary?.total_deposited || 0)}
              </Text>
              <Text style={{ fontSize: 10, color: colors.textSecondary, marginTop: 2 }}>
                {dailySummary?.total_receipts_submitted || 0} Receipts
              </Text>
            </View>
          </View>

          <View style={styles.dueRow}>
            <View>
              <Text style={styles.dueLabel}>
                {dailySummary?.is_excess
                  ? 'Excess Deposited'
                  : 'Due Amount (CDM හිඟ මුදල)'}
              </Text>
              <Text style={{ fontSize: 10.5, color: colors.textSecondary, marginTop: 1 }}>
                {dailySummary?.is_excess
                  ? 'වැඩිපුර තැන්පත් කර ඇත'
                  : 'බැංකුවට දැමීමට ඉතිරි මුදල'}
              </Text>
            </View>
            <Text
              style={[
                styles.dueValue,
                {
                  color: dailySummary?.is_excess
                    ? '#2563EB'
                    : dailySummary?.due_amount > 0
                    ? colors.error
                    : colors.success,
                },
              ]}>
              {dailySummary?.is_excess
                ? `+${formatCurrency(dailySummary?.excess_amount || 0)}`
                : formatCurrency(dailySummary?.due_amount || 0)}
            </Text>
          </View>
        </CustomCard>

        {/* Invoices Summary Card */}
        <View style={[styles.summarySection, { marginTop: spacing.md }]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              if (user?.role === 'admin' || user?.role === 'super_admin') {
                navigation.navigate('AdminInvoices');
              } else {
                try {
                  navigation.navigate('InvoicesTab');
                } catch (_) {
                  navigation.navigate('InvoiceList');
                }
              }
            }}
            style={styles.summaryCard}>
            <View style={styles.summaryCardHeader}>
              <View style={styles.summaryTitleRow}>
                <View style={[styles.summaryIconBadge, { backgroundColor: '#EFF6FF' }]}>
                  <Icon name="file-text" size={18} color="#2563EB" />
                </View>
                <View>
                  <Text style={styles.summaryCardTitle}>Invoices Summary</Text>
                  <Text style={styles.summaryCardSubtitle}>Handover & generated invoices</Text>
                </View>
              </View>
              <Icon name="chevron-right" size={18} color="#9CA3AF" />
            </View>

            {/* Counts Row */}
            <View style={styles.summaryStatsRow}>
              <View style={styles.summaryStatItem}>
                <Text style={styles.summaryStatLabel}>Today's Invoices</Text>
                <Text style={[styles.summaryStatValue, { color: '#2563EB' }]}>
                  {dailySummary?.total_invoices || 0}{' '}
                  <Text style={styles.summaryStatUnit}>inv</Text>
                </Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryStatItem}>
                <Text style={styles.summaryStatLabel}>Total Invoices</Text>
                <Text style={styles.summaryStatValue}>
                  {dailySummary?.total_invoices_all || 0}{' '}
                  <Text style={styles.summaryStatUnit}>total</Text>
                </Text>
              </View>
            </View>

            {/* Handover Date & Time Pill */}
            <View style={styles.handoverBanner}>
              <View style={styles.bannerLeft}>
                <Icon name="clock" size={13} color="#4B5563" />
                <Text style={styles.bannerLabel}>Prev Handover:</Text>
                <Text style={styles.bannerValue}>
                  {lastHandoverTime || 'No handover yet'}
                </Text>
              </View>
              <View style={styles.statusPillSuccess}>
                <Text style={styles.statusPillSuccessText}>Handed Over</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
};

// Stat Card Component
const StatCard = ({ icon, label, value, color, bgColor, small = false }) => (
  <CustomCard style={styles.statCard}>
    <View style={[styles.statIcon, { backgroundColor: bgColor }]}>
      <Icon name={icon} size={18} color={color} />
    </View>
    <Text style={[styles.statValue, small && { fontSize: fonts.size.md }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </CustomCard>
);

// Action Card Component
const ActionCard = ({
  icon,
  label,
  color = colors.primary,
  bgColor = '#FFFFFF',
  borderColor = '#E2E8F0',
  iconBgColor = '#F0FDF4',
  textColor = '#0F172A',
  onPress,
}) => (
  <TouchableOpacity
    style={[
      styles.actionCard,
      bgColor && { backgroundColor: bgColor },
      borderColor && { borderColor: borderColor },
    ]}
    onPress={onPress}
    activeOpacity={0.75}>
    <View style={[styles.actionIcon, { backgroundColor: iconBgColor }]}>
      <Icon name={icon} size={22} color={color} />
    </View>
    <Text style={[styles.actionLabel, { color: textColor }]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.lg,
    backgroundColor: '#1E6F2B',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  greeting: {
    fontSize: fonts.size.md,
    color: '#E8F5E9',
    fontWeight: '500',
  },
  userName: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.bold,
    color: '#FFFFFF',
    marginTop: 2,
  },
  salesBadgeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: spacing.radius.full,
    borderWidth: 1.5,
    borderColor: '#FFE082',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  salesBadgeText: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.bold,
    color: '#1E6F2B',
    marginLeft: 6,
  },
  scrollContent: {
    padding: spacing.base,
  },
  productSectionHeader: {
    marginBottom: spacing.xs,
    marginTop: spacing.xs,
  },
  productSectionTitle: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  productSectionSubtitle: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  productPillsRow: {
    paddingVertical: 6,
    paddingHorizontal: 2,
    marginBottom: 6,
  },
  productPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 8,
  },
  productPillActive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#1E6F2B',
  },
  productPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  productPillTextActive: {
    color: '#1E6F2B',
    fontWeight: '800',
  },
  threeBoxCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 10,
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    marginBottom: 8,
  },
  boxColumn1: {
    flex: 1.05,
    paddingRight: 4,
  },
  boxColumn2: {
    flex: 1.3,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  boxColumn3: {
    flex: 0.85,
    paddingLeft: 4,
    alignItems: 'center',
  },
  verticalDivider: {
    width: 1.2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'stretch',
    marginVertical: 4,
  },
  boxHeaderTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
    marginBottom: 6,
  },
  boxProductName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  boxBatchNo: {
    fontSize: 9,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 8,
  },
  weightsList: {
    gap: 4,
  },
  weightItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 3,
  },
  weightLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0D9488',
  },
  weightRatio: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1E6F2B',
  },
  restockCompactRow: {
    width: '100%',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 5,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  restockLeftCol: {
    flex: 1,
    paddingRight: 4,
    justifyContent: 'center',
  },
  restockProductName: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#1E3A8A',
    marginBottom: 2,
  },
  restockDateText: {
    fontSize: 8.5,
    fontWeight: '600',
    color: '#64748B',
  },
  restockRightCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  restockGramText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0D9488',
    marginBottom: 1,
  },
  restockQtyText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  damageQtyBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 5,
    paddingHorizontal: 6,
    alignItems: 'center',
    marginBottom: 6,
    width: '100%',
  },
  damageQtyBoxActive: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  damageQtyText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    marginTop: 2,
    textAlign: 'center',
  },
  damageQtyTextActive: {
    color: '#DC2626',
  },
  damageSubText: {
    fontSize: 8.5,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 5,
  },
  damagePill: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  damagePillActive: {
    backgroundColor: '#FEE2E2',
  },
  damagePillText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#64748B',
  },
  damagePillTextActive: {
    color: '#B91C1C',
  },
  summarySection: {
    marginBottom: spacing.base,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radius.lg,
    padding: spacing.base,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    ...colors.cardShadow,
  },
  summaryCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  summaryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  summaryCardTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  summaryCardSubtitle: {
    fontSize: fonts.size.xs - 1,
    color: colors.textSecondary,
    marginTop: 1,
  },
  summaryStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: spacing.radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
  },
  summaryStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryStatLabel: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginBottom: 4,
    fontWeight: '500',
  },
  summaryStatValue: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.extraBold,
    color: colors.textPrimary,
  },
  summaryStatUnit: {
    fontSize: fonts.size.xs,
    fontWeight: 'normal',
    color: colors.textSecondary,
  },
  summaryDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E5E7EB',
  },
  handoverBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: spacing.radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  bannerLabel: {
    fontSize: fonts.size.xs,
    color: '#4B5563',
    fontWeight: '500',
    marginLeft: 6,
  },
  bannerValue: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: '#1F2937',
    marginLeft: 4,
  },
  statusPillSuccess: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: spacing.radius.full,
  },
  statusPillSuccessText: {
    fontSize: 10,
    fontWeight: fonts.weight.semiBold,
    color: '#065F46',
  },
  statusPillAmber: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: spacing.radius.full,
  },
  statusPillAmberText: {
    fontSize: 10,
    fontWeight: fonts.weight.semiBold,
    color: '#92400E',
  },
  packagesStatsContainer: {
    backgroundColor: '#AEDB9C',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#96C786',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  packagesStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingBottom: 8,
  },
  packagesStatCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  packagesStatLabel: {
    fontSize: 10.5,
    color: '#14532D',
    fontWeight: '700',
    marginBottom: 3,
    textAlign: 'center',
  },
  packagesStatValue: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  packagesStatUnit: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#166534',
  },
  packagesStatDivider: {
    width: 1.2,
    height: 28,
    backgroundColor: 'rgba(20, 83, 45, 0.2)',
    marginHorizontal: 4,
  },
  lastSellCenterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderWidth: 1,
    borderColor: '#96C786',
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 14,
    alignSelf: 'center',
    marginTop: 4,
  },
  lastSellLabel: {
    fontSize: 11,
    color: '#166534',
    fontWeight: '600',
    marginRight: 4,
  },
  lastSellDateText: {
    fontSize: 11,
    color: '#14532D',
    fontWeight: '800',
  },
  sectionTitle: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  actionCard: {
    width: '48%',
    height: 108,
    backgroundColor: '#FFFFFF',
    borderRadius: spacing.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  actionLabel: {
    fontSize: fonts.size.sm,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  paymentItem: {
    flex: 1,
  },
  paymentLabel: {
    fontSize: fonts.size.sm,
    color: colors.textSecondary,
  },
  paymentValue: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    marginTop: 2,
  },
  dueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  dueLabel: {
    fontSize: fonts.size.base,
    fontWeight: fonts.weight.medium,
    color: colors.textPrimary,
  },
  dueValue: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.bold,
    color: colors.error,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  soldBadgeTotal: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  soldBadgeTotalText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  soldTableCard: {
    padding: 0,
    overflow: 'hidden',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: spacing.base,
    backgroundColor: '#FFFFFF',
  },
  soldTableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    alignItems: 'center',
  },
  soldThText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
  },
  soldTableRow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  soldTableRowLast: {
    borderBottomWidth: 0,
  },
  soldTableRowToday: {
    backgroundColor: '#FAFAF9',
  },
  colName: {
    flex: 1.3,
    paddingRight: 4,
  },
  colDate: {
    flex: 1,
    paddingHorizontal: 2,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  colGrams: {
    flex: 0.85,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colQty: {
    flex: 0.85,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  soldRowName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  soldRowDate: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748B',
  },
  todayBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  todayBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
  gramsBadge: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  gramsBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D9488',
  },
  soldRowQty: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1E3A8A',
  },
  emptyTableBox: {
    padding: 16,
    alignItems: 'center',
  },
  emptyTableText: {
    fontSize: 12,
    color: '#94A3B8',
  },
});

export default HomeScreen;