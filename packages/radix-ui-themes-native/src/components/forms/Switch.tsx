import type { SizeInput } from '../../utils/size';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, type ViewStyle, Animated } from 'react-native';
import { View } from '../primitives';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Text } from '../typography/Text';
import {
  getForegroundColor,
  getGrayAlpha,
  getVariantColors,
} from '../../theme/color-helpers';
import AnimatedPressable from '../../components/primitives/AnimatedPressable';
import type { Color, RadiusSize } from '../../theme';
import { triggerHaptic } from '../../utils';

interface SwitchProps {
  /**
   * If the switch is checked by default. Use in controlled mode.
   */
  defaultChecked?: boolean;
  /**
   * Whether the switch is checked
   */
  checked?: boolean;
  /**
   * Callback when checked state changes
   */
  onCheckedChange?: (checked: boolean) => void;
  /**
   * Whether the switch is disabled
   */
  disabled?: boolean;
  /**
   * Radius variant mode for accessibility
   * @default 'full'
   */
  radius?: RadiusSize;
  /**
   * Size variant
   * @default '2'
   */
  size?: SizeInput<1 | 2 | 3>;
  /**
   * Switch variant
   * @default 'solid'
   */
  variant?: 'solid' | 'soft' | 'surface';
  /**
   * Custom color for checked state
   */
  color?: Color;
  /**
   * Custom color for thumb
   */
  thumbColor?: string;
  /**
   * Label text displayed next to the switch
   */
  label?: string;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Accessibility label
   */
  accessibilityLabel?: string;
  /**
   * Accessibility hint
   */
  accessibilityHint?: string;
  /**
   * Enable haptic feedback on toggle
   * @default true
   */
  hapticFeedback?: boolean;
}

