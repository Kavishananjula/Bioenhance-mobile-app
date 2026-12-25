// src/screens/admin/AddProductScreen.js
// Admin screen to add a new product or edit an existing one

import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from 'react-native';
import Icon from '@expo/vector-icons/Feather';
import { productDB } from '../../database/productDB';
import HeaderBar from '../../components/common/HeaderBar';
import CustomInput from '../../components/common/CustomInput';
import CustomButton from '../../components/common/CustomButton';
import CustomCard from '../../components/common/CustomCard';
import EmptyState from '../../components/common/EmptyState';
import { colors, fonts, spacing } from '../../theme';
import Toast from 'react-native-toast-message';

const MAIN_SPICES = [
  { key: 'coriander', nameSi: 'කොත්තමල්ලි', nameEn: 'Coriander seeds', defaultGrams: '500', ratioNote: 'කොටස් 10' },
  { key: 'cumin', nameSi: 'සූදුරු', nameEn: 'Cumin seeds', defaultGrams: '50', ratioNote: 'කොටස් 1' },
  { key: 'fennel', nameSi: 'මහදුරු', nameEn: 'Fennel seeds', defaultGrams: '50', ratioNote: 'කොටස් 1' },
];

const SECONDARY_SPICES = [
  { key: 'pepper', nameSi: 'ගම්මිරිස් ඇට', nameEn: 'Black pepper', defaultGrams: '25' },
  { key: 'mustard', nameSi: 'අබ ඇට', nameEn: 'Mustard seeds', defaultGrams: '15' },
  { key: 'fenugreek', nameSi: 'උළුහාල්', nameEn: 'Fenugreek seeds', defaultGrams: '10' },
  { key: 'cinnamon', nameSi: 'කුරුඳු පොතු', nameEn: 'Cinnamon sticks', defaultGrams: '20' },
  { key: 'cardamom', nameSi: 'එනසාල්', nameEn: 'Cardamom pods', defaultGrams: '10' },
  { key: 'cloves', nameSi: 'කරාබුනැටි', nameEn: 'Cloves', defaultGrams: '10' },
];

const PRESET_WEIGHTS = [50, 100, 250, 500, 1000];

