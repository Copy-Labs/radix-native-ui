import type { Color, ColorValue } from '../../theme/types';
import React, { useMemo } from 'react';
import { type StyleProp, type TextStyle, Text as RNText } from 'react-native';
import { Slot } from '../utilities/Slot';
import { Text } from './Text';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getColorScale } from '../../theme/color-helpers';

interface HeadingProps {
  /**
   * Whether to merge props onto the immediate child
   */
  asChild?: boolean;
  /**
   * Children components
   */
  children?: React.ReactNode;
  /**
   * Style prop for the Heading
   */
  style?: StyleProp<TextStyle>;
  /**
   * Heading size (1-5)
   * @default 4
   */
  size?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  /**
   * Font weight
   * @default 'bold'
   */
  weight?: 'light' | 'regular' | 'medium' | 'bold';
  /**
   * Text align
   */
  align?: 'left' | 'center' | 'right';
  /**
   * Text color
   */
  color?: ColorValue;
  /**
   * Whether to truncate text
   */
  truncate?: boolean;
  /**
   * Number of lines for truncation
   */
  numberOfLines?: number;
  /**
   * Font family override
   */
  fontFamily?: string;
  /**
   * Opacity
   */
  opacity?: number;
}

const Heading = React.memo(
  React.forwardRef<React.ComponentRef<typeof RNText>, HeadingProps>(
    (
      {
        asChild = false,
        children,
        style = {},
        size = 4,
        weight = 'bold',
        align,
        color,
        truncate,
        numberOfLines,
        fontFamily,
        opacity,
        ...rest
      },
      ref
    ) => {
      const theme = useTheme();
      const mode = useThemeMode();
      const isDark = mode === 'dark';
      const colors = isDark ? theme.colors.gray.dark : theme.colors.gray;
      const fontSizes = theme.typography.fontSizes[size];
      const fontWeights = theme.typography.fontWeights;
      const headingFont = theme.typography.fonts.heading;

      const isThemeColor = Boolean(
        color &&
          color in theme.colors &&
          typeof (theme.colors as unknown as Record<string, Record<string, unknown>>)[color]?.['11'] === 'string' &&
          'dark' in ((theme.colors as unknown as Record<string, Record<string, unknown>>)[color] || {})
      );
      const textColor = isThemeColor
        ? getColorScale(theme, color as Color, mode)['11']
        : color || colors[12];

      const textStyle: TextStyle = useMemo(
        () => ({
          fontSize: fontSizes.fontSize,
          lineHeight: fontSizes.lineHeight,
          letterSpacing: fontSizes.letterSpacing,
          fontFamily: fontFamily || headingFont.fontFamily,
          fontWeight: fontWeights[weight] || headingFont.fontWeight,
          fontStyle: headingFont.fontStyle,
          textAlign: align,
          color: textColor,
          opacity,
        }),
        [fontSizes, fontFamily, headingFont, fontWeights, weight, align, textColor, opacity]
      );

      const resolvedNumberOfLines = truncate ? (numberOfLines ?? 1) : numberOfLines;
      const Comp = asChild ? Slot : Text;

      return (
        <Comp
          ref={ref}
          accessibilityRole="header"
          style={[textStyle, style]}
          numberOfLines={resolvedNumberOfLines}
          {...rest}
        >
          {children}
        </Comp>
      );
    }
  )
);

Heading.displayName = 'Heading';

export { Heading };
export type { HeadingProps };
