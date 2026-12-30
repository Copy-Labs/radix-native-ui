import type { Color, ColorValue } from '../../theme/types';
import React from 'react';
import {
  Linking,
  Platform,
  type GestureResponderEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
  Pressable as RNPressable,
} from 'react-native';
import { Pressable } from '../primitives';
import { Text } from './Text';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getAccentColor, getColorScale } from '../../theme/color-helpers';

interface LinkProps {
  /**
   * Children components
   */
  children?: React.ReactNode;
  /**
   * Style prop for the Link text
   */
  style?: StyleProp<TextStyle>;
  /**
   * Style prop for the outer Pressable container
   */
  containerStyle?: StyleProp<ViewStyle>;
  /**
   * Href for the link (opens with Linking.openURL on press)
   */
  href?: string;
  /**
   * Callback when link is pressed
   */
  onPress?: (event: GestureResponderEvent) => void;
  /**
   * Text color (Radix color token or custom color string)
   */
  color?: ColorValue;
  /**
   * Whether the link is disabled
   */
  disabled?: boolean;
  /**
   * Accessibility label
   */
  accessibilityLabel?: string;
}

const Link = React.forwardRef<React.ComponentRef<typeof RNPressable>, LinkProps>(
  (
    {
      children,
      style,
      containerStyle,
      href,
      onPress,
      color,
      disabled,
      accessibilityLabel,
      ...rest
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const accentScale = getAccentColor(theme, mode);

    const isThemeColor = Boolean(
      color &&
        color in theme.colors &&
        typeof (theme.colors as unknown as Record<string, Record<string, unknown>>)[color]?.['11'] === 'string' &&
        'dark' in ((theme.colors as unknown as Record<string, Record<string, unknown>>)[color] || {})
    );
    const linkColor = isThemeColor
      ? getColorScale(theme, color as Color, mode)['11']
      : color || accentScale[11];

    const textStyle: TextStyle = {
      fontFamily: theme.typography.fonts.body.fontFamily,
      fontWeight: '400',
      fontSize: theme.typography.fontSizes[3].fontSize,
      lineHeight: theme.typography.fontSizes[3].lineHeight,
      color: linkColor,
      textDecorationLine: 'underline',
      opacity: disabled ? 0.5 : 1,
    };

    const handlePress = (event: GestureResponderEvent) => {
      if (!disabled) {
        onPress?.(event);
        // On web, react-native-web's native anchor handles href navigation when
        // no custom preventDefault happened; on native, open via Linking.
        if (href && Platform.OS !== 'web') {
          void Linking.openURL(href).catch(() => {});
        }
      }
    };

    const isPrimitiveChild =
      typeof children === 'string' || typeof children === 'number';

    const webHrefProps =
      Platform.OS === 'web' && href && !disabled
        ? ({ href, hrefAttrs: { rel: 'noopener noreferrer' } } as Record<string, unknown>)
        : undefined;

    return (
      <Pressable
        ref={ref}
        style={[{ backgroundColor: 'transparent', alignSelf: 'flex-start' }, containerStyle]}
        onPress={handlePress}
        disabled={disabled}
        accessibilityRole="link"
        accessibilityLabel={
          accessibilityLabel || (typeof children === 'string' ? children : undefined)
        }
        accessibilityState={{ disabled }}
        {...webHrefProps}
        {...rest}
      >
        {isPrimitiveChild ? (
          <Text style={[textStyle, style]}>{children}</Text>
        ) : (
          children
        )}
      </Pressable>
    );
  }
);

Link.displayName = 'Link';

export { Link };
export type { LinkProps };
