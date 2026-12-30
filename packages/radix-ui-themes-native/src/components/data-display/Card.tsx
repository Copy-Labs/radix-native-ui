import React, { type ReactNode, useMemo } from 'react';
import {
  Platform,
  StyleSheet,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { View } from '../primitives';
import AnimatedPressable from '../primitives/AnimatedPressable';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getGrayAlpha, getVariantColors } from '../../theme/color-helpers';
import { getShadow } from '../../theme/shadows';
import type { Color, RadiusSize } from '../../theme';
import { toNumericSize, type SizeInput } from '../../utils/size';

interface CardProps {
  /**
   * Whether to merge props onto the immediate child
   */
  asChild?: boolean;
  /**
   * Color scheme for the card
   * @default undefined (uses theme's accentColor)
   */
  color?: Color;
  /**
   * Card content
   */
  children: ReactNode;
  /**
   * Radius variant mode
   * @default 'medium'
   */
  radius?: RadiusSize;
  /**
   * Card size (affects padding; 1-4, accepts number or string)
   * @default 2
   */
  size?: SizeInput<1 | 2 | 3 | 4>;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Card variant
   * @default 'solid'
   */
  variant?: 'solid' | 'soft' | 'surface' | 'classic' | 'outline' | 'ghost';
  /**
   * Press handler — when provided, Card automatically renders as an AnimatedPressable
   * with tactile scale/opacity feedback, haptics, and web focus/hover polish.
   */
  onPress?: (event: GestureResponderEvent) => void;
  /**
   * Long-press handler — also upgrades Card to AnimatedPressable.
   */
  onLongPress?: (event: GestureResponderEvent) => void;
  /**
   * Disable press interaction when `onPress`/`onLongPress` is provided.
   */
  disabled?: boolean;
  /**
   * Enable/disable haptic feedback on pressable cards. @default true
   */
  hapticFeedback?: boolean;
  /**
   * Pressed scale for pressable cards. @default 0.98
   */
  pressedScale?: number;
  /**
   * Accessible label for pressable cards.
   */
  accessibilityLabel?: string;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Optional testID
   */
  testID?: string;
}

interface CardFooterProps {
  children: ReactNode;
  /**
   * Whether to separate footer with a border
   */
  separate?: boolean;
}

interface CardComponent extends React.ForwardRefExoticComponent<CardProps & React.RefAttributes<any>> {
  Footer: React.FC<CardFooterProps>;
}

const Card = React.forwardRef<any, CardProps>(
  (
    {
      asChild = false,
      children,
      color,
      radius,
      size = 2,
      highContrast,
      variant = 'solid',
      onPress,
      onLongPress,
      disabled = false,
      hapticFeedback = true,
      pressedScale = 0.98,
      accessibilityLabel,
      style,
      testID,
      ...rest
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const isDark = mode === 'dark';
    const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
    const grayAlpha = getGrayAlpha(theme, mode);
    const activeColor = color || theme.accentColor;
    const selectedRadius = radius || theme.radius;
    const radii = theme.radii[selectedRadius] ?? theme.radii.medium;
    const resolvedHighContrast = highContrast ?? theme.highContrast ?? false;
    const numericSize = toNumericSize(size) ?? 2;
    const baseVariant = variant === 'classic' ? 'surface' : variant;
    const variantColors = getVariantColors(theme, activeColor, mode, baseVariant, resolvedHighContrast);

    const sizeValues = useMemo(() => {
      switch (numericSize) {
        case 1:
          return { padding: theme.space[3] };
        case 2:
        default:
          return { padding: theme.space[4] };
        case 3:
          return { padding: theme.space[5] };
        case 4:
          return { padding: theme.space[6] };
      }
    }, [numericSize, theme.space]);

    const crispBorderColor = isDark ? grayScale['5'] : grayScale['4'];
    const classicShadow = variant === 'classic' ? getShadow(2, isDark) : null;

    const variantStyles: ViewStyle = useMemo(() => {
      switch (variant) {
        case 'classic':
          return {
            backgroundColor: color ? variantColors.backgroundColor : isDark ? grayScale['2'] : '#ffffff',
            borderColor: color ? variantColors.borderColor : crispBorderColor,
            borderWidth: 1,
            ...(classicShadow
              ? {
                  ...classicShadow,
                  // Avoid muddy Android hardware elevation on dark surfaces
                  ...(Platform.OS === 'android' && isDark ? { elevation: 0 } : null),
                }
              : null),
          };
        case 'surface':
          return {
            backgroundColor: color ? variantColors.backgroundColor : isDark ? grayScale['2'] : '#ffffff',
            borderColor: color ? variantColors.borderColor : crispBorderColor,
            borderWidth: 1,
          };
        case 'soft':
          return {
            backgroundColor: color ? variantColors.backgroundColor : isDark ? grayAlpha['2'] : grayAlpha['3'],
            borderColor: 'transparent',
            borderWidth: 0,
          };
        case 'outline':
          return {
            backgroundColor: 'transparent',
            borderColor: color ? variantColors.borderColor : isDark ? grayScale['6'] : grayScale['5'],
            borderWidth: 1,
          };
        case 'ghost':
          return {
            backgroundColor: 'transparent',
            borderColor: 'transparent',
            borderWidth: 0,
          };
        case 'solid':
        default:
          return {
            backgroundColor: color ? variantColors.backgroundColor : isDark ? grayScale['2'] : grayAlpha['3'],
            borderColor: isDark ? grayScale['4'] : 'transparent',
            borderWidth: isDark ? 1 : 0,
          };
      }
    }, [variant, color, variantColors, isDark, grayScale, grayAlpha, crispBorderColor, classicShadow]);

    const resolvedBorderRadius = selectedRadius === 'full' ? 9999 : radii;

    const cardStyle: ViewStyle = {
      ...variantStyles,
      borderRadius: resolvedBorderRadius,
      ...(selectedRadius !== 'full' && resolvedBorderRadius > 0
        ? { borderCurve: 'continuous' as const }
        : null),
      padding: sizeValues.padding,
      ...(disabled && (onPress || onLongPress) ? { opacity: 0.55 } : null),
    };

    if (asChild) {
      const firstChild = React.Children.only(children);
      if (React.isValidElement<{ style?: StyleProp<ViewStyle>; ref?: React.Ref<any> }>(firstChild)) {
        return React.cloneElement(firstChild, {
          style: [firstChild.props.style, styles.card, cardStyle, style],
          ref,
          ...rest,
        });
      }
      return null;
    }

    if (onPress || onLongPress) {
      return (
        <AnimatedPressable
          ref={ref}
          testID={testID}
          onPress={onPress}
          onLongPress={onLongPress}
          disabled={disabled}
          hapticFeedback={hapticFeedback}
          pressedScale={pressedScale}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ disabled }}
          style={[styles.card, cardStyle, style]}
          {...rest}
        >
          {children}
        </AnimatedPressable>
      );
    }

    return (
      <View
        ref={ref}
        testID={testID}
        style={[styles.card, cardStyle, style]}
        {...rest}
      >
        {children}
      </View>
    );
  }
) as CardComponent;

Card.displayName = 'Card';

// CardFooter sub-component
const CardFooter = ({ children, separate = true }: CardFooterProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;

  return (
    <View
      style={[
        styles.footer,
        separate && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: isDark ? grayScale['5'] : grayScale['4'],
          marginTop: theme.space[4],
          paddingTop: theme.space[4],
        },
      ]}
    >
      {children}
    </View>
  );
};

Card.Footer = CardFooter;

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
});

export { Card };
export type { CardProps, CardFooterProps };
