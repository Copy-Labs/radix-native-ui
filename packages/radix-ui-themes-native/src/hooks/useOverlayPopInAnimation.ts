import { useEffect, useMemo, useRef } from 'react';
import { Animated, type ViewStyle } from 'react-native';
import { useTheme } from './useTheme';
import { useReducedMotion } from './useReducedMotion';
import { getMotionDuration } from '../theme/motion';
import type { PopoverAlign, PopoverSide } from './useAnchorPosition';

export interface OverlayPopInOptions {
  /** Starting scale on entrance (default `0.78` when anchored via `side`, `0.95` when centered). */
  initialScale?: number;
  /** Optional small vertical slide offset in px on entrance (auto-derived when `side` is set). */
  initialTranslateY?: number;
  /** Optional small horizontal slide offset in px on entrance (auto-derived when `side` is set). */
  initialTranslateX?: number;
  /**
   * Side the overlay opens on relative to its trigger (`'top' | 'bottom' | 'left' | 'right'`).
   * Enables iOS UIMenu/UIPopover anchor-origin spring bloom (`transformOrigin` + directional slide)
   * identically on iOS, Android, and Web.
   */
  side?: PopoverSide;
  /** Alignment relative to trigger (`'start' | 'center' | 'end'`), refining `transformOrigin`. */
  align?: PopoverAlign;
}

function getAnchorTransformOrigin(side?: PopoverSide, align: PopoverAlign = 'center'): string | undefined {
  if (!side) return undefined;
  const h = align === 'start' ? 'left' : align === 'end' ? 'right' : 'center';
  const v = align === 'start' ? 'top' : align === 'end' ? 'bottom' : 'center';
  switch (side) {
    case 'bottom':
      return `top ${h}`;
    case 'top':
      return `bottom ${h}`;
    case 'right':
      return `${v} left`;
    case 'left':
      return `${v} right`;
  }
}

/**
 * Native-driver iOS-style anchor-origin spring bloom + fade entrance animation
 * for modal overlays (`Dialog`, `AlertDialog`, `Popover`, `DropdownMenu`,
 * `ContextMenu`, `Select`). Works identically on iOS, Android, and Web, and
 * respects OS Reduce Motion by snapping immediately to resting state.
 */
export function useOverlayPopInAnimation(
  open: boolean,
  options: OverlayPopInOptions = {}
): Animated.WithAnimatedValue<ViewStyle> {
  const { side, align = 'center' } = options;
  const isAnchored = side !== undefined;
  const initialScale = options.initialScale ?? (isAnchored ? 0.78 : 0.95);
  const initialTranslateY =
    options.initialTranslateY ??
    (side === 'bottom' ? -10 : side === 'top' ? 10 : 0);
  const initialTranslateX =
    options.initialTranslateX ??
    (side === 'right' ? -10 : side === 'left' ? 10 : 0);
  const transformOrigin = getAnchorTransformOrigin(side, align);

  const theme = useTheme();
  const reducedMotion = useReducedMotion();

  const scale = useRef(new Animated.Value(reducedMotion ? 1 : initialScale)).current;
  const opacity = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reducedMotion ? 0 : initialTranslateY)).current;
  const translateX = useRef(new Animated.Value(reducedMotion ? 0 : initialTranslateX)).current;

  useEffect(() => {
    if (!open) {
      scale.setValue(reducedMotion ? 1 : initialScale);
      opacity.setValue(reducedMotion ? 1 : 0);
      translateY.setValue(reducedMotion ? 0 : initialTranslateY);
      translateX.setValue(reducedMotion ? 0 : initialTranslateX);
      return;
    }

    if (reducedMotion) {
      scale.setValue(1);
      opacity.setValue(1);
      translateY.setValue(0);
      translateX.setValue(0);
      return;
    }

    scale.setValue(initialScale);
    opacity.setValue(0);
    translateY.setValue(initialTranslateY);
    translateX.setValue(initialTranslateX);

    const fadeDuration = getMotionDuration(
      isAnchored ? 110 : theme.motion.timings.popover.duration,
      reducedMotion
    );
    // Crisp iOS UIMenu/UIPopover spring bloom (identical physics on iOS & Android)
    const springConfig = isAnchored
      ? { stiffness: 360, damping: 22, mass: 0.78, useNativeDriver: true }
      : {
          tension: theme.motion.springs.snappy.tension,
          friction: theme.motion.springs.snappy.friction,
          useNativeDriver: true,
        };

    const anim = Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        ...springConfig,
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
              ...springConfig,
            }),
          ]
        : []),
      ...(initialTranslateX !== 0
        ? [
            Animated.spring(translateX, {
              toValue: 0,
              ...springConfig,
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
    isAnchored,
    initialScale,
    initialTranslateY,
    initialTranslateX,
    scale,
    opacity,
    translateY,
    translateX,
    theme.motion,
  ]);

  return useMemo<Animated.WithAnimatedValue<ViewStyle>>(
    () => ({
      opacity,
      ...(transformOrigin ? { transformOrigin } : null),
      transform: [
        ...(initialTranslateX !== 0 ? [{ translateX }] : []),
        ...(initialTranslateY !== 0 ? [{ translateY }] : []),
        { scale },
      ],
    }),
    [opacity, scale, translateY, translateX, initialTranslateY, initialTranslateX, transformOrigin]
  );
}
