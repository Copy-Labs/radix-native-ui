import React, { useState, useCallback } from 'react';
import {
  Platform,
  Pressable as RNPressable,
  type PressableProps as RNPressableProps,
  type GestureResponderEvent,
  type PressableStateCallbackType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getGrayAlpha } from '../../theme/color-helpers';

export interface PressableProps extends RNPressableProps {
  /**
   * Whether to show a subtle hover surface tint on pointer devices (web)
   */
  enableHover?: boolean;
}

export const RnPressable = React.memo(
  React.forwardRef<React.ComponentRef<typeof RNPressable>, PressableProps>(
    ({ style, onPressIn, onPressOut, onHoverIn, onHoverOut, disabled, enableHover, ...rest }, ref) => {
      const theme = useTheme();
      const mode = useThemeMode();
      const grayAlpha = getGrayAlpha(theme, mode);

      const [isHovered, setIsHovered] = useState(false);

      const handlePressIn = useCallback(
        (event: GestureResponderEvent) => {
          onPressIn?.(event);
        },
        [onPressIn]
      );

      const handlePressOut = useCallback(
        (event: GestureResponderEvent) => {
          onPressOut?.(event);
        },
        [onPressOut]
      );

      const handleHoverIn = useCallback(
        (event: any) => {
          if (enableHover && !disabled) {
            setIsHovered(true);
          }
          onHoverIn?.(event);
        },
        [enableHover, disabled, onHoverIn]
      );

      const handleHoverOut = useCallback(
        (event: any) => {
          if (enableHover) {
            setIsHovered(false);
          }
          onHoverOut?.(event);
        },
        [enableHover, onHoverOut]
      );

      const webPointerStyle: ViewStyle | undefined =
        Platform.OS === 'web'
          ? ({
              cursor: disabled ? 'not-allowed' : 'pointer',
              userSelect: 'none',
            } as ViewStyle)
          : undefined;

      const themedStyle = (state: PressableStateCallbackType): StyleProp<ViewStyle> => {
        const hoverStyle: ViewStyle | undefined =
          isHovered && enableHover && !disabled ? { backgroundColor: grayAlpha['2'] } : undefined;

        const userStyle = typeof style === 'function' ? style(state) : style;
        return [webPointerStyle, hoverStyle, userStyle];
      };

      return (
        <RNPressable
          ref={ref}
          style={themedStyle}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onHoverIn={handleHoverIn}
          onHoverOut={handleHoverOut}
          disabled={disabled}
          {...rest}
        />
      );
    }
  )
);

RnPressable.displayName = 'RnPressable';

export default RnPressable;
