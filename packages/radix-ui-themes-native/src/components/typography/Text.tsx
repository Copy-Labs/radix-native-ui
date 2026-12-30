import type { Color, ColorValue, FontWeightKey } from '../../theme/types';
import React, { useMemo } from 'react';
import {
  StyleSheet,
  type StyleProp,
  type TextProps as RNTextProps,
  type TextStyle,
  Text as RNText,
} from 'react-native';
import { Slot } from '../utilities/Slot';
import { PrimitiveText as RnText } from '../primitives';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getColorScale } from '../../theme/color-helpers';
import { fontWeightToKey, resolveFontForWeight } from '../../theme/typography';
import { toNumericSize, type SizeInput } from '../../utils/size';

type TextSize = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

interface TextProps extends Omit<RNTextProps, 'style' | 'children'> {
  /**
   * Whether to merge props onto the immediate child
   */
  asChild?: boolean;
  /**
   * Children components
   */
  children?: React.ReactNode;
  /**
   * Style prop for the Text
   */
  style?: StyleProp<TextStyle>;
  /**
   * Text size (1-9, accepts number or string for Radix web compatibility)
   * @default 3
   */
  size?: SizeInput<TextSize>;
  /**
   * Font weight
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
  truncate?: boolean | 'character' | 'token';
  /**
   * Number of lines for truncation
   */
  numberOfLines?: number;
  /**
   * Font family override
   */
  fontFamily?: string;
  /**
   * Font style (normal or italic)
   */
  fontStyle?: 'normal' | 'italic';
  /**
   * Line height
   */
  lineHeight?: number;
  /**
   * Letter spacing
   */
  letterSpacing?: number;
  /**
   * Text decoration line
   */
  textDecorationLine?: 'none' | 'underline' | 'line-through' | 'underline line-through';
  /**
   * Enable tabular numerals (`fontVariant: ['tabular-nums']`) for aligned prices, counters, and timers.
   */
  tabularNums?: boolean;
  /**
   * Opacity
   */
  opacity?: number;
}

const TextComponent = React.memo(
  React.forwardRef<React.ComponentRef<typeof RNText>, TextProps>(
    (
      {
        asChild = false,
        children,
        style,
        size = 3,
        weight,
        align,
        color,
        truncate,
        numberOfLines,
        fontFamily,
        fontStyle,
        lineHeight,
        letterSpacing,
        textDecorationLine,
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
      const numericSize = (toNumericSize(size) ?? 3) as TextSize;
      const fontSizes = theme.typography.fontSizes[numericSize] ?? theme.typography.fontSizes[3];
      const fontWeights = theme.typography.fontWeights;
      const bodyFont = theme.typography.fonts.body;

      // When theme configures a per-weight font-family map (e.g. Inter on Android),
      // also honor `style.fontWeight` if passed via style so no component or caller
      // accidentally combines a mapped face with numeric fontWeight (which causes
      // Android to fall back to Roboto).
      const styleFlat = bodyFont?.weights && style ? StyleSheet.flatten(style) : undefined;
      const effectiveWeight =
        weight ??
        (!fontFamily && !styleFlat?.fontFamily
          ? fontWeightToKey(styleFlat?.fontWeight)
          : undefined);

      // Resolve custom font face + weight (prevents Roboto fallback on Android)
      const resolvedFont = resolveFontForWeight(
        bodyFont,
        effectiveWeight,
        fontWeights,
        fontFamily
      );
      const mappedWeightOverride: TextStyle | undefined =
        bodyFont?.weights &&
        !fontFamily &&
        !styleFlat?.fontFamily &&
        resolvedFont.fontFamily !== undefined
          ? { fontFamily: resolvedFont.fontFamily, fontWeight: undefined }
          : undefined;

      // Determine text color (mode-aware for Radix theme tokens, pass-through for custom color strings)
      const isThemeColor = Boolean(
        color &&
          color in theme.colors &&
          typeof (theme.colors as unknown as Record<string, Record<string, unknown>>)[color]?.['11'] === 'string' &&
          'dark' in ((theme.colors as unknown as Record<string, Record<string, unknown>>)[color] || {})
      );
      const textColor = isThemeColor
        ? getColorScale(theme, color as Color, mode)['11']
        : color || colors[12];

      // Determine truncation
      const truncateLines = truncate
        ? typeof truncate === 'number'
          ? truncate
          : (numberOfLines ?? 1)
        : numberOfLines;

      const textStyle: TextStyle = useMemo(
        () => ({
          fontSize: fontSizes.fontSize,
          lineHeight: lineHeight ?? fontSizes.lineHeight,
          letterSpacing: letterSpacing ?? fontSizes.letterSpacing,
          ...(resolvedFont.fontFamily !== undefined && { fontFamily: resolvedFont.fontFamily }),
          ...(resolvedFont.fontWeight !== undefined && { fontWeight: resolvedFont.fontWeight }),
          fontStyle,
          textAlign: align,
          color: textColor,
          textDecorationLine,
          ...(tabularNums && { fontVariant: ['tabular-nums'] as TextStyle['fontVariant'] }),
          opacity,
        }),
        [
          fontSizes,
          lineHeight,
          letterSpacing,
          resolvedFont.fontFamily,
          resolvedFont.fontWeight,
          fontStyle,
          align,
          textColor,
          textDecorationLine,
          tabularNums,
          opacity,
        ]
      );

      const Comp = asChild ? Slot : RnText;

      return (
        <Comp
          ref={ref}
          style={mappedWeightOverride ? [textStyle, style, mappedWeightOverride] : [textStyle, style]}
          numberOfLines={truncateLines}
          {...rest}
        >
          {children}
        </Comp>
      );
    }
  )
);

TextComponent.displayName = 'Text';

export { TextComponent as Text };
export type { TextProps };
