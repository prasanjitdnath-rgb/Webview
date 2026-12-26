import React from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {COLORS} from '../theme';
import {ToastState} from '../types';
import {Icon} from './Icon';

interface ToastBannerProps {
  toast: ToastState;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({toast}) => {
  if (!toast.visible) {
    return null;
  }

  return (
    <View style={styles.container} pointerEvents="none">
      <View style={styles.card}>
        {toast.variant === 'spinner' ? (
          <ActivityIndicator size="small" color={COLORS.textWhite} />
        ) : (
          <Icon
            name={toast.variant === 'done' ? 'check' : 'error'}
            size={18}
            color={toast.variant === 'done' ? COLORS.accentBlue : COLORS.accentRed}
          />
        )}
        <View style={styles.textGroup}>
          <Text style={styles.title}>{toast.title}</Text>
          {toast.message ? <Text style={styles.message}>{toast.message}</Text> : null}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 28,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 90,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surfaceOverlay,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    maxWidth: 420,
  },
  textGroup: {
    flexShrink: 1,
  },
  title: {
    color: COLORS.textWhite,
    fontSize: 14,
    fontWeight: '600',
  },
  message: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
});
