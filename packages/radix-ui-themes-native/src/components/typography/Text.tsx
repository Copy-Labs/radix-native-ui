import type { Color, ColorValue } from '../../theme/types';
import React, { useMemo } from 'react';
import { type StyleProp, type TextProps as RNTextProps, type TextStyle, Text as RNText } from 'react-native';
import { Slot } from '../utilities/Slot';
import { PrimitiveText as RnText } from '../primitives';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getColorScale } from '../../theme/color-helpers';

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
   * Text size (1-9)
   * @default 3
   */
  size?: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  /**
   * Font weight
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
  truncate?: boolean | 'character' | 'token';
  /**
   * Number of lines for truncation
   */
  numberOfLines?: number;
  /**
   * Font family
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

      // Determine font weight
      const fontWeight = weight ? fontWeights[weight] : undefined;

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
          fontFamily,
          fontWeight,
          fontStyle,
          textAlign: align,
          color: textColor,
          textDecorationLine,
          opacity,
        }),
        [
          fontSizes,
          lineHeight,
          letterSpacing,
          fontFamily,
          fontWeight,
          fontStyle,
          align,
          textColor,
          textDecorationLine,
          opacity,
        ]
      );

      const Comp = asChild ? Slot : RnText;

      return (
        <Comp ref={ref} style={[textStyle, style]} numberOfLines={truncateLines} {...rest}>
          {children}
        </Comp>
      );
    }
  )
);

TextComponent.displayName = 'Text';

export { TextComponent as Text };
export type { TextProps };
