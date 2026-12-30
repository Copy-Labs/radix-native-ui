import type { SizeInput } from '../../utils/size';
import React, { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, StyleSheet, type ViewStyle } from 'react-native';
import { View } from '../primitives';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { Text } from '../typography/Text';
import { type Color, getVariantColors } from '../../theme';
import { getGrayAlpha } from '../../theme/color-helpers';
import AnimatedPressable from '../../components/primitives/AnimatedPressable';
import { triggerHaptic } from '../../utils';

interface RadioProps {
  /**
   * Whether the radio is checked by default (uncontrolled mode)
   */
  defaultChecked?: boolean;
  /**
   * Value of this radio button
   */
  value: string;
  /**
   * Currently selected value in the group
   */
  selected?: boolean;
  /**
   * Callback when radio is selected
   */
  onSelect?: (value: string) => void;
  /**
   * Whether the radio is disabled
   */
  disabled?: boolean;
  /**
   * Size variant
   * @default 2
   */
  size?: SizeInput<1 | 2 | 3>;
  /**
   * Custom color for selected state
   */
  color?: Color;
  /**
   * Label text displayed next to the radio
   */
  label?: string;
  /**
   * Custom content displayed next to the radio (overrides label)
   */
  children?: ReactNode;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Radio variant
   * @default 'solid'
   */
  variant?: 'solid' | 'soft' | 'surface' | 'outline';
  /**
   * Accessibility label
   */
  accessibilityLabel?: string;
  /**
   * Accessibility hint
   */
  accessibilityHint?: string;
  /**
   * Enable haptic feedback on select
   * @default true
   */
  hapticFeedback?: boolean;
}

const Radio = React.forwardRef<React.ComponentRef<typeof AnimatedPressable>, RadioProps>(
  (
    {
      defaultChecked,
      value,
      selected,
      onSelect,
      disabled = false,
      size = '2',
      variant = 'solid',
      color,
      label,
      children,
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
    const variantColors = getVariantColors(theme, activeColor, mode, variant, effectiveHighContrast);

    const [isInternallySelected, setIsInternallySelected] = React.useState(defaultChecked ?? false);
    const isSelected = selected !== undefined ? selected : isInternallySelected;

    const dotAnim = useRef(new Animated.Value(isSelected ? 1 : 0)).current;
    useEffect(() => {
      const target = isSelected ? 1 : 0;
      if (reducedMotion) {
        dotAnim.setValue(target);
        return;
      }
      const anim = Animated.spring(dotAnim, {
        toValue: target,
        tension: theme.motion.springs.snappy.tension,
        friction: theme.motion.springs.snappy.friction,
        useNativeDriver: true,
      });
      anim.start();
      return () => anim.stop();
    }, [
      isSelected,
      reducedMotion,
      dotAnim,
      theme.motion.springs.snappy.tension,
      theme.motion.springs.snappy.friction,
    ]);

    const sizeValues = useMemo(() => {
      switch (Number(size)) {
        case 1:
          return {
            boxSize: 18,
            innerSize: 7,
            fontSize: theme.typography.fontSizes[1].fontSize,
            gap: theme.space[2],
          };
        case 3:
          return {
            boxSize: 26,
            innerSize: 11,
            fontSize: theme.typography.fontSizes[3].fontSize,
            gap: theme.space[3],
          };
        case 2:
        default:
          return {
            boxSize: 22,
            innerSize: 9,
            fontSize: theme.typography.fontSizes[2].fontSize,
            gap: theme.space[2],
          };
      }
    }, [size, theme.typography.fontSizes, theme.space]);

    const handlePress = () => {
      if (!disabled) {
        if (onSelect) {
          onSelect(value);
        }
        if (selected === undefined) {
          setIsInternallySelected(true);
        }
        if (globalHaptics && hapticFeedback) {
          triggerHaptic('toggleOn');
        }
      }
    };

    const outerStyle: ViewStyle = {
      width: sizeValues.boxSize,
      height: sizeValues.boxSize,
      borderRadius: sizeValues.boxSize / 2,
      borderWidth: 1.25,
      borderColor: isSelected
        ? disabled
          ? grayScale[8]
          : variantColors.borderColor
        : variant === 'soft'
          ? variantColors.borderColor
          : isDark
            ? grayAlpha[7]
            : grayAlpha[8],
      backgroundColor: isSelected
        ? disabled
          ? variant === 'solid'
            ? grayScale[8]
            : grayScale[4]
          : variantColors.backgroundColor
        : variant === 'soft'
          ? variantColors.backgroundColor
          : isDark
            ? grayScale[2]
            : 'transparent',
      opacity: disabled ? 0.45 : 1,
      justifyContent: 'center',
      alignItems: 'center',
    };

    const innerStyle: Animated.WithAnimatedValue<ViewStyle> = {
      width: sizeValues.innerSize,
      height: sizeValues.innerSize,
      borderRadius: sizeValues.innerSize / 2,
      backgroundColor: disabled
        ? variant === 'solid'
          ? grayScale[2]
          : grayScale[8]
        : variantColors.textColor,
      opacity: dotAnim,
      transform: [{ scale: dotAnim }],
    };

    const labelStyle = {
      color: grayScale[12],
      fontSize: sizeValues.fontSize,
      marginLeft: sizeValues.gap,
    };

    return (
      <AnimatedPressable
        ref={ref}
        style={styles.container}
        onPress={handlePress}
        disabled={disabled}
        accessibilityRole="radio"
        accessibilityLabel={accessibilityLabel || label}
        accessibilityHint={accessibilityHint || 'Select option'}
        accessibilityState={{ checked: isSelected, disabled }}
        pressedScale={0.94}
        pressedOpacity={0.9}
        animationDuration={90}
        hapticFeedback={false}
        {...rest}
      >
        <View style={[styles.radioOuter, outerStyle]}>
          <Animated.View style={[styles.radioInner, innerStyle]} />
        </View>
        {children ? (
          <View style={[styles.content, { marginLeft: sizeValues.gap }]}>{children}</View>
        ) : label ? (
          <Text style={labelStyle}>{label}</Text>
        ) : null}
      </AnimatedPressable>
    );
  }
);

Radio.displayName = 'Radio';

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioOuter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {},
  content: {
    flex: 1,
  },
});

export { Radio };
export type { RadioProps };
