import React, { type ReactNode, useMemo } from 'react';
import { StyleSheet, type StyleProp, ViewStyle } from 'react-native';
import { View } from '../primitives';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getGrayAlpha, getVariantColors } from '../../theme/color-helpers';
import { Color, RadiusSize } from '../../theme';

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
   * Radius variant mode for accessibility
   * @default 'medium'
   */
  radius?: RadiusSize;
  /**
   * Card size (affects padding)
   * @default 2
   */
  size?: 1 | 2 | 3 | 4;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Card variant
   * @default 'solid'
   */
  variant?: 'solid' | 'soft' | 'surface' | 'outline' | 'ghost';
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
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
      highContrast = false,
      variant = 'solid',
      style,
      ...rest
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const isDark = mode === 'dark';
    const grayAlpha = getGrayAlpha(theme, mode);
    const activeColor = color || theme.accentColor;
    const selectedRadius = radius || theme.radius;
    const radii = theme.radii[selectedRadius] ?? theme.radii.medium;
    const variantColors = getVariantColors(theme, activeColor, mode, variant, highContrast);

    const sizeValues = useMemo(
      () => {
        switch (size) {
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
      },
      [size, theme.space]
    );

    // Get variant styles - using alpha colors for better transparency
    const getVariantStyles = () => {
      switch (variant) {
        case 'surface':
          return {
            backgroundColor: color ? variantColors.backgroundColor : isDark ? grayAlpha['2'] : grayAlpha['2'],
            borderColor: color ? variantColors.borderColor : isDark ? grayAlpha['6'] : grayAlpha['8'],
            borderWidth: 0.5,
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
            borderColor: color ? variantColors.borderColor : isDark ? grayAlpha['6'] : grayAlpha['8'],
            borderWidth: 0.6,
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
            backgroundColor: color ? variantColors.backgroundColor : isDark ? grayAlpha['3'] : grayAlpha['4'],
            borderColor: 'transparent',
            borderWidth: 0,
          };
      }
    };

    const variantStyles = getVariantStyles();

    const cardStyle: ViewStyle = {
      backgroundColor: variantStyles.backgroundColor,
      borderColor: variantStyles.borderColor,
      borderWidth: variantStyles.borderWidth,
      borderRadius: selectedRadius === 'full' ? 9999 : radii,
      padding: sizeValues.padding,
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

    return (
      <View
        ref={ref}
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
  const grayAlpha = getGrayAlpha(theme, mode);

  return (
    <View
      style={[
        styles.footer,
        separate && {
          borderTopWidth: 1,
          borderTopColor: grayAlpha['6'],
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