const Switch = React.forwardRef<React.ElementRef<typeof AnimatedPressable>, SwitchProps>(
  (
    {
      defaultChecked,
      checked,
      onCheckedChange,
      disabled = false,
      radius = 'full',
      size = '2',
      color,
      variant = 'solid',
      thumbColor,
      label,
      highContrast,
      accessibilityLabel,
      accessibilityHint,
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
    const effectiveHighContrast = highContrast ?? Boolean(theme.highContrast);
    const switchForeground = getForegroundColor(theme, activeColor, mode, effectiveHighContrast);
    const variantColors = getVariantColors(theme, activeColor, mode, variant, effectiveHighContrast);
    const radii = theme.radii[radius] ?? theme.radii.medium;
    const selectedRadius = radius || theme.radius;

    const [internalChecked, setInternalChecked] = useState(defaultChecked ?? false);
    const isChecked = checked !== undefined ? checked : internalChecked;

    const setChecked = (value: boolean) => {
      if (checked === undefined) {
        setInternalChecked(value);
      }
      if (onCheckedChange) {
        onCheckedChange(value);
      }
      if (globalHaptics && hapticFeedback && !disabled) {
        triggerHaptic(value ? 'toggleOn' : 'toggleOff');
      }
    };

    const animatedValue = useRef(new Animated.Value(isChecked ? 1 : 0));
    const pressAnim = useRef(new Animated.Value(0)).current;
    const animationRef = useRef<Animated.CompositeAnimation | null>(null);

    useEffect(() => {
      animationRef.current?.stop();
      const target = isChecked ? 1 : 0;
      if (reducedMotion) {
        animatedValue.current.setValue(target);
        return;
      }
      const anim = Animated.spring(animatedValue.current, {
        toValue: target,
        tension: theme.motion.springs.snappy.tension,
        friction: theme.motion.springs.snappy.friction,
        useNativeDriver: true,
      });
      animationRef.current = anim;
      anim.start();
      return () => {
        anim.stop();
      };
    }, [
      isChecked,
      reducedMotion,
      theme.motion.springs.snappy.tension,
      theme.motion.springs.snappy.friction,
    ]);

    // True iOS UISwitch proportions (~86–88% thumb-to-track ratio with crisp 2px inset)
    const sizeValues = useMemo(() => {
      switch (Number(size)) {
        case 1:
          return {
            trackWidth: 38,
            trackHeight: 22,
            inset: 2,
            thumbSize: 18,
            gap: theme.space[2],
            fontSize: theme.typography.fontSizes[1].fontSize,
          };
        case 3:
          return {
            trackWidth: 58,
            trackHeight: 34,
            inset: 2,
            thumbSize: 30,
            gap: theme.space[3],
            fontSize: theme.typography.fontSizes[3].fontSize,
          };
        case 2:
        default:
          return {
            trackWidth: 50,
            trackHeight: 30,
            inset: 2,
            thumbSize: 26,
            gap: theme.space[2],
            fontSize: theme.typography.fontSizes[2].fontSize,
          };
      }
    }, [size, theme.space, theme.typography.fontSizes]);

    const handlePress = () => {
      if (!disabled) {
        setChecked(!isChecked);
      }
    };

    const handlePressIn = () => {
      if (disabled || reducedMotion) return;
      Animated.spring(pressAnim, {
        toValue: 1,
        tension: 320,
        friction: 22,
        useNativeDriver: true,
      }).start();
    };

    const handlePressOut = () => {
      if (reducedMotion) return;
      Animated.spring(pressAnim, {
        toValue: 0,
        tension: 320,
        friction: 22,
        useNativeDriver: true,
      }).start();
    };

    const isFullRadius = selectedRadius === 'full';
    const isNoneRadius = selectedRadius === 'none';
    const trackRadius = isFullRadius ? 9999 : isNoneRadius ? 0 : radii;
    const thumbRadius = isFullRadius
      ? 9999
      : isNoneRadius
        ? 0
        : Math.max(2, trackRadius - sizeValues.inset);
    const continuousCurve =
      !isFullRadius && !isNoneRadius && trackRadius > 0
        ? { borderCurve: 'continuous' as const }
        : null;

    const borderWidth = variant === 'surface' ? 1 : StyleSheet.hairlineWidth;
    const innerTrackWidth = sizeValues.trackWidth - borderWidth * 2;
    const travelDistance = innerTrackWidth - sizeValues.thumbSize - sizeValues.inset * 2;

    const thumbTranslateX = animatedValue.current.interpolate({
      inputRange: [0, 1],
      outputRange: [sizeValues.inset, sizeValues.inset + travelDistance],
    });

    const uncheckedOpacity = animatedValue.current.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 0],
    });

    // iOS UISwitch thumb stretches horizontally inward on press-in before gliding across
    const thumbScaleX = pressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.18],
    });
    const stretchCompensation = sizeValues.thumbSize * 0.09;
    const thumbStretchShift = pressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, isChecked ? -stretchCompensation : stretchCompensation],
    });
    const combinedTranslateX = Animated.add(thumbTranslateX, thumbStretchShift);

    const uncheckedTrackBg = isDark ? grayScale[6] : grayAlpha[4];
    const checkedTrackBg = variantColors.backgroundColor;

    // Keep thumb bright white unless monochrome highContrast dark solid makes the track bright
    const resolvedThumbColor =
      thumbColor || (isChecked && variant === 'solid' ? switchForeground : '#ffffff');

    const trackBorderColor = isChecked
      ? variant === 'surface'
        ? variantColors.borderColor
        : 'transparent'
      : grayAlpha[7];

    const trackStyle: ViewStyle = {
      width: sizeValues.trackWidth,
      height: sizeValues.trackHeight,
      borderRadius: trackRadius,
      ...continuousCurve,
      borderWidth,
      borderColor: trackBorderColor,
      opacity: disabled ? 0.45 : 1,
    };

    const innerFillRadius = isFullRadius ? 9999 : isNoneRadius ? 0 : Math.max(0, trackRadius - borderWidth);

    const thumbStyle: Animated.WithAnimatedValue<ViewStyle> = {
      width: sizeValues.thumbSize,
      height: sizeValues.thumbSize,
      borderRadius: thumbRadius,
      ...continuousCurve,
      backgroundColor: resolvedThumbColor,
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1.5 },
      shadowOpacity: isDark ? 0.35 : 0.2,
      shadowRadius: 3,
      elevation: isDark ? 0 : 2,
      transform: [{ translateX: combinedTranslateX }, { scaleX: thumbScaleX }],
    };

    const labelStyle = {
      color: grayScale[12],
      fontSize: sizeValues.fontSize,
    };

    return (
      <AnimatedPressable
        ref={ref}
        style={styles.container}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        accessibilityRole="switch"
        accessibilityLabel={accessibilityLabel || label}
        accessibilityHint={accessibilityHint || 'Toggle switch'}
        accessibilityState={{ checked: isChecked, disabled }}
        pressedScale={1}
        pressedOpacity={1}
        animationDuration={100}
        hapticFeedback={false}
        {...rest}
      >
        {/* Outer track keeps overflow visible so the thumb's soft shadow is never clipped */}
        <View style={[styles.track, trackStyle]}>
          {/* Inner clipped background layer cross-fades pure unchecked/checked fills cleanly */}
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFillObject,
              {
                borderRadius: innerFillRadius,
                ...continuousCurve,
                overflow: 'hidden',
              },
            ]}
          >
            <Animated.View
              style={[
                StyleSheet.absoluteFillObject,
                {
                  backgroundColor: uncheckedTrackBg,
                  opacity: uncheckedOpacity,
                },
              ]}
            />
            <Animated.View
              style={[
                StyleSheet.absoluteFillObject,
                {
                  backgroundColor: checkedTrackBg,
                  opacity: animatedValue.current,
                },
              ]}
            />
          </View>
          <Animated.View style={[styles.thumb, thumbStyle]} />
        </View>
        {label ? (
          <Text style={[styles.label, labelStyle, { marginLeft: sizeValues.gap }]}>{label}</Text>
        ) : null}
      </AnimatedPressable>
    );
  }
);

Switch.displayName = 'Switch';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  track: {
    justifyContent: 'center',
  },
  thumb: {
    position: 'absolute',
  },
  label: {},
});

export { Switch };
export type { SwitchProps };
