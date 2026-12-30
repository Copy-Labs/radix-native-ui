import React, { useMemo } from 'react';
import { StyleSheet, type StyleProp, ViewStyle, TextStyle } from 'react-native';
import { View } from '../primitives';
import { Text } from '../typography';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import type { Color, RadiusSize } from '../../theme';
import {
  getVariantColors,
} from '../../theme/color-helpers';
import { toNumericSize, type SizeInput } from '../../utils/size';

interface BadgeProps {
  /**
   * Badge content
   */
  children: React.ReactNode;
  /**
   * Badge variant
   * @default 'soft'
   */
  variant?: 'solid' | 'soft' | 'surface' | 'outline';
  /**
   * Color scheme for the badge
   * @default undefined (uses theme's accentColor)
   */
  color?: Color;
  /**
   * Radius variant mode for accessibility
   * @default 'medium'
   */
  radius?: RadiusSize;
  /**
   * Badge size (1-4, accepts number or string)
   * @default 2
   */
  size?: SizeInput<1 | 2 | 3 | 4>;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Accessibility label
   */
  accessibilityLabel?: string;
}

const Badge = React.forwardRef<any, BadgeProps>(
  (
    {
      children,
      variant = 'soft',
      color,
      radius = 'medium',
      size = 2,
      highContrast,
      style,
      accessibilityLabel,
      ...rest
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const resolvedHighContrast = highContrast ?? theme.highContrast ?? false;
    const numericSize = toNumericSize(size) ?? 2;
    const radii = theme.radii[radius] ?? theme.radii.medium;
    const selectedRadius = radius || theme.radius;

    const activeColor = color || theme.accentColor;

    const sizeValues = useMemo(
      () => {
        switch (numericSize) {
          case 1:
            return {
              paddingVertical: 0.5,
              paddingHorizontal: 6,
              fontSize: theme.typography.fontSizes[1].fontSize,
              borderRadius: selectedRadius === 'full' ? 9999 : radii,
            };
          case 2:
            return {
              paddingVertical: 1,
              paddingHorizontal: 6,
              fontSize: theme.typography.fontSizes[1].fontSize,
              borderRadius: selectedRadius === 'full' ? 9999 : radii,
            };
          case 3:
          default:
            return {
              paddingVertical: 3,
              paddingHorizontal: 8,
              fontSize: theme.typography.fontSizes[2].fontSize,
              borderRadius: selectedRadius === 'full' ? 9999 : radii,
            };
          case 4:
            return {
              paddingVertical: 6,
              paddingHorizontal: 12,
              fontSize: theme.typography.fontSizes[3].fontSize,
              borderRadius: selectedRadius === 'full' ? 9999 : radii,
            };
        }
      },
      [numericSize, theme.typography.fontSizes, selectedRadius, radii]
    );

    // Get colors based on variant and mode using the helper function
    const variantColors = getVariantColors(theme, activeColor, mode, variant, resolvedHighContrast);

    const badgeStyle: ViewStyle = {
      backgroundColor: variantColors.backgroundColor,
      borderColor: variantColors.borderColor,
      borderWidth: variant === 'outline' || variant === 'surface' ? 1 : 0,
      borderRadius: sizeValues.borderRadius,
      ...(selectedRadius !== 'full' && sizeValues.borderRadius > 0 ? { borderCurve: 'continuous' as const } : {}),
      paddingVertical: sizeValues.paddingVertical,
      paddingHorizontal: sizeValues.paddingHorizontal,
      alignItems: 'center',
      justifyContent: 'center',
    };

    const textStyle: TextStyle = {
      color: variantColors.textColor,
      fontSize: sizeValues.fontSize,
      lineHeight: numericSize === 1 ? sizeValues.fontSize * 1.3 : sizeValues.fontSize * 1.6,
    };

    return (
      <View
        ref={ref}
        style={[styles.badge, badgeStyle, style]}
        accessibilityLabel={accessibilityLabel || (typeof children === 'string' ? children : 'Badge')}
        accessibilityRole="none"
        {...rest}
      >
        {typeof children === 'string' ||
        typeof children === 'number' ||
        (Array.isArray(children) &&
          children.some((c) => typeof c === 'string' || typeof c === 'number')) ? (
          // Text primitives (incl. mixed arrays like `{count} messages`) must be
          // wrapped in a Text host element; raw strings inside the badge View
          // crash with "Text strings must be rendered within a <Text> component".
          <Text weight="medium" style={[textStyle]}>
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
    );
  }
);

Badge.displayName = 'Badge';

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    fontWeight: '500',
  },
});

export { Badge };
export type { BadgeProps };
