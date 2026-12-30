import React, { forwardRef, useRef, useEffect, useMemo, useState, useCallback } from 'react';
import {
  StyleSheet,
  type StyleProp,
  type LayoutChangeEvent,
  ViewStyle,
  Animated,
  View as RNView,
} from 'react-native';
import { View } from '../primitives';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { getMotionDuration } from '../../theme/motion';
import {
  getGrayAlpha,
  getColorScale,
  getVariantColors,
} from '../../theme/color-helpers';
import { Color, RadiusSize } from '../../theme';

// ============================================================================
// Types
// ============================================================================

interface ProgressProps {
  /**
   * Current value of the progress
   */
  value: number;
  /**
   * Maximum value
   * @default 100
   */
  max?: number;
  /**
   * Progress bar size
   * @default 2
   */
  size?: 1 | 2 | 3;
  /**
   * Visual style variant
   * @default 'surface'
   */
  variant?: 'surface' | 'solid' | 'soft' | 'outline';
  /**
   * Custom color for the progress indicator (uses theme color name)
   */
  color?: Color;
  /**
   * Radius variant
   * @default 'full'
   */
  radius?: RadiusSize;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Duration of the animation in milliseconds
   * @default 300
   */
  duration?: number;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Accessibility label
   * @default 'Progress'
   */
  accessibilityLabel?: string;
  /**
   * Test ID for testing
   */
  testID?: string;
}

// ============================================================================
// Progress Component
// ============================================================================

const Progress = forwardRef<React.ComponentRef<typeof RNView>, ProgressProps>(
  (
    {
      value,
      max = 100,
      size = 2,
      variant = 'solid',
      color,
      radius = 'full',
      highContrast = false,
      duration = 300,
      style,
      accessibilityLabel = 'Progress',
      testID,
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const reducedMotion = useReducedMotion();
    const isDark = mode === 'dark';
    const grayAlpha = getGrayAlpha(theme, mode);
    const activeColor = color || theme.accentColor;
    const colorScale = getColorScale(theme, activeColor, mode);

    // Radius handling
    const radii = theme.radii[radius] ?? theme.radii.full;
    const selectedRadius = radius === 'full' ? 9999 : radii;

    // Get variant colors for the progress bar
    const variantColors = useMemo(
      () => getVariantColors(theme, activeColor, mode, variant, highContrast),
      [theme, activeColor, mode, variant, highContrast]
    );

    // Calculate progress percentage (clamped between 0 and 1, guarding max <= 0)
    const progress = useMemo(
      () => (max <= 0 ? 0 : Math.min(Math.max(value / max, 0), 1)),
      [value, max]
    );

    // Track width for native-driver scaleX + translateX animation (zero Yoga relayout)
    const [trackWidth, setTrackWidth] = useState(0);
    const handleTrackLayout = useCallback((event: LayoutChangeEvent) => {
      const nextWidth = event.nativeEvent.layout.width;
      setTrackWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    }, []);

    // Animated value initialized to current progress so initial render has no flash
    const animatedProgress = useRef(new Animated.Value(progress)).current;

    // Animate on the native UI thread when progress changes (respecting reduced motion)
    useEffect(() => {
      const effectiveDuration = getMotionDuration(duration, reducedMotion);
      if (effectiveDuration === 0) {
        animatedProgress.setValue(progress);
        return;
      }
      const anim = Animated.timing(animatedProgress, {
        toValue: progress,
        duration: effectiveDuration,
        easing: theme.motion.easings.easeOut,
        useNativeDriver: true,
        isInteraction: false,
      });
      anim.start();
      return () => {
        anim.stop();
      };
    }, [progress, animatedProgress, duration, reducedMotion, theme.motion.easings.easeOut]);

    // Get size values
    const sizeValues = useMemo(() => {
      switch (size) {
        case 1:
          return { height: 4, borderRadius: 2 };
        case 3:
          return { height: 12, borderRadius: 6 };
        case 2:
        default:
          return { height: 8, borderRadius: 4 };
      }
    }, [size]);

    // Get indicator color based on variant and highContrast
    const indicatorColor = useMemo(() => {
      if (highContrast) {
        return colorScale[12];
      }
      return colorScale[9];
    }, [colorScale, highContrast]);

    // Get track background color based on variant
    const trackBackgroundColor = useMemo(() => {
      switch (variant) {
        case 'outline':
          return 'transparent';
        case 'surface':
        case 'soft':
          return variantColors.backgroundColor;
        case 'solid':
        default:
          return isDark ? theme.colors.gray.dark['4'] : grayAlpha['6'];
      }
    }, [variant, isDark, grayAlpha, theme.colors.gray.dark, variantColors.backgroundColor]);

    const trackBorder = useMemo(() => {
      switch (variant) {
        case 'surface':
        case 'outline':
          return {
            borderWidth: 0.4,
            borderColor: variantColors.borderColor,
          };
        default:
          return { borderWidth: 0.5, borderColor: 'transparent' };
      }
    }, [variant, variantColors.borderColor]);

    // Left-anchored scaleX via translateX(-W*(1-p)/2) + scaleX(p), running on native driver
    const indicatorTransform = useMemo(() => {
      if (trackWidth <= 0) return undefined;
      return [
        {
          translateX: animatedProgress.interpolate({
            inputRange: [0, 1],
            outputRange: [-trackWidth / 2, 0],
          }),
        },
        { scaleX: animatedProgress },
      ];
    }, [animatedProgress, trackWidth]);

    return (
      <View
        ref={ref}
        onLayout={handleTrackLayout}
        style={[
          styles.track,
          {
            backgroundColor: trackBackgroundColor,
            borderColor: trackBorder.borderColor,
            borderWidth: trackBorder.borderWidth,
            height: sizeValues.height,
            borderRadius: selectedRadius,
            overflow: 'hidden',
          },
          style,
        ]}
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{
          now: value,
          min: 0,
          max: max,
        }}
        accessibilityRole="progressbar"
        testID={testID}
      >
        <Animated.View
          style={[
            styles.indicator,
            trackWidth > 0
              ? {
                  width: '100%',
                  transform: indicatorTransform,
                }
              : {
                  width: `${progress * 100}%`,
                },
            {
              backgroundColor: indicatorColor,
              borderRadius: selectedRadius,
            },
          ]}
        />
      </View>
    );
  }
);

Progress.displayName = 'Progress';

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  indicator: {
    height: '100%',
  },
});

export { Progress };
export type { ProgressProps };
