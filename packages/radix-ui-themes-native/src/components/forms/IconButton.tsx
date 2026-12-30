import React from 'react';
import { type ViewStyle } from 'react-native';
import { ActivityIndicator } from '../primitives';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getGrayAlpha, getVariantColors } from '../../theme/color-helpers';
import AnimatedPressable from '../../components/primitives/AnimatedPressable';
import type { Color, RadiusSize } from '../../theme';
import { toNumericSize, type SizeInput } from '../../utils/size';

interface IconButtonProps {
  /**
   * Icon component to render as children
   */
  children?: React.ReactNode;
  /**
   * Style prop for the IconButton
   */
  style?: ViewStyle;
  /**
   * Button variant
   * @default 'solid'
   */
  variant?: 'surface' | 'solid' | 'soft' | 'outline' | 'ghost';
  /**
   * Color scheme for the button
   * @default undefined (uses theme's accentColor)
   */
  color?: Color;
  /**
   * Button size (accepts 1–4 or '1'–'4')
   * @default 2
   */
  size?: SizeInput<1 | 2 | 3 | 4>;
  /**
   * Border radius override (uses iOS continuous squircle curve when non-pill)
   */
  radius?: RadiusSize;
  /**
   * Merge props onto the child element
   * @default false
   */
  asChild?: boolean;
  /**
   * Whether the button is disabled
   */
  disabled?: boolean;
  /**
   * Whether the button is in loading state
   */
  loading?: boolean;
  /**
   * Callback when button is pressed
   */
  onPress?: (event: import('react-native').GestureResponderEvent) => void;
  /**
   * Callback when button is long-pressed
   */
  onLongPress?: (event: import('react-native').GestureResponderEvent) => void;
  /**
   * Duration (in milliseconds) before onLongPress is called
   * @default 500
   */
  delayLongPress?: number;
  /**
   * Accessibility label (required for accessibility)
   */
  accessibilityLabel: string;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Enable haptic feedback on press
   * @default true (inherited from AnimatedPressable)
   */
  hapticFeedback?: boolean;
}

const IconButton = React.forwardRef<React.ElementRef<typeof AnimatedPressable>, IconButtonProps>(
  (
    {
      children,
      style = {},
      variant = 'solid',
      color,
      size = 2,
      radius,
      asChild = false,
      disabled,
      loading,
      onPress,
      accessibilityLabel,
      highContrast,
      hapticFeedback,
      ...rest
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const grayAlpha = getGrayAlpha(theme, mode);
    const numericSize: 1 | 2 | 3 | 4 = toNumericSize(size) ?? 2;
    const selectedRadius = radius || theme.radius;
    const rawRadius = theme.radii[selectedRadius] ?? theme.radii.medium;
    const activeColor = color || theme.accentColor;

    const resolvedHighContrast = highContrast ?? theme.highContrast ?? false;
    const variantColors = getVariantColors(theme, activeColor, mode, variant, resolvedHighContrast);

    const resolveRadius = (minSquircle: number) => {
      if (selectedRadius === 'full') return 9999;
      if (selectedRadius === 'none') return 0;
      if (selectedRadius === 'small') return Math.max(6, rawRadius);
      return Math.max(minSquircle, rawRadius);
    };

    const sizeValues = (() => {
      switch (numericSize) {
        case 1:
          return { size: 32, iconSize: 16, borderRadius: resolveRadius(9) };
        case 3:
          return { size: 48, iconSize: 22, borderRadius: resolveRadius(14) };
        case 4:
          return { size: 56, iconSize: 26, borderRadius: resolveRadius(16) };
        case 2:
        default:
          return { size: 40, iconSize: 20, borderRadius: resolveRadius(12) };
      }
    })();

    const isDisabled = Boolean(disabled || loading);

    const buttonStyle: ViewStyle = {
      width: sizeValues.size,
      height: sizeValues.size,
      backgroundColor: disabled ? grayAlpha['3'] : variantColors.backgroundColor,
      borderColor: variantColors.borderColor,
      borderWidth: variant === 'outline' || variant === 'surface' ? 1 : 0,
      borderRadius: sizeValues.borderRadius,
      ...(selectedRadius !== 'full' && sizeValues.borderRadius > 0
        ? { borderCurve: 'continuous' as const }
        : null),
      opacity: disabled ? 0.5 : 1,
      alignItems: 'center',
      justifyContent: 'center',
    };

    // Handle asChild pattern - merge props onto child element
    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<any>;
      return React.cloneElement(child, {
        ref,
        style: [buttonStyle, style, child.props.style],
        onPress: isDisabled ? undefined : child.props.onPress || onPress,
        disabled: isDisabled || child.props.disabled,
        accessibilityRole: 'button',
        accessibilityLabel,
        accessibilityState: { disabled: isDisabled, busy: Boolean(loading) },
        ...rest,
        ...child.props,
      });
    }

    return (
      <AnimatedPressable
        ref={ref}
        style={[buttonStyle, style]}
        onPress={isDisabled ? undefined : onPress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled: isDisabled, busy: Boolean(loading) }}
        pressedScale={0.95}
        pressedOpacity={0.9}
        animationDuration={100}
        hapticFeedback={hapticFeedback}
        {...rest}
      >
        {loading ? (
          <ActivityIndicator size="small" color={variantColors.textColor} />
        ) : React.isValidElement<{ size?: number; color?: string }>(children) ? (
          React.cloneElement(children, {
            size: children.props?.size || sizeValues.iconSize,
            color: children.props?.color || variantColors.textColor,
          })
        ) : (
          children
        )}
      </AnimatedPressable>
    );
  }
);

IconButton.displayName = 'IconButton';

export { IconButton };
export type { IconButtonProps };
