import React from 'react';
import {Modal, Pressable, StyleSheet, Switch, Text, View} from 'react-native';
import {COLORS} from '../theme';
import {ToggleSettings} from '../types';

interface ControlsModalProps {
  visible: boolean;
  toggles: ToggleSettings;
  onToggle: (key: keyof ToggleSettings) => void;
  onClose: () => void;
}

const ITEMS: Array<{key: keyof ToggleSettings; label: string}> = [
  {key: 'brightness', label: 'Brightness Slider'},
  {key: 'volume', label: 'Volume Slider'},
  {key: 'rotate', label: 'Orientation Button'},
  {key: 'fullscreen', label: 'Fullscreen Toggle'},
  {key: 'lock', label: 'Screen Lock Button'},
];

export const ControlsModal: React.FC<ControlsModalProps> = ({
  visible,
  toggles,
  onToggle,
  onClose,
}) => (
  <Modal
    visible={visible}
    transparent
    animationType="fade"
    onRequestClose={onClose}>
    <Pressable style={styles.backdrop} onPress={onClose}>
      <Pressable style={styles.sheet} onPress={() => {}}>
        <Text style={styles.heading}>Overlay Controls</Text>
        {ITEMS.map(item => (
          <View key={item.key} style={styles.row}>
            <Text style={styles.label}>{item.label}</Text>
            <Switch
              value={toggles[item.key]}
              onValueChange={() => onToggle(item.key)}
              trackColor={{false: COLORS.borderSlate, true: COLORS.accentBlue}}
              thumbColor={COLORS.textWhite}
            />
          </View>
        ))}
        <Pressable style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeText}>Done</Text>
        </Pressable>
      </Pressable>
    </Pressable>
  </Modal>
);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdropDark,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  sheet: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    padding: 20,
  },
  heading: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderSlate,
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 15,
  },
  closeButton: {
    marginTop: 18,
    backgroundColor: COLORS.accentRed,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  closeText: {
    color: COLORS.textWhite,
    fontSize: 15,
    fontWeight: '600',
  },
});
