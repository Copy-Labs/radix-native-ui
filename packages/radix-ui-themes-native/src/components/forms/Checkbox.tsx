import type { SizeInput } from '../../utils/size';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, type ViewStyle } from 'react-native';
import { View } from '../primitives';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { getGrayAlpha, getVariantColors } from '../../theme/color-helpers';
import AnimatedPressable from '../../components/primitives/AnimatedPressable';
import type { Color } from '../../theme';
import { Text } from '../typography/Text';
import { triggerHaptic } from '../../utils';

interface CheckboxProps {
  /**
   * Whether the checkbox is checked (controlled mode)
   */
  checked?: boolean;
  /**
   * Default checked state (uncontrolled mode)
   */
  defaultChecked?: boolean;
  /**
   * Callback when checked state changes
   */
  onCheckedChange?: (checked: boolean) => void;
  /**
   * Whether the checkbox is disabled
   */
  disabled?: boolean;
  /**
   * Size variant
   * @default 2
   */
  size?: SizeInput<1 | 2 | 3>;
  /**
   * Checkbox variant
   * @default 'solid'
   */
  variant?: 'solid' | 'soft' | 'surface' | 'outline';
  /**
   * Custom color for checked state
   */
  color?: Color;
  /**
   * Label text displayed next to the checkbox
   */
  label?: string;
  /**
   * Whether the checkbox is in an indeterminate state
   */
  indeterminate?: boolean;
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

const Checkbox = React.forwardRef<React.ElementRef<typeof AnimatedPressable>, CheckboxProps>(
  (
    {
      checked,
      defaultChecked = false,
      onCheckedChange,
      disabled = false,
      size = '2',
      variant = 'solid',
      color,
      label,
      indeterminate = false,
      highContrast,
      accessibilityLabel,
      accessibilityHint,
      hapticFeedback = true,
      ...rest
    },
    ref
  ) => {
    const isControlled = checked !== undefined;
    const [internalChecked, setInternalChecked] = useState(defaultChecked);
    const isChecked = isControlled ? checked : internalChecked;
    const isActive = Boolean(isChecked || indeterminate);

    const theme = useTheme();
    const mode = useThemeMode();
    const globalHaptics = useHaptics();
    const reducedMotion = useReducedMotion();
    const isDark = mode === 'dark';
    const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
    const grayAlpha = getGrayAlpha(theme, mode);
    const activeColor = color || theme.accentColor;
    const effectiveHighContrast = highContrast ?? Boolean(theme.highContrast);
    const variantColors = getVariantColors(theme, activeColor, mode, variant, effectiveHighContrast);

    const checkAnim = useRef(new Animated.Value(isActive ? 1 : 0)).current;
    useEffect(() => {
      const target = isActive ? 1 : 0;
      if (reducedMotion) {
        checkAnim.setValue(target);
        return;
      }
      const anim = Animated.spring(checkAnim, {
        toValue: target,
        tension: theme.motion.springs.snappy.tension,
        friction: theme.motion.springs.snappy.friction,
        useNativeDriver: true,
      });
      anim.start();
      return () => anim.stop();
    }, [
      isActive,
      reducedMotion,
      checkAnim,
      theme.motion.springs.snappy.tension,
      theme.motion.springs.snappy.friction,
    ]);

    const sizeValues = useMemo(() => {
      switch (Number(size)) {
        case 1:
          return {
            boxSize: 18,
            radius: 5,
            checkW: 5,
            checkH: 9,
            stroke: 1.75,
            fontSize: theme.typography.fontSizes[1].fontSize,
            gap: theme.space[2],
          };
        case 3:
          return {
            boxSize: 26,
            radius: 7,
            checkW: 7,
            checkH: 13,
            stroke: 2.25,
            fontSize: theme.typography.fontSizes[3].fontSize,
            gap: theme.space[3],
          };
        case 2:
        default:
          return {
            boxSize: 22,
            radius: 6,
            checkW: 6,
            checkH: 11,
            stroke: 2,
            fontSize: theme.typography.fontSizes[2].fontSize,
            gap: theme.space[2],
          };
      }
    }, [size, theme.typography.fontSizes, theme.space]);

    const handlePress = () => {
      if (!disabled) {
        const newChecked = isControlled ? !checked : !internalChecked;
        if (isControlled) {
          onCheckedChange?.(!checked);
        } else {
          setInternalChecked(newChecked);
          onCheckedChange?.(newChecked);
        }
        if (globalHaptics && hapticFeedback) {
          triggerHaptic(newChecked ? 'toggleOn' : 'toggleOff');
        }
      }
    };

    const boxStyle: ViewStyle = {
      width: sizeValues.boxSize,
      height: sizeValues.boxSize,
      borderRadius: sizeValues.radius,
      borderCurve: 'continuous',
      borderWidth: 1.25,
      borderColor: isActive ? variantColors.borderColor : isDark ? grayAlpha[7] : grayAlpha[8],
      backgroundColor: isActive
        ? variantColors.backgroundColor
        : isDark
          ? grayScale[2]
          : 'transparent',
      justifyContent: 'center',
      alignItems: 'center',
      opacity: disabled ? 0.45 : 1,
    };

    const checkScale = checkAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.55, 1],
    });

    const labelStyle = {
      color: grayScale[12],
      fontSize: sizeValues.fontSize,
    };

    return (
      <AnimatedPressable
        ref={ref}
        style={styles.container}
        onPress={handlePress}
        disabled={disabled}
        accessibilityRole="checkbox"
        accessibilityLabel={accessibilityLabel || label}
        accessibilityHint={
          accessibilityHint || (indeterminate ? 'Partially selected' : 'Toggle checkbox')
        }
        accessibilityState={{ checked: isChecked ? true : indeterminate ? 'mixed' : false, disabled }}
        pressedScale={0.94}
        pressedOpacity={0.9}
        animationDuration={90}
        hapticFeedback={false}
        {...rest}
      >
        <View style={[styles.checkbox, boxStyle]}>
          {isActive ? (
            <Animated.View
              style={[
                styles.icon,
                {
                  opacity: checkAnim,
                  transform: [{ scale: checkScale }],
                },
              ]}
            >
              {indeterminate ? (
                <View
                  style={{
                    width: Math.round(sizeValues.boxSize * 0.5),
                    height: sizeValues.stroke,
                    backgroundColor: variantColors.textColor,
                    borderRadius: 2,
                  }}
                />
              ) : (
                <View
                  style={{
                    width: sizeValues.checkW,
                    height: sizeValues.checkH,
                    borderRightWidth: sizeValues.stroke,
                    borderBottomWidth: sizeValues.stroke,
                    borderColor: variantColors.textColor,
                    borderRadius: 1,
                    transform: [{ translateY: -1.5 }, { rotate: '45deg' }],
                  }}
                />
              )}
            </Animated.View>
          ) : null}
        </View>
        {label ? (
          <Text style={[styles.label, labelStyle, { marginLeft: sizeValues.gap }]}>{label}</Text>
        ) : null}
      </AnimatedPressable>
    );
  }
);

Checkbox.displayName = 'Checkbox';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {},
});

export { Checkbox };
export type { CheckboxProps };
