import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Path } from 'react-native-svg';
import qrcode from '../../utils/qrcode';

/**
 * Pure SVG Offline QR Code component for BioEnhance
 * Generates vector QR code instantly with zero network dependencies.
 */
export default function QRCodeView({
  value,
  size = 100,
  backgroundColor = '#FFFFFF',
  color = '#000000',
  padding = 1,
  style,
}) {
  const { path, viewBox } = useMemo(() => {
    if (!value || typeof value !== 'string') {
      return { path: '', viewBox: '0 0 1 1' };
    }
    try {
      // 0 = auto type number, 'M' = 15% error correction
      const qr = qrcode(0, 'M');
      qr.addData(String(value));
      qr.make();
      const count = qr.getModuleCount();
      const cellSize = 1;
      const margin = padding;
      const totalSize = count * cellSize + margin * 2;

      let d = '';
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (qr.isDark(r, c)) {
            const x = c * cellSize + margin;
            const y = r * cellSize + margin;
            d += `M${x},${y}h1v1h-1z `;
          }
        }
      }
      return { path: d, viewBox: `0 0 ${totalSize} ${totalSize}` };
    } catch (e) {
      console.warn('QRCodeView generate error:', e);
      return { path: '', viewBox: '0 0 1 1' };
    }
  }, [value, padding]);

  if (!value) return null;

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox={viewBox}>
        <Rect width="100%" height="100%" fill={backgroundColor} />
        <Path d={path} fill={color} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
