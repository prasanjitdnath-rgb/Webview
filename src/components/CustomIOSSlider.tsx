import React, {useMemo, useRef, useState} from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  PanResponder,
  PanResponderGestureState,
  StyleSheet,
  View,
} from 'react-native';
import {COLORS} from '../theme';

interface CustomIOSSliderProps {
  value: number; // 0..1
  onValueChange: (value: number) => void;
  height?: number;
  width?: number;
  icon?: React.ReactNode;
}

const clamp = (v: number): number => Math.max(0, Math.min(1, v));

/**
 * Vertical pill slider modeled after the inspected CustomIOSSlider PanResponder component.
 * Uses a 180deg rotated fill track so positive drag fills upward from the bottom.
 */
export const CustomIOSSlider: React.FC<CustomIOSSliderProps> = ({
  value,
  onValueChange,
  height = 148,
  width = 42,
  icon,
}) => {
  const [trackHeight, setTrackHeight] = useState(height);
  const trackHeightRef = useRef(height);
  const startValueRef = useRef(value);
  // Latest props, so the PanResponder can be created once and survive a drag
  const valueRef = useRef(value);
  const onChangeRef = useRef(onValueChange);
  valueRef.current = value;
  onChangeRef.current = onValueChange;

  const handleLayout = (event: LayoutChangeEvent) => {
    const measured = event.nativeEvent.layout.height;
    if (measured > 0) {
      trackHeightRef.current = measured;
      setTrackHeight(measured);
    }
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          startValueRef.current = clamp(valueRef.current);
        },
        onPanResponderMove: (
          _evt: GestureResponderEvent,
          gestureState: PanResponderGestureState,
        ) => {
          const denominator = trackHeightRef.current || 1;
          const delta = -gestureState.dy / denominator;
          onChangeRef.current(clamp(startValueRef.current + delta));
        },
      }),
    [],
  );

  const fillHeight = Math.round(clamp(value) * trackHeight);

  return (
    <View style={styles.wrapper}>
      <View
        style={[styles.track, {height, width, borderRadius: width / 2}]}
        onLayout={handleLayout}
        {...panResponder.panHandlers}>
        <View style={styles.invertedContainer}>
          <View
            style={[
              styles.fill,
              {
                height: fillHeight,
              },
            ]}
          />
        </View>
        {icon ? (
          <View style={styles.iconOverlay} pointerEvents="none">
            {icon}
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    backgroundColor: COLORS.pillTrack,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.glassBorder,
    justifyContent: 'flex-end',
  },
  invertedContainer: {
    flex: 1,
    transform: [{rotate: '180deg'}],
    justifyContent: 'flex-start',
  },
  fill: {
    width: '100%',
    backgroundColor: COLORS.pillFill,
  },
  iconOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 10,
  },
});
