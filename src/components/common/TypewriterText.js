// src/components/common/TypewriterText.js

import React, { useState, useEffect, useRef } from 'react';
import { Text, StyleSheet, View } from 'react-native';

// Explicit grapheme clusters for Sinhala text "අපේ රසය, ස්වභාවික ගුණයෙන්"
// Ensures accurate character-by-character typewriter rendering without breaking dependent vowels/hal
const DEFAULT_SINHALA_SEGMENTS = [
  'අ', 'පේ', ' ', 'ර', 'ස',
  'ය', ',', ' ', 'ස්', 'ව',
  'භා', 'වි', 'ක', ' ', 'ගු',
  'ණ', 'යෙ', 'න්'
];

const splitIntoGraphemes = (text) => {
  if (!text) return [];
  if (text === 'අපේ රසය, ස්වභාවික ගුණයෙන්') {
    return DEFAULT_SINHALA_SEGMENTS;
  }
  try {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      const segmenter = new Intl.Segmenter('si', { granularity: 'grapheme' });
      return Array.from(segmenter.segment(text), (s) => s.segment);
    }
  } catch (_) {}
  const matches = text.match(/(?:\P{M}\p{M}*)+/gu);
  return matches || text.split('');
};

const TypewriterText = ({
  text = 'අපේ රසය, ස්වභාවික ගුණයෙන්',
  style,
  speed = 85,
  initialDelay = 250,
  loop = true,
  pauseDelay = 3200,
  showCursor = true,
  cursorColor = '#2E7D32',
  onComplete,
}) => {
  const graphemes = useRef(splitIntoGraphemes(text)).current;
  const [displayedCount, setDisplayedCount] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [cursorVisible, setCursorVisible] = useState(true);

  // Blinking cursor timer
  useEffect(() => {
    if (!showCursor) return;
    const interval = setInterval(() => {
      setCursorVisible((prev) => !prev);
    }, 450);
    return () => clearInterval(interval);
  }, [showCursor]);

  useEffect(() => {
    let timeoutId;
    let isMounted = true;

    const startTyping = (index = 0) => {
      if (!isMounted) return;
      if (index <= graphemes.length) {
        setDisplayedCount(index);
        setIsTyping(index < graphemes.length);

        if (index < graphemes.length) {
          timeoutId = setTimeout(() => {
            startTyping(index + 1);
          }, speed);
        } else {
          if (onComplete) {
            onComplete();
          }
          if (loop) {
            timeoutId = setTimeout(() => {
              if (!isMounted) return;
              setDisplayedCount(0);
              timeoutId = setTimeout(() => {
                startTyping(1);
              }, 300);
            }, pauseDelay);
          }
        }
      }
    };

    timeoutId = setTimeout(() => {
      startTyping(1);
    }, initialDelay);

    return () => {
      isMounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [loop, speed, initialDelay, pauseDelay, graphemes, onComplete]);

  const currentText = graphemes.slice(0, displayedCount).join('');

  return (
    <View style={styles.container}>
      <Text style={style}>
        {currentText}
        {showCursor && (isTyping || cursorVisible) && (
          <Text style={[styles.cursor, { color: cursorColor }]}>|</Text>
        )}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cursor: {
    fontWeight: '300',
    opacity: 0.85,
    marginLeft: 1,
  },
});

export default TypewriterText;
