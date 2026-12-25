// src/screens/scanner/ScannerScreen.js

import React, { useState, useContext, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Vibration,
  Platform,
  StatusBar,
  Modal,
  ScrollView,
  TextInput,
  Dimensions,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { TouchableOpacity as GHTouchableOpacity } from 'react-native-gesture-handler';

import Icon from '@expo/vector-icons/Feather';
import { AuthContext } from '../../context/AuthContext';
import { CartContext } from '../../context/CartContext';
import { productDB } from '../../database/productDB';
import CustomButton from '../../components/common/CustomButton';
import { colors, fonts, spacing } from '../../theme';
import { formatCurrency, formatWeight } from '../../utils/helpers';
import Toast from 'react-native-toast-message';

const BARCODE_SETTINGS = { barcodeTypes: ['qr'] };

const ScannerScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { user: currentUser } = useContext(AuthContext);
  const { addToCart, getTotalItems, cartItems, getTotal } = useContext(CartContext);
  const [scannedProduct, setScannedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const lastScannedRef = useRef('');
  const scannedProductRef = useRef(null);
  const quantityRef = useRef(1);
  const cartItemsRef = useRef(cartItems);
  const isProcessingRef = useRef(false);
  const damageModalVisibleRef = useRef(false);
  const [permission, requestPermission] = useCameraPermissions();

  // Synchronous scan locks & cooldown timestamps to prevent rapid-fire multi-triggering
  const scanLockRef = useRef(false);
  const cooldownTimestampRef = useRef(0);
  const lastAutoScannedCodeRef = useRef('');
  const lastAutoScannedTimeRef = useRef(0);
  const laserAnim = useRef(new Animated.Value(0)).current;

  // Green tick / Success overlay animation state
  const [scanSuccessFeedback, setScanSuccessFeedback] = useState(null); // { name, weight, price, qty }
  const checkmarkScaleAnim = useRef(new Animated.Value(0)).current;
  const checkmarkOpacityAnim = useRef(new Animated.Value(0)).current;

  // Trigger smooth green checkmark pop animation in the center of the scan viewfinder
  const triggerSuccessTick = useCallback((info) => {
    setScanSuccessFeedback(info);
    checkmarkScaleAnim.setValue(0.3);
    checkmarkOpacityAnim.setValue(0);

    Animated.parallel([
      Animated.spring(checkmarkScaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(checkmarkOpacityAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Hold for 750ms so user clearly sees the tick and scanned item confirmation
      setTimeout(() => {
        Animated.timing(checkmarkOpacityAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }).start(() => {
          setScanSuccessFeedback(null);
        });
      }, 750);
    });
  }, [checkmarkScaleAnim, checkmarkOpacityAnim]);

  // Smooth oscillating scan laser animation
  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, {
          toValue: 210,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(laserAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [laserAnim]);

  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);

  useEffect(() => {
    scannedProductRef.current = scannedProduct;
  }, [scannedProduct]);

  useEffect(() => {
    quantityRef.current = quantity;
  }, [quantity]);

  useEffect(() => {
    isProcessingRef.current = isProcessing;
  }, [isProcessing]);

  // Damaged items reporting state
  const [damageModalVisible, setDamageModalVisible] = useState(false);
  const [allProducts, setAllProducts] = useState([]);
  const [selectedDamageProduct, setSelectedDamageProduct] = useState(null);
  const [selectedDamageName, setSelectedDamageName] = useState('කහ කුඩු');
  const [damageQty, setDamageQty] = useState('1');
  const [submittingDamage, setSubmittingDamage] = useState(false);

  useEffect(() => {
    damageModalVisibleRef.current = damageModalVisible;
  }, [damageModalVisible]);

  useEffect(() => {
    loadProductsForDamage();
  }, []);

  const loadProductsForDamage = async () => {
    try {
      const prods = await productDB.getAllProducts();
      setAllProducts(prods || []);
    } catch (_) {}
  };

  const openDamageModal = async (fromProduct = null) => {
    try {
      const prods = await productDB.getAllProducts();
      setAllProducts(prods || []);

      if (fromProduct) {
        const matched = (prods || []).find((p) => p.id === fromProduct.product_package_id);
        setSelectedDamageName(fromProduct.package_name || 'කහ කුඩු');
        setSelectedDamageProduct(matched || prods?.[0] || null);
      } else {
        const first = prods?.[0];
        setSelectedDamageName(first?.name || 'කහ කුඩු');
        setSelectedDamageProduct(first || null);
      }
      setDamageQty('1');
      damageModalVisibleRef.current = true;
      setDamageModalVisible(true);
    } catch (e) {
      console.log('Damage modal error:', e);
    }
  };

  const handleSelectDamageName = (name) => {
    setSelectedDamageName(name);
    const variants = allProducts.filter((p) => p.name === name);
    if (variants.length > 0) {
      const sameWeight = variants.find(
        (v) => v.weight_grams === selectedDamageProduct?.weight_grams
      );
      setSelectedDamageProduct(sameWeight || variants[0]);
    } else {
      setSelectedDamageProduct(null);
    }
  };

  const handleConfirmReportDamage = async () => {
    if (!selectedDamageProduct) {
      Toast.show({ type: 'error', text1: 'Please select a product' });
      return;
    }
    const qNum = parseInt(damageQty, 10);
    if (isNaN(qNum) || qNum <= 0) {
      Toast.show({ type: 'error', text1: 'Enter a valid damage quantity' });
      return;
    }

    try {
      setSubmittingDamage(true);
      await productDB.recordDamagedItem({
        product_id: selectedDamageProduct.id,
        quantity: qNum,
        reported_by: currentUser?.full_name || currentUser?.employee_id || 'Sales Rep',
        notes: `Reported by ${currentUser?.full_name || 'Sales Rep'} during sales`,
      });

      Toast.show({
        type: 'success',
        text1: 'Damaged Item Reported',
        text2: `${selectedDamageProduct.name} ${formatWeight(selectedDamageProduct.weight_grams)} (${qNum} pkts) sent to Admin`,
      });

      damageModalVisibleRef.current = false;
      setDamageModalVisible(false);
      scannedProductRef.current = null;
      setScannedProduct(null);
      scanLockRef.current = false;
      isProcessingRef.current = false;
      setIsProcessing(false);
      cooldownTimestampRef.current = Date.now() + 400;
    } catch (err) {
      Toast.show({
        type: 'error',
        text1: 'Failed to Report Damage',
        text2: err.message,
      });
    } finally {
      setSubmittingDamage(false);
    }
  };

  const handleQRScan = useCallback(
    async (scanResult) => {
      // 1. Instantly drop if screen unfocused, modal open, card showing, or scanning locked
      if (!isFocused) return;
      if (damageModalVisibleRef.current) return;
      if (scannedProductRef.current) return;
      if (scanLockRef.current) return;
      if (isProcessingRef.current) return;

      const { data, bounds, cornerPoints } = scanResult || {};

      // ─── STRICT VIEWFINDER BOUNDS & FULL QR CODE CHECK ────────────
      // 1. Ensure all 4 corner points of the QR code exist (full QR code visible)
      if (Array.isArray(cornerPoints) && cornerPoints.length > 0 && cornerPoints.length < 4) {
        return; // Only partial code visible, reject
      }

      // 2. Reject if the detected QR is too small/far away (partial fringe detection)
      if (bounds?.size) {
        const qrW = bounds.size.width || 0;
        const qrH = bounds.size.height || 0;
        // A genuine full QR scan in the 240px box will have at least 80-90px dimension
        if (qrW > 0 && qrH > 0 && (qrW < 80 || qrH < 80)) {
          return;
        }
      }

      // 3. Verify that the scanned QR code is strictly inside the center target box
      if (bounds?.origin) {
        const { width: winW, height: winH } = Dimensions.get('window');
        const boxSize = 240;
        const boxXMin = (winW - boxSize) / 2;
        const boxXMax = boxXMin + boxSize;

        // Viewfinder vertical position
        const boxYMin = (winH - boxSize) / 2 - 20;
        const boxYMax = boxYMin + boxSize;

        // Origin or center of the detected barcode in camera screen space
        const qrCenterX = bounds.origin.x + (bounds.size?.width || 0) / 2;
        const qrCenterY = bounds.origin.y + (bounds.size?.height || 0) / 2;

        // Strict boundary checking inside the green viewfinder box
        const tolerance = 15;
        if (
          qrCenterX < boxXMin + tolerance ||
          qrCenterX > boxXMax - tolerance ||
          qrCenterY < boxYMin + tolerance ||
          qrCenterY > boxYMax - tolerance
        ) {
          // The QR code is outside or only partially touching the edge - ignore it
          return;
        }
      }

      const qrValue = typeof data === 'string' ? data.trim() : String(data || '').trim();
      if (!qrValue) return;

      const now = Date.now();
      if (now < cooldownTimestampRef.current) return;

      // Ignore repeating frames of the exact same code that was just auto-added in the last 2.2s
      if (
        lastAutoScannedCodeRef.current === qrValue &&
        now - lastAutoScannedTimeRef.current < 2200
      ) {
        return;
      }

      // 2. Synchronous ref lock drops any duplicate camera frames immediately
      scanLockRef.current = true;
      isProcessingRef.current = true;
      setIsProcessing(true);

      try {
        const product = await productDB.getProductByQR(qrValue);

        if (!product || product.stock_quantity <= 0) {
          Toast.show({
            type: 'error',
            text1: 'Out of Stock',
            text2: `${product?.name || 'Item'} is currently out of stock`,
            position: 'top',
          });
          cooldownTimestampRef.current = Date.now() + 1500;
          scanLockRef.current = false;
          isProcessingRef.current = false;
          setIsProcessing(false);
          return;
        }

        const existingInCart = (cartItemsRef.current || []).find(
          (ci) => ci.product_package_id === product.id
        );

        const newProductObj = {
          product_package_id: product.id,
          package_name: product.name,
          weight_grams: product.weight_grams,
          selling_price: product.selling_price,
          qr_code_id: product.qr_code || qrValue,
          stock_quantity: product.stock_quantity,
          scanned_via_qr: true,
          existing_in_cart_qty: existingInCart ? existingInCart.quantity : 0,
        };

        if (existingInCart && existingInCart.quantity > 0) {
          // ================================================================
          // SAME ITEM SCANNED AGAIN:
          // Display the Add/Quantity panel with "Already in Cart" warning!
          // ================================================================
          try {
            Vibration.vibrate(100);
          } catch (_) {}

          scannedProductRef.current = newProductObj;
          setScannedProduct(newProductObj);
          quantityRef.current = 1;
          setQuantity(1);

          Toast.show({
            type: 'info',
            text1: '⚠️ Already in Cart!',
            text2: `${product.name} ${formatWeight(product.weight_grams)} දැනටමත් Cart එකේ ${existingInCart.quantity}ක් ඇත. තව එකතු කිරීමට Add ඔබන්න.`,
            position: 'top',
            visibilityTime: 2500,
          });
        } else {
          // ================================================================
          // DIFFERENT / NEW ITEM SCANNED:
          // AUTO-SCAN & AUTO-ADD directly to Cart! Fast barcode scanner gun flow!
          // ================================================================
          try {
            Vibration.vibrate(60);
          } catch (_) {}

          // Add to cart directly
          addToCart(newProductObj, 1);

          // Update cartItemsRef immediately to prevent race conditions
          cartItemsRef.current = [
            ...(cartItemsRef.current || []),
            { ...newProductObj, quantity: 1 },
          ];

          lastAutoScannedCodeRef.current = qrValue;
          lastAutoScannedTimeRef.current = Date.now();

          // Show the green checkmark inside the scan viewfinder
          triggerSuccessTick({
            name: product.name,
            weight: formatWeight(product.weight_grams),
            price: formatCurrency(product.selling_price),
            qty: 1,
          });

          Toast.show({
            type: 'success',
            text1: `✅ Added: ${product.name} ${formatWeight(product.weight_grams)}`,
            text2: `1 pkt • ${formatCurrency(product.selling_price)} Cart එකට එකතු විය`,
            position: 'top',
            visibilityTime: 1400,
          });

          // 1200ms cooldown so the tick is clearly visible and user is ready for next item
          cooldownTimestampRef.current = Date.now() + 1200;
          scanLockRef.current = false;
          isProcessingRef.current = false;
          setIsProcessing(false);
        }
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'QR Not Recognized',
          text2: error.message || 'QR code not found in product database',
          position: 'top',
        });
        cooldownTimestampRef.current = Date.now() + 1200;
        scanLockRef.current = false;
        isProcessingRef.current = false;
        setIsProcessing(false);
      } finally {
        isProcessingRef.current = false;
        setIsProcessing(false);
      }
    },
    [isFocused, addToCart]
  );

  const handleAddToCart = () => {
    const p = scannedProductRef.current || scannedProduct;
    const q = quantityRef.current || quantity;
    if (p && q > 0) {
      addToCart(p, q);
      scannedProductRef.current = null;
      setScannedProduct(null);
      quantityRef.current = 1;
      setQuantity(1);

      // Trigger center tick for manual add too
      triggerSuccessTick({
        name: p.package_name,
        weight: formatWeight(p.weight_grams),
        price: formatCurrency(p.selling_price * q),
        qty: q,
      });

      // Instantly reset scan lock so the next item scans seamlessly
      scanLockRef.current = false;
      isProcessingRef.current = false;
      setIsProcessing(false);
      lastAutoScannedCodeRef.current = p.qr_code_id || '';
      lastAutoScannedTimeRef.current = Date.now();
      cooldownTimestampRef.current = Date.now() + 1000;

      Toast.show({
        type: 'success',
        text1: 'Added to Cart',
        text2: `${p.package_name} (+${q} pkts)`,
        position: 'top',
        visibilityTime: 1200,
      });
    }
  };

  const handleCancelScan = () => {
    const p = scannedProductRef.current || scannedProduct;
    scannedProductRef.current = null;
    setScannedProduct(null);
    quantityRef.current = 1;
    setQuantity(1);
    scanLockRef.current = false;
    isProcessingRef.current = false;
    setIsProcessing(false);
    if (p) {
      lastAutoScannedCodeRef.current = p.qr_code_id || '';
      lastAutoScannedTimeRef.current = Date.now();
    }
    cooldownTimestampRef.current = Date.now() + 400;
  };

  const handleAddToCartAndCheckout = () => {
    const p = scannedProductRef.current || scannedProduct;
    const q = quantityRef.current || quantity;
    if (p && q > 0) {
      addToCart(p, q);
      scannedProductRef.current = null;
      setScannedProduct(null);
      quantityRef.current = 1;
      setQuantity(1);
      scanLockRef.current = false;
      isProcessingRef.current = false;
      setIsProcessing(false);
      cooldownTimestampRef.current = Date.now() + 500;
      handleGoToCart();
    }
  };

  const handleGoToCart = () => {
    // 1. First attempt to navigate directly in the current stack
    try {
      navigation.navigate('Cart');
      return;
    } catch (_) {}

    // 2. Fallbacks for various navigation hierarchy states
    try {
      if (typeof navigation?.push === 'function') {
        navigation.push('Cart');
        return;
      }
    } catch (_) {}

    try {
      navigation.navigate('BillingTab', { screen: 'Cart' });
      return;
    } catch (_) {}

    try {
      navigation.navigate('ScanTab', { screen: 'Cart' });
      return;
    } catch (_) {}

    try {
      navigation.navigate('CartScreen');
    } catch (e) {
      console.warn('Navigation to Cart error:', e);
    }
  };

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Icon name="camera-off" size={48} color={colors.textWhite} />
        <Text style={styles.permissionTitle}>Camera Permission Needed</Text>
        <Text style={styles.permissionText}>
          Allow camera access to scan QR codes in Expo Go.
        </Text>
        <CustomButton
          title="Grant Camera Access"
          onPress={requestPermission}
          icon="camera"
          style={styles.permissionButton}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* LAYER 1: Camera — completely isolated in a non-interactive parent */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {isFocused ? (
          <CameraView
            key="cam-active"
            barcodeScannerSettings={BARCODE_SETTINGS}
            onBarcodeScanned={handleQRScan}
            enableTorch={flashEnabled}
            facing="back"
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View style={StyleSheet.absoluteFill} />
        )}
      </View>

      {/* LAYER 2: All interactive UI — completely separate from camera's native surface */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">

        {/* Top Bar */}
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 16) + 8 }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              } else {
                navigation.navigate('HomeTab');
              }
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Icon name="arrow-left" size={22} color={colors.textWhite} />
          </TouchableOpacity>
          <Text style={styles.scanTitle}>Scan QR Code</Text>
          <View style={styles.topRightActions}>
            <TouchableOpacity
              style={styles.flashButton}
              onPress={() => setFlashEnabled(!flashEnabled)}>
              <Icon
                name={flashEnabled ? 'zap' : 'zap-off'}
                size={20}
                color={colors.textWhite}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Center QR Scan Viewfinder Frame */}
        <View
          style={[
            styles.scanAreaContainer,
            {
              top: Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44) + 65,
              bottom: scannedProduct ? 430 : 110,
            },
          ]}
          pointerEvents="none">
          <View style={[styles.scanFrame, (scannedProduct || scanSuccessFeedback) && styles.scanFramePaused]}>
            <View style={[styles.corner, styles.topLeft, scanSuccessFeedback && styles.cornerSuccess]} />
            <View style={[styles.corner, styles.topRight, scanSuccessFeedback && styles.cornerSuccess]} />
            <View style={[styles.corner, styles.bottomLeft, scanSuccessFeedback && styles.cornerSuccess]} />
            <View style={[styles.corner, styles.bottomRight, scanSuccessFeedback && styles.cornerSuccess]} />
            {!scannedProduct && !scanSuccessFeedback && (
              <Animated.View
                style={[
                  styles.scanLaserLine,
                  { transform: [{ translateY: laserAnim }] },
                ]}
              />
            )}
            <View style={styles.crosshairCenter} />

            {/* Center Animated Success Checkmark / Tick Overlay */}
            {scanSuccessFeedback && (
              <Animated.View
                style={[
                  styles.successOverlay,
                  {
                    opacity: checkmarkOpacityAnim,
                    transform: [{ scale: checkmarkScaleAnim }],
                  },
                ]}>
                <View style={styles.successCheckCircle}>
                  <Icon name="check" size={42} color="#FFFFFF" />
                </View>
                <Text style={styles.successOverlayTitle}>{scanSuccessFeedback.name}</Text>
                <Text style={styles.successOverlaySubtitle}>
                  {scanSuccessFeedback.weight} • +{scanSuccessFeedback.qty} Added
                </Text>
              </Animated.View>
            )}
          </View>
          <View style={styles.scanHintBadge}>
            <Icon
              name={scanSuccessFeedback ? 'check-circle' : scannedProduct ? 'check-circle' : 'maximize'}
              size={13}
              color={scanSuccessFeedback ? '#22C55E' : scannedProduct ? '#22C55E' : '#4ADE80'}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.scanHint}>
              {scanSuccessFeedback
                ? 'සාර්ථකව එකතු විය! ඊළඟ භාණ්ඩය යොමු කරන්න'
                : scannedProduct
                ? 'භාණ්ඩය තෝරාගෙන ඇත'
                : 'කොටුව මැදට QR කේතය යොමු කරන්න'}
            </Text>
          </View>
        </View>

        {/* Cart Badge - Top Right */}
        {getTotalItems() > 0 && (
          <TouchableOpacity
            style={[styles.cartBadge, { top: Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 16) + 70 }]}
            onPress={handleGoToCart}
            activeOpacity={0.7}
            hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}>
            <Icon name="shopping-cart" size={22} color={colors.textWhite} />
            <View style={styles.cartCount}>
              <Text style={styles.cartCountText}>{getTotalItems()}</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Scanned Product Panel */}
        {scannedProduct && (
          <View style={styles.productPanel}>
            {scannedProduct.existing_in_cart_qty > 0 && (
              <View style={styles.alreadyInCartCard}>
                <View style={styles.alreadyInCartHeader}>
                  <Icon name="alert-circle" size={16} color="#D97706" />
                  <Text style={styles.alreadyInCartTitle}>
                    දැනටමත් Cart එකේ {scannedProduct.existing_in_cart_qty} ක් ඇත!
                  </Text>
                </View>
                <Text style={styles.alreadyInCartSub}>
                  (Already in Cart: {scannedProduct.existing_in_cart_qty} pkts). කලින් එකට තව ප්‍රමාණයක් එකතු කිරීමට අවශ්‍ය අමතර ගණන පහතින් තෝරන්න:
                </Text>
              </View>
            )}
            <View style={styles.productInfo}>
              <View style={styles.productIcon}>
                <Text style={{ fontSize: 24 }}>🌿</Text>
              </View>
              <View style={styles.productDetails}>
                <Text style={styles.productName}>{scannedProduct.package_name}</Text>
                <Text style={styles.productWeight}>
                  {formatWeight(scannedProduct.weight_grams)}
                </Text>
                <Text style={styles.productPrice}>
                  {formatCurrency(scannedProduct.selling_price)}
                </Text>
              </View>
            </View>
            <View style={styles.quantitySection}>
              <Text style={styles.quantityLabel}>
                {scannedProduct.existing_in_cart_qty > 0 ? 'Add More (තව ප්‍රමාණය):' : 'Quantity:'}
              </Text>
              <View style={styles.quantitySelector}>
                <TouchableOpacity
                  style={styles.qtyButton}
                  onPress={() => quantity > 1 && setQuantity(quantity - 1)}>
                  <Icon name="minus" size={18} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.qtyText}>
                  {scannedProduct.existing_in_cart_qty > 0 ? `+${quantity}` : quantity}
                </Text>
                <TouchableOpacity
                  style={styles.qtyButton}
                  onPress={() => setQuantity(quantity + 1)}>
                  <Icon name="plus" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.itemTotal}>
                {formatCurrency(scannedProduct.selling_price * quantity)}
              </Text>
            </View>
            <View style={styles.actionButtons}>
              <CustomButton
                title={`+ Add (${quantity})`}
                onPress={handleAddToCart}
                size="sm"
                icon="plus"
                style={styles.actionBtnSmall}
                textStyle={styles.actionBtnTextSmall}
              />
              <CustomButton
                title="Checkout"
                onPress={handleAddToCartAndCheckout}
                variant="secondary"
                size="sm"
                icon="arrow-right"
                style={styles.actionBtnSmall}
                textStyle={styles.actionBtnTextSmall}
              />
              <CustomButton
                title="Cancel"
                onPress={handleCancelScan}
                variant="outline"
                size="sm"
                style={styles.actionBtnSmallCancel}
                textStyle={styles.actionBtnTextSmall}
              />
            </View>
            <TouchableOpacity
              style={styles.reportDamagedLink}
              onPress={() => openDamageModal(scannedProduct)}>
              <Icon name="alert-triangle" size={14} color="#DC2626" style={{ marginRight: 6 }} />
              <Text style={styles.reportDamagedLinkText}>
                Mark this package as Damaged (හානි වූවක් ලෙස වාර්තා කරන්න)
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Go to Cart / Checkout Bar */}
        {!scannedProduct && getTotalItems() > 0 && (
          <TouchableOpacity
            style={styles.goToCartFloatingBtn}
            onPress={handleGoToCart}
            activeOpacity={0.85}>
            <View style={styles.cartBtnBadgeCircle}>
              <Text style={styles.cartBtnBadgeText}>{getTotalItems()}</Text>
            </View>
            <View style={styles.goToCartBtnTextCol}>
              <Text style={styles.goToCartBtnTitle} numberOfLines={1}>
                Proceed to Cart / Checkout
              </Text>
              <Text style={styles.goToCartBtnSubtitle} numberOfLines={1}>
                {getTotalItems()} pkts • {formatCurrency(getTotal())}
              </Text>
            </View>
            <Icon name="chevron-right" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        )}

      </View>{/* END LAYER 2 */}

      {/* Report Damage Modal */}
      <Modal
        visible={damageModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDamageModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.damageModalContent}>
            <View style={styles.damageModalHeader}>
              <View style={styles.damageModalHeaderLeft}>
                <View style={styles.damageModalIconCircle}>
                  <Icon name="alert-triangle" size={18} color="#DC2626" />
                </View>
                <View>
                  <Text style={styles.damageModalTitle}>Report Damaged Item</Text>
                  <Text style={styles.damageModalSubtitle}>හානි වූ භාණ්ඩ Admin වෙත වාර්තා කිරීම</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setDamageModalVisible(false)}>
                <Icon name="x" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Step 1: Select Product Name */}
              <Text style={styles.modalFieldLabel}>1. Select Product (භාණ්ඩය තෝරන්න):</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modalChipsRow}>
                {['කහ කුඩු', 'කහ කැබලි', 'ගම්මිරිස් කුඩු', 'මිරිස් කුඩු', 'තුනපහ කුඩු'].map((name) => {
                  const isSelected = selectedDamageName === name;
                  return (
                    <TouchableOpacity
                      key={name}
                      style={[styles.modalNameChip, isSelected && styles.modalNameChipSelected]}
                      onPress={() => handleSelectDamageName(name)}>
                      <Text style={[styles.modalNameChipText, isSelected && styles.modalNameChipTextSelected]}>
                        {name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Step 2: Select Weight / Size */}
              <Text style={styles.modalFieldLabel}>2. Select Weight (බර ප්‍රමාණය තෝරන්න):</Text>
              <View style={styles.modalWeightRow}>
                {allProducts
                  .filter((p) => p.name === selectedDamageName)
                  .map((variant) => {
                    const isSelected = selectedDamageProduct?.id === variant.id;
                    return (
                      <TouchableOpacity
                        key={variant.id}
                        style={[styles.modalWeightChip, isSelected && styles.modalWeightChipSelected]}
                        onPress={() => setSelectedDamageProduct(variant)}>
                        <Text style={[styles.modalWeightChipText, isSelected && styles.modalWeightChipTextSelected]}>
                          {formatWeight(variant.weight_grams)}
                        </Text>
                        <Text style={styles.modalWeightStockText}>
                          ({variant.stock_quantity} in stock)
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </View>

              {/* Step 3: Damaged Quantity */}
              <Text style={styles.modalFieldLabel}>3. Damaged Quantity (හානි වූ පැකට් ගණන):</Text>
              <View style={styles.modalQtyRow}>
                <TouchableOpacity
                  style={styles.modalQtyBtn}
                  onPress={() => {
                    const cur = parseInt(damageQty || '0', 10);
                    if (cur > 1) setDamageQty(String(cur - 1));
                  }}>
                  <Icon name="minus" size={18} color={colors.textPrimary} />
                </TouchableOpacity>
                <TextInput
                  style={styles.modalQtyInput}
                  keyboardType="numeric"
                  value={damageQty}
                  onChangeText={setDamageQty}
                />
                <TouchableOpacity
                  style={styles.modalQtyBtn}
                  onPress={() => {
                    const cur = parseInt(damageQty || '0', 10);
                    setDamageQty(String(cur + 1));
                  }}>
                  <Icon name="plus" size={18} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              {/* Target QR Confirmation */}
              {selectedDamageProduct && (
                <View style={styles.modalQRBadge}>
                  <Icon name="maximize" size={12} color="#1D4ED8" style={{ marginRight: 6 }} />
                  <Text style={styles.modalQRText}>
                    QR Code: {selectedDamageProduct.qr_code || 'None'}
                  </Text>
                </View>
              )}

              {/* Submit Button */}
              <TouchableOpacity
                style={styles.submitDamageBtn}
                onPress={handleConfirmReportDamage}
                disabled={submittingDamage}>
                <Icon name="alert-triangle" size={16} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.submitDamageBtnText}>
                  {submittingDamage ? 'Submitting...' : 'Confirm & Report Damaged (-)'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'column',
    justifyContent: 'flex-start',
    zIndex: 10,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: spacing.base,
    paddingBottom: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  scanAreaContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 15,
  },
  scanTitle: {
    color: colors.textWhite,
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.bold,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  flashButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartTopBarBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
    position: 'relative',
  },
  cartTopBarBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cartTopBarBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: fonts.weight.bold,
  },
  scanFrame: {
    width: 240,
    height: 240,
    position: 'relative',
    borderWidth: 1.5,
    borderColor: 'rgba(34, 197, 94, 0.4)',
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    overflow: 'hidden',
  },
  scanFramePaused: {
    borderColor: 'rgba(156, 163, 175, 0.3)',
    opacity: 0.35,
  },
  crosshairCenter: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 12,
    height: 12,
    marginLeft: -6,
    marginTop: -6,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(34, 197, 94, 0.5)',
  },
  scanLaserLine: {
    height: 2.5,
    backgroundColor: '#22C55E',
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 4,
    borderRadius: 2,
    marginHorizontal: 12,
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: '#22C55E',
  },
  cornerSuccess: {
    borderColor: '#10B981',
    borderWidth: 4,
  },
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(5, 46, 22, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingHorizontal: 12,
    zIndex: 25,
  },
  successCheckCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 8,
  },
  successOverlayTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 2,
  },
  successOverlaySubtitle: {
    color: '#A7F3D0',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  topLeft: {
    top: -2,
    left: -2,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 16,
  },
  topRight: {
    top: -2,
    right: -2,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 16,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 16,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 16,
  },
  scanHintBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  scanHint: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: spacing.xxl,
    right: spacing.base,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99999,
    elevation: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  cartCount: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartCountText: {
    color: colors.textWhite,
    fontSize: 10,
    fontWeight: fonts.weight.bold,
  },
  productPanel: {
    position: 'absolute',
    bottom: Platform.OS === 'android' ? 82 : 96,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: spacing.radius.xl,
    borderTopRightRadius: spacing.radius.xl,
    padding: spacing.lg,
    paddingBottom: Platform.OS === 'android' ? spacing.md : spacing.lg,
    zIndex: 99999,
    elevation: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  goToCartFloatingBtn: {
    position: 'absolute',
    bottom: Platform.OS === 'android' ? 88 : 100,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15803D',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#4ADE80',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 50,
    zIndex: 99999,
  },
  goToCartBtnTextCol: {
    flex: 1,
    marginHorizontal: 10,
  },
  cartBtnBadgeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFD54F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBtnBadgeText: {
    color: '#1B5E20',
    fontSize: 14,
    fontWeight: '800',
  },
  goToCartBtnTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  goToCartBtnSubtitle: {
    color: '#D1FAE5',
    fontSize: 11.5,
    fontWeight: '500',
  },
  alreadyInCartCard: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    borderRadius: spacing.radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  alreadyInCartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  alreadyInCartTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: '#92400E',
    marginLeft: 6,
  },
  alreadyInCartSub: {
    fontSize: fonts.size.xs,
    color: '#78350F',
    lineHeight: 16,
  },
  productInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.base,
  },
  productIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: colors.primaryLightest,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  productWeight: {
    fontSize: fonts.size.md,
    color: colors.textSecondary,
    marginTop: 2,
  },
  productPrice: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
    marginTop: 2,
  },
  quantitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.base,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.borderLight,
  },
  quantityLabel: {
    fontSize: fonts.size.base,
    color: colors.textSecondary,
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLightest,
    borderRadius: spacing.radius.md,
    padding: 4,
  },
  qtyButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontSize: fonts.size.xl,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginHorizontal: spacing.base,
  },
  itemTotal: {
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.primary,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '94%',
    alignSelf: 'center',
    marginTop: 4,
  },
  actionBtnSmall: {
    flex: 1,
    height: 38,
    paddingVertical: 0,
    paddingHorizontal: 6,
    marginRight: 6,
    borderRadius: 10,
    justifyContent: 'center',
  },
  actionBtnSmallCancel: {
    flex: 0.8,
    height: 38,
    paddingVertical: 0,
    paddingHorizontal: 6,
    borderRadius: 10,
    justifyContent: 'center',
  },
  actionBtnTextSmall: {
    fontSize: 12.5,
    fontWeight: '700',
  },

  // Damage Top Actions & Links
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  damageTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  damageTopBtnText: {
    fontSize: fonts.size.xs,
    fontWeight: fonts.weight.bold,
    color: '#FFFFFF',
  },
  reportDamagedLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    paddingVertical: 8,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  reportDamagedLinkText: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.bold,
    color: '#DC2626',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  damageModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.base,
    maxHeight: '88%',
  },
  damageModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  damageModalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  damageModalIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  damageModalTitle: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: '#991B1B',
  },
  damageModalSubtitle: {
    fontSize: fonts.size.xs,
    color: colors.textSecondary,
    marginTop: 1,
  },
  modalFieldLabel: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginTop: spacing.sm,
    marginBottom: 6,
  },
  modalChipsRow: {
    marginBottom: spacing.sm,
  },
  modalNameChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modalNameChipSelected: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  modalNameChipText: {
    fontSize: fonts.size.xs + 1,
    fontWeight: fonts.weight.semibold,
    color: colors.textPrimary,
  },
  modalNameChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: fonts.weight.bold,
  },
  modalWeightRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.sm,
  },
  modalWeightChip: {
    flex: 1,
    minWidth: 130,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  modalWeightChipSelected: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  modalWeightChipText: {
    fontSize: fonts.size.sm,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
  },
  modalWeightChipTextSelected: {
    color: '#991B1B',
  },
  modalWeightStockText: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  modalQtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalQtyBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modalQtyInput: {
    flex: 1,
    height: 44,
    textAlign: 'center',
    fontSize: fonts.size.lg,
    fontWeight: fonts.weight.bold,
    color: colors.textPrimary,
    marginHorizontal: 10,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  modalQRBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: spacing.md,
  },
  modalQRText: {
    fontSize: fonts.size.xs,
    color: '#1D4ED8',
    fontWeight: fonts.weight.bold,
  },
  submitDamageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: spacing.base,
  },
  submitDamageBtnText: {
    fontSize: fonts.size.md,
    fontWeight: fonts.weight.bold,
    color: '#FFFFFF',
  },
});

export default ScannerScreen;
