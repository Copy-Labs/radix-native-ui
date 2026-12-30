import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, type ViewStyle } from 'react-native';
import { useTheme } from './useTheme';
import { useReducedMotion } from './useReducedMotion';
import { getMotionDuration } from '../theme/motion';
import type { PopoverAlign, PopoverSide } from './useAnchorPosition';

export const DEFAULT_OVERLAY_EXIT_DURATION = 135;

export interface OverlayPopInOptions {
  /** Starting scale on entrance (default `0.78` when anchored via `side`, `0.95` when centered). */
  initialScale?: number;
  /** Ending scale on exit (default `0.86` when anchored via `side`, `0.96` when centered). */
  exitScale?: number;
  /** Exit animation duration in ms (default `135`). Should match `useOverlayPresence(open, exitDuration)`. */
  exitDuration?: number;
  /** Optional small vertical slide offset in px on entrance (auto-derived when `side` is set). */
  initialTranslateY?: number;
  /** Optional small horizontal slide offset in px on entrance (auto-derived when `side` is set). */
  initialTranslateX?: number;
  /**
   * Side the overlay opens on relative to its trigger (`'top' | 'bottom' | 'left' | 'right'`).
   * Enables iOS UIMenu/UIPopover anchor-origin spring bloom + retract (`transformOrigin` + directional slide)
   * identically on iOS, Android, and Web.
   */
  side?: PopoverSide;
  /** Alignment relative to trigger (`'start' | 'center' | 'end'`), refining `transformOrigin`. */
  align?: PopoverAlign;
}

export function getAnchorTransformOrigin(
  side?: PopoverSide,
  align: PopoverAlign = 'center'
): string | undefined {
  if (!side) return undefined;
  const x = align === 'start' ? 'left' : align === 'end' ? 'right' : 'center';
  const y = align === 'start' ? 'top' : align === 'end' ? 'bottom' : 'center';
  // React Native strictly enforces `<x> <y>` order for transformOrigin
  switch (side) {
    case 'bottom':
      return `${x} top`;
    case 'top':
      return `${x} bottom`;
    case 'right':
      return `left ${y}`;
    case 'left':
      return `right ${y}`;
  }
}

/**
 * Keeps an overlay portal mounted briefly after `open` flips `true -> false`
 * so native-driver exit animations (`useOverlayPopInAnimation`) can retract
 * smoothly back toward the anchor before unmounting. Snaps immediately when
 * OS Reduce Motion is enabled.
 */
export function useOverlayPresence(
  open: boolean,
  exitDuration: number = DEFAULT_OVERLAY_EXIT_DURATION
): boolean {
  const reducedMotion = useReducedMotion();
  const [present, setPresent] = useState(open);

  useEffect(() => {
    if (open) {
      setPresent(true);
      return;
    }

    const effectiveExit = getMotionDuration(exitDuration, reducedMotion);
    if (effectiveExit === 0) {
      setPresent(false);
      return;
    }

    const timer = setTimeout(() => {
      setPresent(false);
    }, effectiveExit);

    return () => {
      clearTimeout(timer);
    };
  }, [open, exitDuration, reducedMotion]);

  return open || present;
}

/**
 * Native-driver iOS-style anchor-origin spring bloom entrance + snappy retract
 * exit animation for floating overlays (`Popover`, `DropdownMenu`, `ContextMenu`,
 * `Select`, `Tooltip`, and nested submenus). Works identically on iOS, Android,
 * and Web, and respects OS Reduce Motion by snapping immediately.
 */
export function useOverlayPopInAnimation(
  open: boolean,
  options: OverlayPopInOptions = {}
): Animated.WithAnimatedValue<ViewStyle> {
  const { side, align = 'center' } = options;
  const isAnchored = side !== undefined;
  const initialScale = options.initialScale ?? (isAnchored ? 0.78 : 0.95);
  const exitScale = options.exitScale ?? (isAnchored ? 0.86 : 0.96);
  const exitDuration = options.exitDuration ?? DEFAULT_OVERLAY_EXIT_DURATION;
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
  const hasEnteredRef = useRef(false);

  useEffect(() => {
    if (!open) {
      // If we were open and just closed, play a snappy retract-to-anchor exit
      // while `useOverlayPresence` keeps the portal mounted.
      if (hasEnteredRef.current) {
        hasEnteredRef.current = false;
        const effectiveExit = getMotionDuration(exitDuration, reducedMotion);
        if (effectiveExit === 0) {
          scale.setValue(exitScale);
          opacity.setValue(0);
          translateY.setValue(initialTranslateY * 0.5);
          translateX.setValue(initialTranslateX * 0.5);
          return;
        }

        const exitTiming = {
          duration: effectiveExit,
          easing: theme.motion.easings.easeOut,
          useNativeDriver: true,
        };

        const anim = Animated.parallel([
          Animated.timing(scale, {
            toValue: exitScale,
            ...exitTiming,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            ...exitTiming,
          }),
          ...(initialTranslateY !== 0
            ? [
                Animated.timing(translateY, {
                  toValue: initialTranslateY * 0.5,
                  ...exitTiming,
                }),
              ]
            : []),
          ...(initialTranslateX !== 0
            ? [
                Animated.timing(translateX, {
                  toValue: initialTranslateX * 0.5,
                  ...exitTiming,
                }),
              ]
            : []),
        ]);
        anim.start();
        return () => {
          anim.stop();
        };
      }

      // Not yet entered (e.g., waiting for initial layout measurement)
      scale.setValue(reducedMotion ? 1 : initialScale);
      opacity.setValue(reducedMotion ? 1 : 0);
      translateY.setValue(reducedMotion ? 0 : initialTranslateY);
      translateX.setValue(reducedMotion ? 0 : initialTranslateX);
      return;
    }

    hasEnteredRef.current = true;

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
    exitScale,
    exitDuration,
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
