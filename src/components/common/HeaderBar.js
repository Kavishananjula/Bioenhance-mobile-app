// src/components/common/HeaderBar.js

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar, Platform, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from '@expo/vector-icons/Feather';
import { colors, fonts, spacing } from '../../theme';

const HeaderBar = ({
  title,
  subtitle,
  showBack = false,
  showLogo,
  onBack,
  rightIcon,
  rightLabel,
  onRightPress,
  rightComponent,
  backgroundColor = '#1E6F2B',
  textColor,
  subtitleColor,
  barStyle,
  style,
}) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const topPadding = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 16
  );

  const shouldShowLogo = showLogo !== undefined ? showLogo : !showBack;

  const handleBackPress = () => {
    if (onBack) {
      onBack();
    } else if (navigation && navigation.canGoBack && navigation.canGoBack()) {
      navigation.goBack();
    } else if (navigation && navigation.navigate) {
      navigation.navigate('AdminHomeTab');
    }
  };

  const isLightBg =
    backgroundColor === '#FFFFFF' ||
    backgroundColor === '#F3F4F6' ||
    backgroundColor === '#F5F7FA' ||
    backgroundColor === colors.surface ||
    backgroundColor === '#B7FBBA' ||
    backgroundColor === '#FFF6F5';

  const resolvedTextColor = textColor || (isLightBg ? '#134E1D' : '#FFFFFF');
  const resolvedSubtitleColor = subtitleColor || (isLightBg ? '#2E7D32' : '#E8F5E9');
  const resolvedIconColor = isLightBg ? '#134E1D' : '#FFFFFF';
  const resolvedBarStyle = barStyle || (isLightBg ? 'dark-content' : 'light-content');
  const resolvedStatusBarBg =
    backgroundColor === '#1E6F2B' ? '#1B5E20' : backgroundColor;

  return (
    <>
      <StatusBar barStyle={resolvedBarStyle} backgroundColor={resolvedStatusBarBg} />
      <View
        style={[
          styles.header,
          {
            backgroundColor,
            paddingTop: topPadding + 8,
          },
          style,
        ]}>
        <View style={styles.leftSection}>
          {showBack && (
            <TouchableOpacity
              onPress={handleBackPress}
              style={[
                styles.backButton,
                !isLightBg && styles.backButtonDarkBg,
              ]}
              activeOpacity={0.7}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <Icon name="arrow-left" size={22} color={resolvedIconColor} />
            </TouchableOpacity>
          )}
          {shouldShowLogo && (
            <View style={styles.logoBadgeContainer}>
              <Image
                source={require('../../assets/images/logo.png')}
                style={styles.logoBadgeImage}
                resizeMode="contain"
              />
            </View>
          )}
          <View style={styles.titleContainer}>
            <Text style={[styles.title, { color: resolvedTextColor }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text
                style={[styles.subtitle, { color: resolvedSubtitleColor }]}
                numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.rightSection}>
          {rightComponent}
          {rightLabel ? (
            <TouchableOpacity
              onPress={onRightPress}
              style={[
                styles.addHighlightBtn,
                isLightBg && styles.addHighlightBtnLightBg,
              ]}
              activeOpacity={0.8}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text
                style={[
                  styles.addHighlightText,
                  isLightBg && styles.addHighlightTextLightBg,
                ]}>
                {rightLabel}
              </Text>
              <View style={styles.yellowPlusCircle}>
                <Icon name="plus" size={16} color="#1B5E20" />
              </View>
            </TouchableOpacity>
          ) : rightIcon ? (
            <TouchableOpacity
              onPress={onRightPress}
              style={[
                styles.rightButton,
                !isLightBg && styles.rightButtonDarkBg,
              ]}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Icon name={rightIcon} size={20} color={resolvedIconColor} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 5,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  titleContainer: {
    flex: 1,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
  },
  backButtonDarkBg: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  logoBadgeContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    padding: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2.5,
    elevation: 3,
  },
  logoBadgeImage: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.06)',
  },
  rightButtonDarkBg: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  addHighlightBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingLeft: 12,
    paddingRight: 5,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  addHighlightBtnLightBg: {
    backgroundColor: 'rgba(30, 111, 43, 0.1)',
    borderColor: 'rgba(30, 111, 43, 0.25)',
  },
  addHighlightText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    marginRight: 8,
    letterSpacing: 0.2,
  },
  addHighlightTextLightBg: {
    color: '#1E6F2B',
  },
  yellowPlusCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFD54F',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 3,
  },
});

export default HeaderBar;