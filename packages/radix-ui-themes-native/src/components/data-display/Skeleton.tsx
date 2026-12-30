import React, { useEffect, useRef } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  type DimensionValue,
  type StyleProp,
  ViewStyle,
  type TextStyle,
} from 'react-native';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { RadiusSize } from '../../theme';

interface SkeletonProps {
  /**
   * The content to display inside the skeleton.
   * Can be a string (text) or a React element (component).
   */
  children?: React.ReactNode;
  /**
   * When true, shows the skeleton placeholder.
   * When false, shows the actual content.
   * @default true
   */
  loading?: boolean;
  /**
   * Corner radius token (uses continuous squircle corners on iOS for non-full radii).
   * Defaults to `'small'` for inline text and `theme.radius` (`'medium'`) for block placeholders.
   */
  radius?: RadiusSize;
  /**
   * Custom style applied to the skeleton container
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Custom style for text content (used for inline skeletons)
   */
  textStyle?: StyleProp<TextStyle>;
  /**
   * Custom width
   */
  width?: DimensionValue;
  /**
   * Custom height
   */
  height?: DimensionValue;
  /**
   * Accessibility label
   * @default 'Loading'
   */
  accessibilityLabel?: string;
  /**
   * Test ID for testing
   */
  testID?: string;
}

// Animation configuration matching the web version's pulse timing
const PULSE_ANIMATION = {
  duration: 1000,
  useNativeDriver: true,
};

const Skeleton = React.forwardRef<any, SkeletonProps>(
  (
    {
      children,
      loading = true,
      radius,
      style,
      textStyle,
      width,
      height,
      accessibilityLabel = 'Loading',
      testID,
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const reducedMotion = useReducedMotion();
    const isDark = mode === 'dark';
    // Pulse between adjacent steps of the theme's gray ramp so the skeleton
    // follows grayColor selection and dark mode instead of hardcoded grays.
    const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
    // Animated value for pulse effect
    const pulseAnim = useRef(new Animated.Value(0)).current;

    // Only run the infinite pulse animation while actually loading and reduced motion is off
    useEffect(() => {
      if (!loading || reducedMotion) {
        pulseAnim.setValue(0.5);
        return;
      }

      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1,
            ...PULSE_ANIMATION,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0,
            ...PULSE_ANIMATION,
          }),
        ])
      );

      animation.start();

      return () => {
        animation.stop();
      };
    }, [loading, reducedMotion, pulseAnim]);

    // Pulse via opacity on a static theme-gray background. Animating the
    // *color* would force the JS driver (native driver only supports
    // transform/opacity); pulsing opacity of a fixed gray looks identical
    // and runs entirely on the UI thread.
    const pulseStyle = {
      opacity: pulseAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.45, 1],
      }),
    };
    const skeletonBackground = { backgroundColor: isDark ? grayScale[3] : grayScale[4] };

    // If NOT loading, render children directly (just like @radix-ui/themes)
    if (!loading) {
      return <>{children}</>;
    }

    // Detect if children is plain text/string or a React element
    // This is the key to making inline skeletons work in React Native!
    const isInline = !React.isValidElement(children);

    // For inline text skeletons - return Animated.Text directly
    // This allows <Text><Skeleton>text</Skeleton></Text> to work!
    if (isInline && typeof children === 'string') {
      const inlineRadiusKey = radius ?? 'small';
      const inlineRadius =
        inlineRadiusKey === 'none'
          ? 0
          : inlineRadiusKey === 'full'
            ? 9999
            : Math.max(4, theme.radii[inlineRadiusKey] ?? theme.radii.small);

      return (
        <Animated.Text
          ref={ref}
          style={[
            styles.inlineText,
            skeletonBackground,
            { borderRadius: inlineRadius },
            pulseStyle,
            width !== undefined ? { width } : undefined,
            height !== undefined ? { height } : undefined,
            textStyle,
          ]}
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="progressbar"
          testID={testID}
        >
          {children}
        </Animated.Text>
      );
    }

    const blockRadiusKey = radius ?? theme.radius;
    const blockRadius =
      blockRadiusKey === 'none'
        ? 0
        : blockRadiusKey === 'full'
          ? 9999
          : Math.max(6, theme.radii[blockRadiusKey] ?? theme.radii.medium);
    const useContinuousCurve =
      blockRadiusKey !== 'full' && blockRadiusKey !== 'none' && blockRadius > 0;

    // For block/component skeletons - wrap children with hidden content
    return (
      <Animated.View
        ref={ref}
        style={[
          styles.blockContainer,
          skeletonBackground,
          {
            borderRadius: blockRadius,
            ...(useContinuousCurve ? { borderCurve: 'continuous' as const } : null),
          },
          pulseStyle,
          width !== undefined ? { width } : undefined,
          height !== undefined ? { height } : undefined,
          style,
        ]}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="progressbar"
        testID={testID}
      >
        {children && (
          <View style={styles.hiddenChildren} pointerEvents="none">
            {children}
          </View>
        )}
      </Animated.View>
    );
  }
);

Skeleton.displayName = 'Skeleton';

const styles = StyleSheet.create({
  // Inline text - transparent text with skeleton background
  inlineText: {
    color: 'transparent',
    fontSize: 14,
    lineHeight: 20,
    overflow: 'hidden',
  },
  // Block container for components - full component dimensions
  blockContainer: {
    minHeight: 20,
    overflow: 'hidden',
  },
  // Hidden children wrapper - maintains layout dimensions
  hiddenChildren: {
    opacity: 0,
  },
});

export { Skeleton };
export type { SkeletonProps };
