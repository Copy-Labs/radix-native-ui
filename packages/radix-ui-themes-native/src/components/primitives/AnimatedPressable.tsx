import React, { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import {
  Animated,
  Platform,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import RnPressable, { PressableProps } from './Pressable';
import { triggerHaptic } from '../../utils/haptics';
import { useHaptics, useTheme, useThemeMode } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { getFocusColor } from '../../theme/color-helpers';
import { getMotionDuration } from '../../theme/motion';

// Create an animated version of Pressable
const AnimatedPressableComponent = Animated.createAnimatedComponent(RnPressable);

export interface AnimatedPressableProps extends Omit<PressableProps, 'style'> {
  /**
   * Style applied to the animated pressable container
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Scale value when pressed (default: 0.97)
   */
  pressedScale?: number;
  /**
   * Opacity value when pressed (default: 0.9)
   */
  pressedOpacity?: number;
  /**
   * Animation duration in milliseconds (default: 100)
   */
  animationDuration?: number;
  /**
   * Enable haptic feedback on press (default: true)
   */
  hapticFeedback?: boolean;
}

export const AnimatedPressable = React.memo(
  React.forwardRef<React.ComponentRef<typeof AnimatedPressableComponent>, AnimatedPressableProps>(
    (
      {
        children,
        onPress,
        onPressIn,
        onPressOut,
        onFocus,
        onBlur,
        disabled,
        android_ripple = null,
        pressedScale = 0.97,
        pressedOpacity = 0.9,
        animationDuration,
        hapticFeedback = true,
        style,
        ...rest
      },
      ref
    ) => {
      const theme = useTheme();
      const mode = useThemeMode();
      const globalHaptics = useHaptics();
      const reducedMotion = useReducedMotion();
      const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);

      const effectiveDuration = getMotionDuration(
        animationDuration ?? theme.motion.timings.press.duration,
        reducedMotion
      );
      const effectiveScale = reducedMotion ? 1 : pressedScale;
      const focusColor = getFocusColor(theme, mode);

      // Animated values for press feedback
      const scaleAnim = useRef(new Animated.Value(1)).current;
      const opacityAnim = useRef(new Animated.Value(1)).current;
      const animationRef = useRef<Animated.CompositeAnimation | null>(null);

      useEffect(() => {
        return () => {
          animationRef.current?.stop();
        };
      }, []);

      // Animation function for press in
      const animatePressIn = useCallback(() => {
        if (disabled) return;
        animationRef.current?.stop();
        if (effectiveDuration === 0) {
          scaleAnim.setValue(effectiveScale);
          opacityAnim.setValue(pressedOpacity);
          return;
        }
        const anim = Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: effectiveScale,
            duration: effectiveDuration,
            easing: theme.motion.timings.press.easing,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: pressedOpacity,
            duration: effectiveDuration,
            easing: theme.motion.timings.press.easing,
            useNativeDriver: true,
          }),
        ]);
        animationRef.current = anim;
        anim.start();
      }, [
        disabled,
        effectiveScale,
        pressedOpacity,
        effectiveDuration,
        scaleAnim,
        opacityAnim,
        theme.motion.timings.press.easing,
      ]);

      // Animation function for press out
      const animatePressOut = useCallback(() => {
        animationRef.current?.stop();
        if (effectiveDuration === 0) {
          scaleAnim.setValue(1);
          opacityAnim.setValue(1);
          return;
        }
        const anim = Animated.parallel([
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: effectiveDuration,
            easing: theme.motion.timings.press.easing,
            useNativeDriver: true,
          }),
          Animated.timing(opacityAnim, {
            toValue: 1,
            duration: effectiveDuration,
            easing: theme.motion.timings.press.easing,
            useNativeDriver: true,
          }),
        ]);
        animationRef.current = anim;
        anim.start();
      }, [effectiveDuration, scaleAnim, opacityAnim, theme.motion.timings.press.easing]);

      // Handle press in with animation only. The haptic belongs on `onPress`
      // (below) so it fires once, when the action is actually committed.
      const handlePressIn = useCallback(
        (event: GestureResponderEvent) => {
          animatePressIn();
          onPressIn?.(event);
        },
        [animatePressIn, onPressIn]
      );

      // Single home for press haptics: one haptic per committed tap.
      const handlePress = useCallback(
        (event: GestureResponderEvent) => {
          if (globalHaptics && hapticFeedback && !disabled) {
            triggerHaptic('press');
          }
          onPress?.(event);
        },
        [onPress, globalHaptics, hapticFeedback, disabled]
      );

      // Handle press out with animation
      const handlePressOut = useCallback(
        (event: GestureResponderEvent) => {
          animatePressOut();
          onPressOut?.(event);
        },
        [animatePressOut, onPressOut]
      );

      const handleFocus = useCallback(
        (event: any) => {
          if (Platform.OS === 'web') {
            const target = event?.target as HTMLElement | undefined;
            const matchesFocusVisible =
              typeof target?.matches === 'function' ? target.matches(':focus-visible') : true;
            if (matchesFocusVisible) {
              setIsKeyboardFocused(true);
            }
          }
          onFocus?.(event);
        },
        [onFocus]
      );

      const handleBlur = useCallback(
        (event: any) => {
          if (Platform.OS === 'web') {
            setIsKeyboardFocused(false);
          }
          onBlur?.(event);
        },
        [onBlur]
      );

      // Animated + web focus-ring style
      const animatedStyle = useMemo(
        () => ({
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
          backgroundColor: 'transparent',
          ...(Platform.OS === 'web'
            ? ({
                outlineStyle: isKeyboardFocused ? 'solid' : 'none',
                outlineWidth: isKeyboardFocused ? 2 : 0,
                outlineColor: focusColor,
                outlineOffset: 2,
              } as ViewStyle)
            : null),
        }),
        [scaleAnim, opacityAnim, isKeyboardFocused, focusColor]
      );

      return (
        <AnimatedPressableComponent
          ref={ref}
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={disabled}
          android_ripple={android_ripple}
          style={[animatedStyle, style]}
          {...rest}
        >
          {children}
        </AnimatedPressableComponent>
      );
    }
  )
);

AnimatedPressable.displayName = 'AnimatedPressable';

export default AnimatedPressable;
