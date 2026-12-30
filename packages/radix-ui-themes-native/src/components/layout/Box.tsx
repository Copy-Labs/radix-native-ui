import React, { useMemo } from 'react';
import { type ViewStyle, View as RNView } from 'react-native';
import { Slot } from '../utilities/Slot';
import { View } from '../primitives';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import type { BoxProps } from './Box.props';
import type { RadiusSize } from '../../theme/types';

const Box = React.memo(
  React.forwardRef<React.ComponentRef<typeof RNView>, BoxProps>(
    (
      {
        asChild = false,
        children,
        style,
        backgroundColor,
        radius,
        display,
        flexDirection,
        justifyContent,
        alignItems,
        flexWrap,
        flex,
        flexGrow,
        flexShrink,
        flexBasis,
        alignSelf,
        width,
        height,
        minWidth,
        maxWidth,
        minHeight,
        maxHeight,
        position,
        top,
        right,
        bottom,
        left,
        zIndex,
        overflow,
        margin,
        marginTop,
        marginBottom,
        marginLeft,
        marginRight,
        marginHorizontal,
        marginVertical,
        padding,
        paddingTop,
        paddingBottom,
        paddingLeft,
        paddingRight,
        paddingHorizontal,
        paddingVertical,
        borderWidth,
        borderRadius: borderRadiusProp,
        borderColor,
        opacity,
        elevation,
        ...rest
      },
      ref
    ) => {
      const theme = useTheme();
      const mode = useThemeMode();
      const colors = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
      const radii = theme.radii;

      // Determine background color only when explicitly requested
      let bgColor: string | undefined;
      if (backgroundColor === 'transparent') {
        bgColor = 'transparent';
      } else if (backgroundColor === 'gray') {
        bgColor = colors[2];
      } else if (backgroundColor) {
        bgColor = backgroundColor;
      }

      // Determine border radius
      let radiusValue: number | undefined;
      if (radius) {
        if (typeof radius === 'number') {
          // Support for legacy numeric radius values (deprecated)
          const radiusMap: Record<number, RadiusSize> = {
            1: 'small',
            2: 'small',
            3: 'medium',
            4: 'medium',
            5: 'large',
            6: 'large',
          };
          radiusValue = radii[radiusMap[radius] || 'medium'];
        } else {
          // Support for semantic radius values: 'none', 'small', 'medium', 'large', 'full'
          radiusValue = radii[radius];
        }
      }

      const boxStyle: ViewStyle = useMemo(
        () => ({
          display,
          flexDirection,
          justifyContent,
          alignItems,
          flexWrap,
          flex,
          flexGrow,
          flexShrink,
          flexBasis,
          alignSelf,
          width,
          height,
          minWidth,
          maxWidth,
          minHeight,
          maxHeight,
          position,
          top,
          right,
          bottom,
          left,
          zIndex,
          overflow,
          margin,
          marginTop,
          marginBottom,
          marginLeft,
          marginRight,
          marginHorizontal,
          marginVertical,
          padding,
          paddingTop,
          paddingBottom,
          paddingLeft,
          paddingRight,
          paddingHorizontal,
          paddingVertical,
          borderWidth,
          borderRadius: radiusValue ?? borderRadiusProp,
          ...(radius !== 'full' && (radiusValue ?? borderRadiusProp ?? 0) > 0
            ? { borderCurve: 'continuous' as const }
            : null),
          borderColor,
          ...(bgColor !== undefined && { backgroundColor: bgColor }),
          opacity,
          elevation,
        }),
        [
          display,
          flexDirection,
          justifyContent,
          alignItems,
          flexWrap,
          flex,
          flexGrow,
          flexShrink,
          flexBasis,
          alignSelf,
          width,
          height,
          minWidth,
          maxWidth,
          minHeight,
          maxHeight,
          position,
          top,
          right,
          bottom,
          left,
          zIndex,
          overflow,
          margin,
          marginTop,
          marginBottom,
          marginLeft,
          marginRight,
          marginHorizontal,
          marginVertical,
          padding,
          paddingTop,
          paddingBottom,
          paddingLeft,
          paddingRight,
          paddingHorizontal,
          paddingVertical,
          borderWidth,
          radiusValue,
          borderRadiusProp,
          borderColor,
          bgColor,
          opacity,
          elevation,
        ]
      );

      const Comp = asChild ? Slot : View;

      return (
        <Comp ref={ref} style={[boxStyle, style]} {...rest}>
          {children}
        </Comp>
      );
    }
  )
);

Box.displayName = 'Box';

export { Box };
export type { BoxProps };