const AddProductScreen = ({ route, navigation }) => {
  const { user: currentUser } = useContext(AuthContext);
  const existingProduct = route.params?.product || null;
  const isEditing = Boolean(existingProduct);

  const [name, setName] = useState(existingProduct?.name || '');
  const [weightGrams, setWeightGrams] = useState(
    existingProduct?.weight_grams ? String(existingProduct.weight_grams) : '100'
  );
  const [sellingPrice, setSellingPrice] = useState(
    existingProduct?.selling_price ? String(existingProduct.selling_price) : ''
  );
  const [costPrice, setCostPrice] = useState(
    existingProduct?.cost_price ? String(existingProduct.cost_price) : ''
  );
  const [stockQuantity, setStockQuantity] = useState(
    existingProduct?.stock_quantity !== undefined
      ? String(existingProduct.stock_quantity)
      : '50'
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    existingProduct?.low_stock_threshold
      ? String(existingProduct.low_stock_threshold)
      : '10'
  );
  const [qrCode, setQrCode] = useState(existingProduct?.qr_code || '');
  const [batchNo, setBatchNo] = useState(existingProduct?.batch_no || '');
  const [category, setCategory] = useState(
    existingProduct?.category || (existingProduct?.name ? existingProduct.name : 'කහ කුඩු')
  );
  const [description, setDescription] = useState(existingProduct?.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const [recipeIngredients, setRecipeIngredients] = useState({
    coriander: '500',
    cumin: '50',
    fennel: '50',
    pepper: '25',
    mustard: '15',
    fenugreek: '10',
    cinnamon: '20',
    cardamom: '10',
    cloves: '10',
  });

  const updateIngredientGrams = (key, val) => {
    setRecipeIngredients((prev) => ({
      ...prev,
      [key]: val,
    }));
  };

  const totalRecipeGrams = Object.values(recipeIngredients).reduce(
    (sum, val) => sum + (parseFloat(val) || 0),
    0
  );

  const isThunapaha =
    category === 'thunapaha' ||
    (category && category.includes('තුනපහ')) ||
    name.toLowerCase().includes('තුනපහ') ||
    name.toLowerCase().includes('thunapaha');

  useEffect(() => {
    // If adding a new product and no QR code, suggest one
    if (!isEditing && !qrCode) {
      handleAutoGenerateQR();
    }
  }, []);

  const handleAutoGenerateQR = (overrideName, overrideWeight) => {
    const prodName = (overrideName || name || 'කහ කුඩු').trim();
    const rawGram = (overrideWeight || weightGrams || '100').trim();
    const formattedWeight =
      parseInt(rawGram) >= 1000 ? `${parseInt(rawGram) / 1000}kg` : `${rawGram}g`;
    const rand = String(Math.floor(1 + Math.random() * 999)).padStart(3, '0');
    // Format requested: BIO-කහ කුඩු 100g-001
    const code = `BIO-${prodName} ${formattedWeight}-${rand}`;
    setQrCode(code);
    const year = new Date().getFullYear();
    setBatchNo(`BATCH-${prodName}-${formattedWeight}-${year}`);
  };

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Product name is required';
    if (!sellingPrice.trim() || isNaN(sellingPrice) || parseFloat(sellingPrice) <= 0) {
      errs.sellingPrice = 'Valid selling price in LKR is required';
    }
    if (!weightGrams.trim() || isNaN(weightGrams) || parseInt(weightGrams) <= 0) {
      errs.weightGrams = 'Valid weight in grams is required';
    }
    if (!isEditing && (!stockQuantity.trim() || isNaN(stockQuantity) || parseInt(stockQuantity) < 0)) {
      errs.stockQuantity = 'Valid stock quantity is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please check the required fields',
      });
      return;
    }

    try {
      setIsSubmitting(true);

      let finalDescription = description.trim();
      if (isThunapaha) {
        const recipeSummary = [
          `[තුනපහ කුඩු අමුද්‍රව්‍ය මිශ්‍රණය]:`,
          `• කොත්තමල්ලි: ${recipeIngredients.coriander || 0}g`,
          `• සූදුරු: ${recipeIngredients.cumin || 0}g`,
          `• මහදුරු: ${recipeIngredients.fennel || 0}g`,
          `• ගම්මිරිස් ඇට: ${recipeIngredients.pepper || 0}g`,
          `• අබ ඇට: ${recipeIngredients.mustard || 0}g`,
          `• උළුහාල්: ${recipeIngredients.fenugreek || 0}g`,
          `• කුරුඳු පොතු: ${recipeIngredients.cinnamon || 0}g`,
          `• එනසාල්: ${recipeIngredients.cardamom || 0}g`,
          `• කරාබුනැටි: ${recipeIngredients.cloves || 0}g`,
          `• මුළු මිශ්‍රණ බර: ${totalRecipeGrams}g`,
        ].join('\n');

        if (!finalDescription) {
          finalDescription = recipeSummary;
        } else if (!finalDescription.includes('[තුනපහ කුඩු අමුද්‍රව්‍ය මිශ්‍රණය]')) {
          finalDescription = `${finalDescription}\n\n${recipeSummary}`;
        }
      }

      if (isEditing) {
        await productDB.updateProduct(existingProduct.id, {
          name: name.trim(),
          description: finalDescription || null,
          weight_grams: parseInt(weightGrams),
          selling_price: parseFloat(sellingPrice),
          cost_price: parseFloat(costPrice || '0'),
          low_stock_threshold: parseInt(lowStockThreshold || '10'),
          qr_code: qrCode.trim() || null,
          batch_no: batchNo.trim() || null,
          category,
        });

        Toast.show({
          type: 'success',
          text1: 'Product Updated',
          text2: `${name} has been updated successfully`,
        });
      } else {
        await productDB.addProduct({
          name: name.trim(),
          description: finalDescription || null,
          weight_grams: parseInt(weightGrams),
          selling_price: parseFloat(sellingPrice),
          cost_price: parseFloat(costPrice || '0'),
          stock_quantity: parseInt(stockQuantity || '0'),
          low_stock_threshold: parseInt(lowStockThreshold || '10'),
          qr_code: qrCode.trim() || null,
          batch_no: batchNo.trim() || null,
          category,
        });

        Toast.show({
          type: 'success',
          text1: 'Product Added',
          text2: `${name} has been saved to offline storage`,
        });
      }

      navigation.goBack();
    } catch (error) {
      console.log('Save product error:', error);
      Toast.show({
        type: 'error',
        text1: 'Save Failed',
        text2: error.message || 'Could not save product',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (currentUser?.role !== 'admin' && currentUser?.role !== 'super_admin') {
    return (
      <View style={styles.container}>
        <HeaderBar title="Access Denied" showBack onBack={() => navigation.goBack()} />
        <EmptyState
          icon="lock"
          title="Admin Access Required"
          message="You do not have administrative permission to add or modify products."
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.container}>
        <HeaderBar
          title={isEditing ? 'Edit Product' : 'Add Item & QR'}
          subtitle="Inventory & QR Barcode Setup"
          showBack
          onBack={() => {
            if (navigation.canGoBack()) {
              navigation.goBack();
            } else {
              navigation.navigate('AdminHomeTab');
            }
          }}
        />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* Basic Info Card */}
          <CustomCard style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Basic Information</Text>

            <CustomInput
              label="Product Name (භාණ්ඩයේ නම) *"
              placeholder="උදා: කහ කුඩු"
              value={name}
              onChangeText={(text) => {
                setName(text);
                setCategory(text.trim() || 'General');
                if (errors.name) setErrors({ ...errors, name: null });
              }}
              error={errors.name}
              icon="package"
              autoCapitalize="none"
              autoCorrect={false}
            />

            {/* Quick Sinhala Name Suggestions */}
            <View style={styles.sinhalaSuggestionsRow}>
              {[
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
              ].map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.sinhalaChip,
                    name === item && styles.sinhalaChipActive,
                  ]}
                  onPress={() => {
                    setName(item);
                    setCategory(item);
                    if (!isEditing) {
                      handleAutoGenerateQR(item, weightGrams);
                    }
                    if (errors.name) setErrors({ ...errors, name: null });
                  }}>
                  <Text
                    style={[
                      styles.sinhalaChipText,
                      name === item && styles.sinhalaChipTextActive,
                    ]}>
                    + {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Category Display (Auto-set from selected Product Name above) */}
            <Text style={styles.fieldLabel}>Category (තෝරාගත් කාණ්ඩය)</Text>
            <View style={styles.selectedCategoryBadge}>
              <Icon name="tag" size={15} color="#1E6F2B" style={{ marginRight: 8 }} />
              <Text style={styles.selectedCategoryText}>
                {name.trim() || category || 'භාණ්ඩය තෝරන්න'}
              </Text>
            </View>

            {/* Thunapaha Recipe Formulation Box (Only when තුනපහ කුඩු is selected or typed) */}
            {isThunapaha && (
              <View style={styles.thunapahaBox}>
                <View style={styles.thunapahaHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.thunapahaTitle}>
                      🌿 තුනපහ කුඩු අමුද්‍රව්‍ය මිශ්‍රණ අනුපාතය
                    </Text>
                    <Text style={styles.thunapahaSubtitle}>
                      Thunapaha Recipe & Spice Proportion Formulation
                    </Text>
                  </View>
                  <View style={styles.ratioBadge}>
                    <Text style={styles.ratioBadgeText}>මූලික අනුපාතය 10:1:1</Text>
                  </View>
                </View>

                {/* Batch Presets */}
                <View style={styles.recipePresetsRow}>
                  <Text style={styles.presetLabel}>ක්ෂණික මිශ්‍රණ බර:</Text>
                  <TouchableOpacity
                    style={styles.presetBtn}
                    onPress={() => {
                      setRecipeIngredients({
                        coriander: '350',
                        cumin: '35',
                        fennel: '35',
                        pepper: '25',
                        mustard: '15',
                        fenugreek: '10',
                        cinnamon: '15',
                        cardamom: '8',
                        cloves: '7',
                      });
                    }}>
                    <Text style={styles.presetBtnText}>500g Batch</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.presetBtn}
                    onPress={() => {
                      setRecipeIngredients({
                        coriander: '700',
                        cumin: '70',
                        fennel: '70',
                        pepper: '45',
                        mustard: '25',
                        fenugreek: '20',
                        cinnamon: '35',
                        cardamom: '18',
                        cloves: '17',
                      });
                    }}>
                    <Text style={styles.presetBtnText}>1kg (1000g) Batch</Text>
                  </TouchableOpacity>
                </View>

                {/* Group 1: 3 Core Spices */}
                <View style={styles.recipeGroup}>
                  <View style={styles.recipeGroupHeader}>
                    <Text style={styles.recipeGroupTitle}>
                      1. මූලික කුළුබඩු 3 (ප්‍රධාන අමුද්‍රව්‍ය)
                    </Text>
                    <Text style={styles.recipeGroupDesc}>
                      කොත්තමල්ලි කොටස් 10කට, සූදුරු කොටස් 1ක් සහ මහදුරු කොටස් 1ක් (10:1:1 අනුපාතය)
                    </Text>
                  </View>

                  {MAIN_SPICES.map((spice) => (
                    <View key={spice.key} style={styles.ingredientRow}>
                      <View style={styles.ingredientInfo}>
                        <Text style={styles.ingredientNameSi}>{spice.nameSi}</Text>
                        <Text style={styles.ingredientNameEn}>
                          {spice.nameEn} • {spice.ratioNote}
                        </Text>
                      </View>
                      <View style={styles.gramInputWrap}>
                        <TextInput
                          style={styles.gramInput}
                          keyboardType="numeric"
                          placeholder="0"
                          value={recipeIngredients[spice.key]}
                          onChangeText={(val) => updateIngredientGrams(spice.key, val)}
                        />
                        <Text style={styles.gramSuffix}>g (ග්‍රෑම්)</Text>
                      </View>
                    </View>
                  ))}
                </View>

                {/* Group 2: Secondary Aromatic Spices */}
                <View style={[styles.recipeGroup, { marginTop: 12 }]}>
                  <View style={styles.recipeGroupHeader}>
                    <Text style={styles.recipeGroupTitle}>
                      2. සුවඳ සහ රසය වැඩි කිරීමට එකතු කරන අනෙකුත් ද්‍රව්‍ය
                    </Text>
                    <Text style={styles.recipeGroupDesc}>
                      සුවඳ සහ ගුණය වැඩි කිරීමට අවශ්‍ය පරිදි ග්‍රෑම් ප්‍රමාණය සකසන්න
                    </Text>
                  </View>

                  {SECONDARY_SPICES.map((spice) => (
                    <View key={spice.key} style={styles.ingredientRow}>
                      <View style={styles.ingredientInfo}>
                        <Text style={styles.ingredientNameSi}>{spice.nameSi}</Text>
                        <Text style={styles.ingredientNameEn}>{spice.nameEn}</Text>
                      </View>
                      <View style={styles.gramInputWrap}>
                        <TextInput
                          style={styles.gramInput}
                          keyboardType="numeric"
                          placeholder="0"
                          value={recipeIngredients[spice.key]}
                          onChangeText={(val) => updateIngredientGrams(spice.key, val)}
                        />
                        <Text style={styles.gramSuffix}>g (ග්‍රෑම්)</Text>
                      </View>
                    </View>
                  ))}
                </View>

                {/* Recipe Calculation & Total Summary */}
                <View style={styles.recipeTotalBar}>
                  <View>
                    <Text style={styles.recipeTotalLabel}>මුළු අමුද්‍රව්‍ය මිශ්‍රණ බර:</Text>
                    <Text style={styles.recipeTotalVal}>{totalRecipeGrams} g (ග්‍රෑම්)</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.applyWeightBtn}
                    onPress={() => {
                      setWeightGrams(String(Math.round(totalRecipeGrams)));
                      Toast.show({
                        type: 'success',
                        text1: 'Weight Updated',
                        text2: `Product weight set to ${Math.round(totalRecipeGrams)}g`,
                      });
                    }}>
                    <Text style={styles.applyWeightBtnText}>බර ලෙස යොදන්න ✓</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Weight Grams */}
            <CustomInput
              label="Weight in Grams *"
              placeholder="e.g. 100"
              value={weightGrams}
              onChangeText={(text) => {
                setWeightGrams(text);
                if (errors.weightGrams) setErrors({ ...errors, weightGrams: null });
              }}
              keyboardType="numeric"
              error={errors.weightGrams}
              icon="compass"
            />

            {/* Quick Weight Chips */}
            <View style={styles.weightChipsRow}>
              {PRESET_WEIGHTS.map((w) => (
                <TouchableOpacity
                  key={w}
                  style={[
                    styles.weightChip,
                    weightGrams === String(w) && styles.weightChipActive,
                  ]}
                  onPress={() => {
                    setWeightGrams(String(w));
                    if (!isEditing) {
                      handleAutoGenerateQR(name, String(w));
                    }
                  }}>
                  <Text
                    style={[
                      styles.weightChipText,
                      weightGrams === String(w) && styles.weightChipTextActive,
                    ]}>
                    {w >= 1000 ? `${w / 1000}kg` : `${w}g`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </CustomCard>

          {/* Pricing & Stock Card */}
          <CustomCard style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Pricing & Stock</Text>

            <View style={styles.twoColRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <CustomInput
                  label="Selling Price (Rs.) *"
                  placeholder="e.g. 450"
                  value={sellingPrice}
                  onChangeText={(text) => {
                    setSellingPrice(text);
                    if (errors.sellingPrice) setErrors({ ...errors, sellingPrice: null });
                  }}
                  keyboardType="numeric"
                  error={errors.sellingPrice}
                  prefixText="Rs."
                />
              </View>
              <View style={{ flex: 1, marginLeft: 8 }}>
                <CustomInput
                  label="Cost Price (Rs.)"
                  placeholder="e.g. 300"
                  value={costPrice}
                  onChangeText={setCostPrice}
                  keyboardType="numeric"
                  prefixText="Rs."
                />
              </View>
            </View>

            {!isEditing && (
              <CustomInput
                label="Initial Stock Quantity *"
                placeholder="e.g. 50"
                value={stockQuantity}
                onChangeText={(text) => {
                  setStockQuantity(text);
                  if (errors.stockQuantity) setErrors({ ...errors, stockQuantity: null });
                }}
                keyboardType="numeric"
                error={errors.stockQuantity}
                icon="layers"
              />
            )}

            <CustomInput
              label="Low Stock Alert Threshold"
              placeholder="e.g. 10"
              value={lowStockThreshold}
              onChangeText={setLowStockThreshold}
              keyboardType="numeric"
              icon="alert-triangle"
            />
          </CustomCard>

          {/* Identification (QR & Batch) */}
          <CustomCard style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionHeading}>QR Code & Batch</Text>
              <TouchableOpacity
                onPress={handleAutoGenerateQR}
                style={styles.autoGenBtn}>
                <Icon name="refresh-cw" size={12} color={colors.primary} />
                <Text style={styles.autoGenText}>Auto Generate</Text>
              </TouchableOpacity>
            </View>

            <CustomInput
              label="QR Code Value"
              placeholder="උදා: BIO-කහ කුඩු 100g-001"
              value={qrCode}
              onChangeText={setQrCode}
              icon="maximize"
            />

            <CustomInput
              label="Batch Number"
              placeholder="උදා: BATCH-කහ කුඩු-100g-2026"
              value={batchNo}
              onChangeText={setBatchNo}
              icon="hash"
            />
          </CustomCard>

          {/* Action Button */}
          <CustomButton
            title={isEditing ? 'Update Product' : 'Save Product'}
            onPress={handleSave}
            loading={isSubmitting}
            icon={isEditing ? 'check' : 'plus'}
            style={styles.submitBtn}
          />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing.xxl * 2,
  },
  sectionCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
  },
  sectionHeading: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  autoGenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: spacing.radius.full,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  autoGenText: {
    fontSize: fonts.size.xs,
    color: colors.primary,
    fontWeight: fonts.weight.semiBold,
    marginLeft: 4,
  },
  fieldLabel: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.medium,
    color: colors.textPrimary,
    marginBottom: 6,
    marginTop: 4,
  },
  categoriesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.md,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: spacing.radius.full,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryChipActive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#A7F3D0',
  },
  categoryChipText: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    fontWeight: fonts.weight.medium,
  },
  categoryChipTextActive: {
    color: '#065F46',
    fontWeight: fonts.weight.bold,
  },
  weightChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: -4,
    marginBottom: spacing.sm,
  },
  weightChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: spacing.radius.sm,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  weightChipActive: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  weightChipText: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    fontWeight: fonts.weight.semiBold,
  },
  weightChipTextActive: {
    color: '#B45309',
    fontWeight: fonts.weight.bold,
  },
  twoColRow: {
    flexDirection: 'row',
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
  sinhalaSuggestionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: -4,
    marginBottom: spacing.md,
  },
  sinhalaChip: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: spacing.radius.full,
    borderWidth: 1,
    borderColor: '#C8E6C9',
  },
  sinhalaChipActive: {
    backgroundColor: '#1E6F2B',
    borderColor: '#1E6F2B',
  },
  sinhalaChipText: {
    fontSize: fonts.size.xs,
    color: '#1E6F2B',
    fontWeight: fonts.weight.semiBold,
  },
  sinhalaChipTextActive: {
    color: '#FFFFFF',
    fontWeight: fonts.weight.bold,
  },
  selectedCategoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: spacing.radius.md,
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    marginBottom: spacing.md,
    alignSelf: 'flex-start',
  },
  selectedCategoryText: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: '#065F46',
  },
  thunapahaBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    padding: 14,
    marginBottom: spacing.md,
  },
  thunapahaHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 8,
  },
  thunapahaTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#14532D',
  },
  thunapahaSubtitle: {
    fontSize: 11,
    color: '#166534',
    marginTop: 2,
  },
  ratioBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  ratioBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  recipePresetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    backgroundColor: '#DCFCE7',
    padding: 8,
    borderRadius: 10,
  },
  presetLabel: {
    fontSize: 11,
    color: '#166534',
    fontWeight: '700',
  },
  presetBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  presetBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  recipeGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  recipeGroupHeader: {
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  recipeGroupTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
  },
  recipeGroupDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 15,
  },
  ingredientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  ingredientInfo: {
    flex: 1,
    paddingRight: 10,
  },
  ingredientNameSi: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  ingredientNameEn: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  gramInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  gramInput: {
    width: 55,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'right',
    padding: 0,
  },
  gramSuffix: {
    fontSize: 11,
    color: '#64748B',
    marginLeft: 4,
    fontWeight: '600',
  },
  recipeTotalBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: '#DCFCE7',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  recipeTotalLabel: {
    fontSize: 11,
    color: '#166534',
    fontWeight: '600',
  },
  recipeTotalVal: {
    fontSize: 16,
    fontWeight: '900',
    color: '#14532D',
    marginTop: 2,
  },
  applyWeightBtn: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  applyWeightBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
});

export default AddProductScreen;
