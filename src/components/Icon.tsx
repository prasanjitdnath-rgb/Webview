import React from 'react';
import {StyleSheet, Text} from 'react-native';
import {COLORS} from '../theme';

export type IconName =
  | 'wifi-off'
  | 'error'
  | 'check'
  | 'tune'
  | 'rotate'
  | 'fullscreen'
  | 'fullscreen-exit'
  | 'lock'
  | 'lock-open'
  | 'brightness'
  | 'volume';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

const GLYPHS: Record<IconName, string> = {
  'wifi-off': '⊗',
  error: '!',
  check: '✓',
  tune: '☰',
  rotate: '↻',
  fullscreen: '⛶',
  'fullscreen-exit': '⤡',
  lock: '🔒',
  'lock-open': '🔓',
  brightness: '☀',
  volume: '🔊',
};

export const Icon: React.FC<IconProps> = ({
  name,
  size = 20,
  color = COLORS.textWhite,
}) => (
  <Text style={[styles.icon, {fontSize: size, color, lineHeight: size + 4}]}>
    {GLYPHS[name]}
  </Text>
);

const styles = StyleSheet.create({
  icon: {
    fontWeight: '700',
    textAlign: 'center',
  },
});
