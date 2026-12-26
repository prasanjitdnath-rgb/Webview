import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {COLORS} from '../theme';

interface OfflineViewProps {
  onRetry: () => void;
}

export const OfflineView: React.FC<OfflineViewProps> = ({onRetry}) => (
  <View style={styles.container}>
    <MaterialIcons name="wifi-off" size={56} color={COLORS.textMuted} />
    <Text style={styles.title}>No Internet Connection</Text>
    <Text style={styles.subtitle}>
      Please check your network settings and try again.
    </Text>
    <Pressable style={styles.button} onPress={onRetry}>
      <Text style={styles.buttonText}>Retry</Text>
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    color: COLORS.textMuted,
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  button: {
    marginTop: 24,
    backgroundColor: COLORS.accentRed,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 10,
  },
  buttonText: {
    color: COLORS.textWhite,
    fontSize: 15,
    fontWeight: '600',
  },
});
