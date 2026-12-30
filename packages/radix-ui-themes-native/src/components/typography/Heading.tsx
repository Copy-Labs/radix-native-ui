import type { Color, ColorValue, FontWeightKey } from '../../theme/types';
import React, { useMemo } from 'react';
import { StyleSheet, type StyleProp, type TextStyle, Text as RNText } from 'react-native';
import { Slot } from '../utilities/Slot';
import { Text } from './Text';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getColorScale } from '../../theme/color-helpers';
import { fontWeightToKey, resolveFontForWeight } from '../../theme/typography';
import { toNumericSize, type SizeInput } from '../../utils/size';

type HeadingSize = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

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
   * Heading size (1-9, accepts number or string for Radix web compatibility)
   * @default 4
   */
  size?: SizeInput<HeadingSize>;
  /**
   * Font weight
   * @default 'bold'
   */
  weight?: FontWeightKey;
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
   * Letter spacing override
   */
  letterSpacing?: number;
  /**
   * Enable tabular numerals (`fontVariant: ['tabular-nums']`)
   */
  tabularNums?: boolean;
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
        letterSpacing,
        tabularNums = false,
        opacity,
        ...rest
      },
      ref
    ) => {
      const theme = useTheme();
      const mode = useThemeMode();
      const isDark = mode === 'dark';
      const colors = isDark ? theme.colors.gray.dark : theme.colors.gray;
      const numericSize = (toNumericSize(size) ?? 4) as HeadingSize;
      const fontSizes = theme.typography.fontSizes[numericSize] ?? theme.typography.fontSizes[4];
      const fontWeights = theme.typography.fontWeights;
      const headingFont = theme.typography.fonts.heading;

      const styleFlat = headingFont?.weights && style ? StyleSheet.flatten(style) : undefined;
      const effectiveWeight =
        (!fontFamily && !styleFlat?.fontFamily && styleFlat?.fontWeight
          ? fontWeightToKey(styleFlat.fontWeight)
          : undefined) ?? weight;

      const resolvedFont = resolveFontForWeight(
        headingFont,
        effectiveWeight,
        fontWeights,
        fontFamily,
        {
          useTokenDefaultWeight: true,
        }
      );
      const mappedWeightOverride: TextStyle | undefined =
        headingFont?.weights &&
        !fontFamily &&
        !styleFlat?.fontFamily &&
        resolvedFont.fontFamily !== undefined
          ? { fontFamily: resolvedFont.fontFamily, fontWeight: undefined }
          : undefined;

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
          letterSpacing: letterSpacing ?? fontSizes.letterSpacing,
          ...(resolvedFont.fontFamily !== undefined && { fontFamily: resolvedFont.fontFamily }),
          ...(resolvedFont.fontWeight !== undefined && { fontWeight: resolvedFont.fontWeight }),
          fontStyle: headingFont.fontStyle,
          textAlign: align,
          color: textColor,
          ...(tabularNums && { fontVariant: ['tabular-nums'] as TextStyle['fontVariant'] }),
          opacity,
        }),
        [
          fontSizes,
          letterSpacing,
          resolvedFont.fontFamily,
          resolvedFont.fontWeight,
          headingFont.fontStyle,
          align,
          textColor,
          tabularNums,
          opacity,
        ]
      );

      const resolvedNumberOfLines = truncate ? (numberOfLines ?? 1) : numberOfLines;
      const Comp = asChild ? Slot : Text;

      return (
        <Comp
          ref={ref}
          accessibilityRole="header"
          style={mappedWeightOverride ? [textStyle, style, mappedWeightOverride] : [textStyle, style]}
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
