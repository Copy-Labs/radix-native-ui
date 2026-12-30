import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View as RNView,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { View } from '../components/primitives';
import { Text } from '../components/typography/Text';
import { useTheme, useThemeMode, useHaptics } from '../hooks/useTheme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  getGrayAlpha,
  getVariantColors,
  getColorScale,
} from '../theme/color-helpers';
import { triggerHaptic } from '../utils/haptics';
import type { SliderProps, SliderValue } from '../components/forms/Slider';

const normalizeValue = (value: SliderValue | undefined): number[] => {
  if (value === undefined) return [0];
  return Array.isArray(value) ? [...value].sort((a, b) => a - b) : [value];
};

const isRangeValue = (value: SliderValue | undefined): value is [number, number] => {
  return Array.isArray(value);
};

/**
 * UI-thread Reanimated + Gesture Handler Slider.
 * Drop-in replacement for `Slider` from `radix-native-ui` with 120Hz finger
 * tracking, native tap-to-seek, and stepped `runOnJS` commits only when the
 * quantized value changes.
 */
const Slider = React.forwardRef<React.ComponentRef<typeof RNView>, SliderProps>(
  (
    {
      value: controlledValue,
      defaultValue,
      onValueChange,
      onValueChangeEnd,
      min = 0,
      max = 100,
      step = 1,
      disabled = false,
      size = '2',
      variant = 'solid',
      color,
      radius = 'full',
      highContrast = false,
      minStepsBetweenThumbs = 0,
      label,
      showValueLabel = false,
      valueLabelFormatter = (v) => v.toString(),
      accessibilityLabel,
      accessibilityHint,
      style,
      hapticFeedback = true,
      ...rest
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const globalHaptics = useHaptics();
    const reducedMotion = useReducedMotion();
    const isDark = mode === 'dark';

    const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
    const grayAlpha = getGrayAlpha(theme, mode);
    const activeColor = color || theme.accentColor;
    const colorScale = getColorScale(theme, activeColor, mode);
    const radii = theme.radii[radius] ?? theme.radii.full;
    const borderRadius = radius === 'full' ? 9999 : radii;

    const variantColors = useMemo(
      () => getVariantColors(theme, activeColor, mode, variant, highContrast),
      [theme, activeColor, mode, variant, highContrast]
    );

    const isControlled = controlledValue !== undefined;
    const controlledIsArray = Array.isArray(controlledValue);
    const controlledFirst = controlledIsArray ? controlledValue[0] : controlledValue;
    const controlledSecond = controlledIsArray ? controlledValue[1] : undefined;

    const [internalValues, setInternalValues] = useState<number[]>(() =>
      normalizeValue(isControlled ? controlledValue : defaultValue)
    );

    const controlledNormalized = useMemo(() => {
      if (!isControlled) return null;
      return controlledIsArray
        ? normalizeValue([controlledFirst as number, controlledSecond as number])
        : normalizeValue(controlledFirst as number);
    }, [isControlled, controlledIsArray, controlledFirst, controlledSecond]);

    const values = controlledNormalized ?? internalValues;
    const isRange =
      isRangeValue(isControlled ? controlledValue : defaultValue) || values.length > 1;

    const sizeValues = useMemo(() => {
      switch (Number(size)) {
        case 1:
          return { trackHeight: 4, thumbSize: 16, fontSize: theme.typography.fontSizes[1].fontSize };
        case 3:
          return { trackHeight: 8, thumbSize: 28, fontSize: theme.typography.fontSizes[3].fontSize };
        case 4:
          return { trackHeight: 10, thumbSize: 34, fontSize: theme.typography.fontSizes[4].fontSize };
        case 2:
        default:
          return { trackHeight: 6, thumbSize: 22, fontSize: theme.typography.fontSizes[2].fontSize };
      }
    }, [size, theme.typography.fontSizes]);

    const range = max - min;
    const toNorm = useCallback(
      (v: number) => (range <= 0 ? 0 : Math.min(Math.max((v - min) / range, 0), 1)),
      [min, range]
    );

    const trackWidth = useSharedValue(0);
    const thumb0 = useSharedValue(toNorm(values[0] ?? min));
    const thumb1 = useSharedValue(toNorm(values[1] ?? max));
    const activeThumb = useSharedValue(-1);
    const lastCommitted0 = useSharedValue(values[0] ?? min);
    const lastCommitted1 = useSharedValue(values[1] ?? max);

    const latestCallbacks = useRef({
      onValueChange,
      onValueChangeEnd,
      isControlled,
      isRange,
      globalHaptics,
      hapticFeedback,
    });
    latestCallbacks.current = {
      onValueChange,
      onValueChangeEnd,
      isControlled,
      isRange,
      globalHaptics,
      hapticFeedback,
    };

    // Sync shared values when controlled props update
    useEffect(() => {
      const n0 = toNorm(values[0] ?? min);
      const n1 = toNorm(values[1] ?? max);
      lastCommitted0.value = values[0] ?? min;
      lastCommitted1.value = values[1] ?? max;

      if (reducedMotion) {
        thumb0.value = n0;
        if (isRange) thumb1.value = n1;
      } else {
        const springConfig = { damping: 24, stiffness: 320, mass: 0.8 };
        thumb0.value = withSpring(n0, springConfig);
        if (isRange) thumb1.value = withSpring(n1, springConfig);
      }
    }, [values, min, max, isRange, reducedMotion, toNorm, thumb0, thumb1, lastCommitted0, lastCommitted1]);

    const commitJS = useCallback((v0: number, v1: number, isEnd: boolean) => {
      const {
        onValueChange: onChange,
        onValueChangeEnd: onEnd,
        isControlled: ctrl,
        isRange: rangeMode,
        globalHaptics: gHaptics,
        hapticFeedback: lHaptics,
      } = latestCallbacks.current;

      const nextArr = rangeMode ? [Math.min(v0, v1), Math.max(v0, v1)] : [v0];
      if (!ctrl) {
        setInternalValues(nextArr);
      }

      const payload: SliderValue = rangeMode
        ? [nextArr[0], nextArr[1]]
        : nextArr[0];

      if (!isEnd) {
        onChange?.(payload);
      } else {
        onChange?.(payload);
        onEnd?.(payload);
        if (gHaptics && lHaptics) {
          triggerHaptic('selection');
        }
      }
    }, []);

    const handleTrackLayout = useCallback(
      (event: LayoutChangeEvent) => {
        trackWidth.value = event.nativeEvent.layout.width;
      },
      [trackWidth]
    );

    const minGap = minStepsBetweenThumbs * (step > 0 ? step : 1);

    const composedGesture = useMemo(() => {
      const pan = Gesture.Pan()
        .enabled(!disabled)
        .minDistance(1)
        .onBegin((e) => {
          const w = trackWidth.value;
          if (w <= 0 || range <= 0) return;
          const pos = Math.min(Math.max(e.x / w, 0), 1);
          if (!isRange) {
            activeThumb.value = 0;
          } else {
            const d0 = Math.abs(pos - thumb0.value);
            const d1 = Math.abs(pos - thumb1.value);
            activeThumb.value = d0 <= d1 ? 0 : 1;
          }
        })
        .onUpdate((e) => {
          const w = trackWidth.value;
          if (w <= 0 || range <= 0 || activeThumb.value < 0) return;
          const pos = Math.min(Math.max(e.x / w, 0), 1);
          let val = min + pos * range;
          if (step > 0) {
            val = Math.round(val / step) * step;
          }
          val = Math.min(Math.max(val, min), max);

          if (!isRange) {
            thumb0.value = (val - min) / range;
            if (val !== lastCommitted0.value) {
              lastCommitted0.value = val;
              runOnJS(commitJS)(val, lastCommitted1.value, false);
            }
          } else if (activeThumb.value === 0) {
            const clamped = Math.min(val, lastCommitted1.value - minGap);
            thumb0.value = (clamped - min) / range;
            if (clamped !== lastCommitted0.value) {
              lastCommitted0.value = clamped;
              runOnJS(commitJS)(clamped, lastCommitted1.value, false);
            }
          } else {
            const clamped = Math.max(val, lastCommitted0.value + minGap);
            thumb1.value = (clamped - min) / range;
            if (clamped !== lastCommitted1.value) {
              lastCommitted1.value = clamped;
              runOnJS(commitJS)(lastCommitted0.value, clamped, false);
            }
          }
        })
        .onEnd(() => {
          activeThumb.value = -1;
          runOnJS(commitJS)(lastCommitted0.value, lastCommitted1.value, true);
        });

      const tap = Gesture.Tap()
        .enabled(!disabled)
        .onEnd((e) => {
          const w = trackWidth.value;
          if (w <= 0 || range <= 0) return;
          const pos = Math.min(Math.max(e.x / w, 0), 1);
          let val = min + pos * range;
          if (step > 0) {
            val = Math.round(val / step) * step;
          }
          val = Math.min(Math.max(val, min), max);
          const norm = (val - min) / range;
          const springConfig = { damping: 24, stiffness: 320, mass: 0.8 };

          if (!isRange) {
            thumb0.value = reducedMotion ? norm : withSpring(norm, springConfig);
            lastCommitted0.value = val;
            runOnJS(commitJS)(val, lastCommitted1.value, true);
          } else {
            const d0 = Math.abs(pos - thumb0.value);
            const d1 = Math.abs(pos - thumb1.value);
            if (d0 <= d1) {
              const clamped = Math.min(val, lastCommitted1.value - minGap);
              const cn = (clamped - min) / range;
              thumb0.value = reducedMotion ? cn : withSpring(cn, springConfig);
              lastCommitted0.value = clamped;
              runOnJS(commitJS)(clamped, lastCommitted1.value, true);
            } else {
              const clamped = Math.max(val, lastCommitted0.value + minGap);
              const cn = (clamped - min) / range;
              thumb1.value = reducedMotion ? cn : withSpring(cn, springConfig);
              lastCommitted1.value = clamped;
              runOnJS(commitJS)(lastCommitted0.value, clamped, true);
            }
          }
        });

      return Gesture.Race(pan, tap);
    }, [
      disabled,
      trackWidth,
      range,
      isRange,
      activeThumb,
      thumb0,
      thumb1,
      min,
      max,
      step,
      minGap,
      lastCommitted0,
      lastCommitted1,
      reducedMotion,
      commitJS,
    ]);

    const thumbSize = sizeValues.thumbSize;

    const thumb0Style = useAnimatedStyle(() => {
      const maxX = Math.max(0, trackWidth.value - thumbSize);
      return {
        transform: [{ translateX: thumb0.value * maxX }],
      };
    }, [thumbSize]);

    const thumb1Style = useAnimatedStyle(() => {
      const maxX = Math.max(0, trackWidth.value - thumbSize);
      return {
        transform: [{ translateX: thumb1.value * maxX }],
      };
    }, [thumbSize]);

    const filledTrackAnimatedStyle = useAnimatedStyle(() => {
      const w = trackWidth.value;
      if (w <= 0) {
        return { opacity: 0 };
      }
      if (!isRange) {
        const p = thumb0.value;
        return {
          opacity: disabled ? 0.4 : 1,
          transform: [{ translateX: -(w * (1 - p)) / 2 }, { scaleX: p }],
        };
      }
      const start = Math.min(thumb0.value, thumb1.value);
      const end = Math.max(thumb0.value, thumb1.value);
      const span = Math.max(0, end - start);
      const center = (start + end) / 2;
      return {
        opacity: disabled ? 0.5 : 1,
        transform: [{ translateX: (center - 0.5) * w }, { scaleX: span }],
      };
    }, [isRange, disabled]);

    const trackBackgroundColor = useMemo(() => {
      switch (variant) {
        case 'surface':
        case 'soft':
          return variantColors.backgroundColor;
        case 'outline':
          return 'transparent';
        case 'solid':
        default:
          return isDark ? grayScale['5'] : grayAlpha['6'];
      }
    }, [variant, isDark, grayScale, grayAlpha, variantColors.backgroundColor]);

    const filledTrackColor = highContrast ? colorScale[12] : colorScale[9];

    const trackBorder = useMemo(() => {
      if (variant === 'outline' || variant === 'surface') {
        return { borderWidth: 0.4, borderColor: variantColors.borderColor };
      }
      return { borderWidth: 0.5, borderColor: 'transparent' };
    }, [variant, variantColors.borderColor]);

    const thumbStaticStyle = useMemo(
      () => ({
        width: sizeValues.thumbSize,
        height: sizeValues.thumbSize,
        borderRadius,
        backgroundColor: isDark ? grayScale[12] : grayScale[1],
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 2,
        elevation: 3,
        opacity: disabled ? 0.5 : 1,
        top: -(sizeValues.thumbSize - sizeValues.trackHeight) / 2,
      }),
      [sizeValues.thumbSize, sizeValues.trackHeight, borderRadius, isDark, grayScale, disabled]
    );

    const thumbInnerStyle = useMemo(
      () => ({
        width: sizeValues.thumbSize - 8,
        height: sizeValues.thumbSize - 8,
        borderRadius,
        backgroundColor: filledTrackColor,
        opacity: disabled ? 0.5 : 1,
      }),
      [sizeValues.thumbSize, borderRadius, filledTrackColor, disabled]
    );

    const labelStyle = useMemo(
      () => ({ color: grayScale[12], fontSize: sizeValues.fontSize }),
      [grayScale, sizeValues.fontSize]
    );

    const formattedValue =
      isRange && values.length === 2
        ? `${valueLabelFormatter(values[0])} - ${valueLabelFormatter(values[1])}`
        : valueLabelFormatter(values[0]);

    const accessibilityValue = useMemo(
      () =>
        isRange && values.length === 2
          ? { min, max, now: values[0], text: `${values[0]} to ${values[1]}` }
          : { min, max, now: values[0], text: valueLabelFormatter(values[0]) },
      [isRange, values, min, max, valueLabelFormatter]
    );

    return (
      <View
        ref={ref}
        style={[styles.container, style]}
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel || label || 'Slider'}
        accessibilityHint={
          accessibilityHint || `Value: ${formattedValue}, range: ${min} to ${max}`
        }
        accessibilityValue={accessibilityValue}
        accessibilityState={{ disabled }}
        {...rest}
      >
        {(label || showValueLabel) && (
          <View style={styles.labelContainer}>
            {label && <Text style={[styles.label, labelStyle]}>{label}</Text>}
            {showValueLabel && <Text style={[styles.valueLabel, labelStyle]}>{formattedValue}</Text>}
          </View>
        )}
        <GestureDetector gesture={composedGesture}>
          <View
            style={[
              styles.track,
              {
                height: sizeValues.trackHeight,
                borderRadius,
                backgroundColor: trackBackgroundColor,
                borderColor: trackBorder.borderColor,
                borderWidth: trackBorder.borderWidth,
              },
            ]}
            onLayout={handleTrackLayout}
          >
            <Animated.View
              style={[
                styles.filledTrack,
                {
                  height: sizeValues.trackHeight,
                  borderRadius,
                  backgroundColor: filledTrackColor,
                },
                filledTrackAnimatedStyle,
              ]}
            />
            <Animated.View style={[styles.thumb, thumbStaticStyle, thumb0Style]}>
              {!disabled && <View style={[styles.thumbInner, thumbInnerStyle]} />}
            </Animated.View>
            {isRange && (
              <Animated.View style={[styles.thumb, thumbStaticStyle, thumb1Style]}>
                {!disabled && <View style={[styles.thumbInner, thumbInnerStyle]} />}
              </Animated.View>
            )}
          </View>
        </GestureDetector>
      </View>
    );
  }
);

Slider.displayName = 'Slider';

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontWeight: '500',
  },
  valueLabel: {
    fontWeight: '500',
  },
  track: {
    position: 'relative',
    justifyContent: 'center',
  },
  filledTrack: {
    position: 'absolute',
    left: 0,
    width: '100%',
  },
  thumb: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbInner: {
    borderRadius: 999,
  },
});

export { Slider };
export type { SliderProps, SliderValue };
