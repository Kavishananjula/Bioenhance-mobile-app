// src/screens/splash/SplashScreen.js

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  StatusBar,
  Dimensions,
  Image,
  TouchableOpacity,
} from 'react-native';
import TypewriterText from '../../components/common/TypewriterText';

const { width } = Dimensions.get('window');

const SplashScreen = ({ onFinish }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const textFadeAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const finishedRef = useRef(false);

  const triggerFinish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (onFinish) {
      onFinish();
    }
  };

  const handleTypewriterComplete = () => {
    // Fill the progress bar to 100% smoothly
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: false,
    }).start();

    // Normal pause (600ms) after typing is complete so the user can easily read it
    setTimeout(() => {
      triggerFinish();
    }, 600);
  };

  useEffect(() => {
    // 1. Entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: false }),
      Animated.timing(scaleAnim, { toValue: 1, duration: 400, useNativeDriver: false }),
      Animated.timing(textFadeAnim, { toValue: 1, duration: 350, delay: 100, useNativeDriver: false }),
    ]).start();

    // 2. Progress bar fills steadily while typing
    Animated.timing(progressAnim, {
      toValue: 0.92,
      duration: 1800,
      useNativeDriver: false,
    }).start();

    // 3. Fallback safety timer: 3.5 seconds
    const timer = setTimeout(() => {
      triggerFinish();
    }, 3500);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, width * 0.55],
  });

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={triggerFinish}
      style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1B5E20" />

      {/* Decorative background glow circles */}
      <View style={styles.backgroundCircleTop} pointerEvents="none" />
      <View style={styles.backgroundCircleBottom} pointerEvents="none" />

      {/* Logo & Branding */}
      <Animated.View
        style={[
          styles.logoWrapper,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}>
        <View style={styles.logoCircleOuter}>
          <View style={styles.logoCircleInner}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
        </View>
      </Animated.View>

      <Animated.View style={[styles.textWrapper, { opacity: textFadeAnim }]}>
        <Text style={styles.brandTitle}>BioEnhance</Text>
        <TypewriterText
          text="අපේ රසය, ස්වභාවික ගුණයෙන්"
          style={styles.brandTagline}
          speed={75}
          initialDelay={300}
          loop={false}
          showCursor={true}
          cursorColor="#FFFFFF"
          onComplete={handleTypewriterComplete}
        />
      </Animated.View>

      {/* Loading indicator bar */}
      <View style={styles.progressSection}>
        <View style={styles.progressBarTrack}>
          <Animated.View
            style={[styles.progressBarFill, { width: progressWidth }]}
          />
        </View>
        <Text style={styles.loadingText}>Starting BioEnhance...</Text>
      </View>

      {/* Bottom version note */}
      <View style={styles.footer}>
        <Text style={styles.versionText}>BioEnhance Mobile • v1.0.0</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1E6F2B',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  backgroundCircleTop: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  backgroundCircleBottom: {
    position: 'absolute',
    bottom: -100,
    left: -100,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(249, 168, 37, 0.12)',
  },
  logoWrapper: {
    marginBottom: 24,
  },
  logoCircleOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 213, 79, 0.5)',
  },
  logoCircleInner: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  logoImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  textWrapper: {
    alignItems: 'center',
    marginBottom: 40,
  },
  brandTitle: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  brandTagline: {
    fontSize: 16,
    color: '#FFFFFF',
    marginTop: 8,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  progressSection: {
    alignItems: 'center',
    marginTop: 10,
  },
  progressBarTrack: {
    width: width * 0.55,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#FFD54F',
  },
  loadingText: {
    marginTop: 14,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  footer: {
    position: 'absolute',
    bottom: 28,
  },
  versionText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
});

export default SplashScreen;
