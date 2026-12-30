import { useEffect, useMemo, useRef } from 'react';
import { Animated, type ViewStyle } from 'react-native';
import { useTheme } from './useTheme';
import { useReducedMotion } from './useReducedMotion';
import { getMotionDuration } from '../theme/motion';

export interface OverlayPopInOptions {
  /** Starting scale on entrance (default `0.95` for iOS-style spring pop-in). */
  initialScale?: number;
  /** Optional small vertical slide offset in px on entrance (default `0`). */
  initialTranslateY?: number;
}

/**
 * Native-driver iOS-style spring scale + fade entrance animation for modal
 * overlays (Dialog, AlertDialog, Popover, DropdownMenu, ContextMenu).
 * Respects OS Reduce Motion by snapping immediately to resting scale/opacity.
 */
export function useOverlayPopInAnimation(
  open: boolean,
  options: OverlayPopInOptions = {}
): Animated.WithAnimatedValue<ViewStyle> {
  const { initialScale = 0.95, initialTranslateY = 0 } = options;
  const theme = useTheme();
  const reducedMotion = useReducedMotion();

  const scale = useRef(new Animated.Value(reducedMotion ? 1 : initialScale)).current;
  const opacity = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reducedMotion ? 0 : initialTranslateY)).current;

  useEffect(() => {
    if (!open) {
      scale.setValue(reducedMotion ? 1 : initialScale);
      opacity.setValue(reducedMotion ? 1 : 0);
      translateY.setValue(reducedMotion ? 0 : initialTranslateY);
      return;
    }

    if (reducedMotion) {
      scale.setValue(1);
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }

    scale.setValue(initialScale);
    opacity.setValue(0);
    translateY.setValue(initialTranslateY);

    const fadeDuration = getMotionDuration(theme.motion.timings.popover.duration, reducedMotion);
    const springCfg = theme.motion.springs.snappy;

    const anim = Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        tension: springCfg.tension,
        friction: springCfg.friction,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: fadeDuration,
        easing: theme.motion.timings.popover.easing,
        useNativeDriver: true,
      }),
      ...(initialTranslateY !== 0
        ? [
            Animated.spring(translateY, {
              toValue: 0,
              tension: springCfg.tension,
              friction: springCfg.friction,
              useNativeDriver: true,
            }),
          ]
        : []),
    ]);

    anim.start();
    return () => {
      anim.stop();
    };
  }, [
    open,
    reducedMotion,
    initialScale,
    initialTranslateY,
    scale,
    opacity,
    translateY,
    theme.motion,
  ]);

  return useMemo<Animated.WithAnimatedValue<ViewStyle>>(
    () => ({
      opacity,
      transform:
        initialTranslateY !== 0 ? [{ translateY }, { scale }] : [{ scale }],
    }),
    [opacity, scale, translateY, initialTranslateY]
  );
}
