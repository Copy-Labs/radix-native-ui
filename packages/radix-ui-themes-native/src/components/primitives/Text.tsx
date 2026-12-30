import React from 'react';
import { Platform, StyleSheet, Text as RNText, type TextProps as RNTextProps } from 'react-native';
import { useTheme, useThemeMode } from '../../hooks/useTheme';

export interface TextProps extends RNTextProps {
  /**
   * Whether this is a selectable text
   */
  selectable?: boolean;
}

const styles = StyleSheet.create({
  // Remove Android's extra vertical font padding so text aligns identically
  // inside buttons, badges, inputs, and chips on both iOS and Android.
  base: Platform.OS === 'android' ? { includeFontPadding: false } : {},
});

export const RnText = React.memo(
  React.forwardRef<React.ComponentRef<typeof RNText>, TextProps>(
    ({ style, selectable, ...rest }, ref) => {
      const theme = useTheme();
      const mode = useThemeMode();
      const colors = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;

      return (
        <RNText
          ref={ref}
          style={[styles.base, { color: colors[12] }, style]}
          selectable={selectable}
          {...rest}
        />
      );
    }
  )
);

RnText.displayName = 'RnText';

export default RnText;
