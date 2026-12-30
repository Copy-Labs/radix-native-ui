import React, {
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useState,
  forwardRef,
  type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  View,
  StyleSheet,
  Animated,
  Pressable,
  PanResponder,
  Platform,
  StatusBar,
  useWindowDimensions,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../primitives/SurfaceBackdrop';
import { AnimatedPressable } from '../primitives/AnimatedPressable';
import { getColorAlpha } from '../../theme/color-helpers';
import { getShadow } from '../../theme/shadows';
import { useToastStateContext, useToastActionsContext } from '../../theme/ThemeProvider';
import type { Color } from '../../theme';
import {
  type ToastVariant,
  type ToastPosition,
  type ToastStackBehavior,
  type ToastData,
  type ToastConfig,
  type ResolvedToastConfig,
  type ToastContextValue,
  type ToastController,
  type ToastOptions,
  type ToastPromiseOptions,
  type ToastRootProps,
  type ToastViewportProps,
  type ToastTitleProps,
  type ToastDescriptionProps,
  type ToastCloseProps,
  type ToastActionProps,
} from './Toast.types';
import { Text } from '../typography/Text';
import { XIcon } from '../utilities/icons';

// ============================================================================
// Toast Context - Uses isolated Toast contexts from ThemeProvider
// ============================================================================

export const useToastContext = (): ToastContextValue => {
  const { toastConfig, toasts } = useToastStateContext();
  const { showToast, hideToast, removeToast, hideAllToasts, updateToast } =
    useToastActionsContext();
  return {
    config: toastConfig,
    toasts,
    showToast,
    hideToast,
    removeToast,
    hideAllToasts,
    updateToast,
  };
};

// ============================================================================
// Pure Stack Helpers (unit-tested)
// ============================================================================

/**
 * When a stack is already at `maxVisible` active toasts, the oldest active
 * toast is marked `leaving` (and animates out) instead of being popped from
 * state. Toasts already leaving don't count towards the limit.
 */
export function markEvictionOnOverflow<T extends { leaving?: boolean }>(
  samePosition: T[],
  maxVisible: number
): T[] {
  const active = samePosition.filter((t) => !t.leaving);
  if (active.length < maxVisible) return samePosition;
  const oldestIdx = samePosition.findIndex((t) => !t.leaving);
  if (oldestIdx < 0) return samePosition;
  return samePosition.map((t, i) => (i === oldestIdx ? { ...t, leaving: true } : t));
}

export interface CollapsedToastMetrics {
  scale: number;
  offsetY: number;
  opacity: number;
  zIndex: number;
}

/**
 * Computes physical depth-deck transforms for a toast at `depth` from the
 * front (newest) toast when `stackBehavior === 'collapsed'`.
 */
export function getCollapsedToastMetrics(
  depth: number,
  position: ToastPosition
): CollapsedToastMetrics {
  const dir = position === 'top' ? 1 : -1;
  if (depth <= 0) {
    return { scale: 1, offsetY: 0, opacity: 1, zIndex: 30 };
  }
  if (depth === 1) {
    return { scale: 0.94, offsetY: 10 * dir, opacity: 0.88, zIndex: 20 };
  }
  if (depth === 2) {
    return { scale: 0.88, offsetY: 20 * dir, opacity: 0.72, zIndex: 10 };
  }
  return { scale: 0.82, offsetY: 28 * dir, opacity: 0, zIndex: 1 };
}

// ============================================================================
// Variant Color Mapping & Built-in Zero-Dependency Semantic Icons
// ============================================================================

const getVariantColorName = (variant: ToastVariant): Color => {
  switch (variant) {
    case 'success':
      return 'jade';
    case 'error':
      return 'red';
    case 'warning':
      return 'amber';
    case 'info':
      return 'blue';
    case 'accent':
    case 'loading':
      return 'indigo'; // Replaced by theme.accentColor below
    default:
      return 'gray';
  }
};

const getToastColors = (
  theme: ReturnType<typeof useTheme>,
  variant: ToastVariant,
  overrideColor?: Color,
  isDark: boolean = false
) => {
  const colorName = overrideColor || getVariantColorName(variant);
  const actualColor =
    !overrideColor && (variant === 'accent' || variant === 'loading')
      ? theme.accentColor
      : colorName;

  const colorScale = theme.colors[actualColor];
  const colorAlpha = getColorAlpha(theme, actualColor, isDark ? 'dark' : 'light');
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;

  const isNeutral = variant === 'default' && !overrideColor;
  const backgroundColor = isDark ? theme.colors.gray.dark[2] : '#ffffff';
  // High-contrast neutral headline stays effortlessly legible across Solid, GPU Blur, and Glass
  const titleColor = grayScale[12];
  const descriptionColor = grayScale[11];
  const semanticColor = isNeutral ? grayScale[11] : colorAlpha[11] || colorAlpha[9];
  const badgeBg = isNeutral
    ? isDark
      ? 'rgba(255, 255, 255, 0.08)'
      : 'rgba(0, 0, 0, 0.06)'
    : colorAlpha[isDark ? 4 : 3];
  const borderColor = isNeutral
    ? isDark
      ? theme.colors.gray.dark[5]
      : theme.colors.gray[4]
    : isDark
      ? theme.colors.gray.dark[5]
      : colorAlpha[5];

  return {
    backgroundColor,
    titleColor,
    descriptionColor,
    semanticColor,
    badgeBg,
    borderColor,
    accentColor: isDark ? colorScale.dark?.[9] : colorScale[9],
  };
};

interface SemanticToastBadgeProps {
  variant: ToastVariant;
  badgeBg: string;
  fgColor: string;
}

const SemanticToastBadge: React.FC<SemanticToastBadgeProps> = ({
  variant,
  badgeBg,
  fgColor,
}) => {
  if (variant === 'loading') {
    return (
      <View style={styles.semanticBadge}>
        <ActivityIndicator size="small" color={fgColor} />
      </View>
    );
  }

  if (variant === 'success') {
    return (
      <View style={[styles.semanticBadge, { backgroundColor: badgeBg }]}>
        <View
          style={{
            width: 5,
            height: 9,
            borderRightWidth: 2,
            borderBottomWidth: 2,
            borderColor: fgColor,
            borderRadius: 0.75,
            transform: [{ translateY: -1 }, { rotate: '45deg' }],
          }}
        />
      </View>
    );
  }

  if (variant === 'error') {
    return (
      <View style={[styles.semanticBadge, { backgroundColor: badgeBg }]}>
        <XIcon width={10} height={10} color={fgColor} />
      </View>
    );
  }

  if (variant === 'warning') {
    return (
      <View style={[styles.semanticBadge, { backgroundColor: badgeBg }]}>
        <View style={{ alignItems: 'center', justifyContent: 'center', gap: 2 }}>
          <View style={{ width: 2.2, height: 6.5, borderRadius: 1.1, backgroundColor: fgColor }} />
          <View style={{ width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: fgColor }} />
        </View>
      </View>
    );
  }

  if (variant === 'info') {
    return (
      <View style={[styles.semanticBadge, { backgroundColor: badgeBg }]}>
        <View style={{ alignItems: 'center', justifyContent: 'center', gap: 2 }}>
          <View style={{ width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: fgColor }} />
          <View style={{ width: 2.2, height: 6.5, borderRadius: 1.1, backgroundColor: fgColor }} />
        </View>
      </View>
    );
  }

  return null;
};

// ============================================================================
// Toast Root Component
// ============================================================================

const ToastRoot = forwardRef<View, ToastRootProps>(
  (
    {
      toast,
      onDismiss,
      config,
      index,
      depth = 0,
      stackCount = 1,
      collapsed = false,
      onExpandStack,
      onMeasureHeight,
      style,
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const reducedMotion = useReducedMotion();
    const { width: screenWidth } = useWindowDimensions();
    const isDark = mode === 'dark';

    const targetDepth = collapsed
      ? getCollapsedToastMetrics(depth, toast.position)
      : { scale: 1, offsetY: 0, opacity: 1, zIndex: 30 - depth };

    // Enter / exit animation values
    const enterOpacity = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
    const enterY = useRef(
      new Animated.Value(reducedMotion ? 0 : toast.position === 'top' ? -56 : 56)
    ).current;
    const enterScale = useRef(new Animated.Value(reducedMotion ? 1 : 0.92)).current;

    // Collapsed depth-stacking animation values
    const stackScale = useRef(new Animated.Value(targetDepth.scale)).current;
    const stackOffsetY = useRef(new Animated.Value(targetDepth.offsetY)).current;
    const stackOpacity = useRef(new Animated.Value(targetDepth.opacity)).current;

    // Swipe-to-dismiss drag values
    const dragX = useRef(new Animated.Value(0)).current;
    const dragY = useRef(new Animated.Value(0)).current;
    const dragOpacity = useRef(new Animated.Value(1)).current;

    const colors = getToastColors(theme, toast.variant, toast.color, isDark);

    // Latest refs for long-lived callbacks (timer, pan responder)
    const latest = useRef({
      toast,
      onDismiss,
      screenWidth,
      reducedMotion,
      collapsed,
      stackCount,
      depth,
      onExpandStack,
    });
    latest.current = {
      toast,
      onDismiss,
      screenWidth,
      reducedMotion,
      collapsed,
      stackCount,
      depth,
      onExpandStack,
    };

    const isDismissing = useRef(false);
    const exitQueue = useRef<Array<() => void>>([]);
    const enterAnim = useRef<Animated.CompositeAnimation | null>(null);

    /** Play the exit animation exactly once, then run every queued `after`. */
    const playExit = useCallback(
      (after: () => void) => {
        if (isDismissing.current) {
          exitQueue.current.push(after);
          return;
        }
        isDismissing.current = true;
        enterAnim.current?.stop();

        if (latest.current.reducedMotion) {
          enterOpacity.setValue(0);
          const queued = exitQueue.current;
          exitQueue.current = [];
          after();
          queued.forEach((fn) => fn());
          return;
        }

        Animated.parallel([
          Animated.timing(enterOpacity, {
            toValue: 0,
            duration: 170,
            useNativeDriver: true,
          }),
          Animated.timing(enterY, {
            toValue: latest.current.toast.position === 'top' ? -56 : 56,
            duration: 170,
            useNativeDriver: true,
          }),
          Animated.timing(enterScale, {
            toValue: 0.94,
            duration: 170,
            useNativeDriver: true,
          }),
        ]).start(() => {
          const queued = exitQueue.current;
          exitQueue.current = [];
          after();
          queued.forEach((fn) => fn());
        });
      },
      [enterOpacity, enterY, enterScale]
    );

    // Auto-dismiss timer with pause-on-touch (a held toast never expires).
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const startedAtRef = useRef(0);
    const remainingRef = useRef(toast.duration);

    const clearTimer = useCallback(() => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
    }, []);

    const dismiss = useCallback(
      (manual: boolean) => {
        playExit(() => {
          const { toast: t, onDismiss: remove } = latest.current;
          if (manual) {
            t.onDismiss?.();
          } else {
            t.onAutoClose?.();
          }
          remove();
        });
      },
      [playExit]
    );

    const startTimer = useCallback(
      (ms: number) => {
        if (latest.current.toast.duration === Infinity || isDismissing.current) return;
        clearTimer();
        startedAtRef.current = Date.now();
        remainingRef.current = ms;
        timerRef.current = setTimeout(() => dismiss(false), ms);
      },
      [clearTimer, dismiss]
    );

    const pauseTimer = useCallback(() => {
      if (!timerRef.current) return;
      remainingRef.current = Math.max(
        0,
        remainingRef.current - (Date.now() - startedAtRef.current)
      );
      clearTimer();
    }, [clearTimer]);

    const resumeTimer = useCallback(() => {
      if (isDismissing.current || latest.current.toast.leaving) return;
      if (remainingRef.current <= 0) {
        dismiss(false);
        return;
      }
      startTimer(remainingRef.current);
    }, [dismiss, startTimer]);

    // Arm / re-arm auto-dismiss countdown on duration or `updateKey` changes
    useEffect(() => {
      if (toast.leaving || toast.duration === Infinity) {
        clearTimer();
        return;
      }
      remainingRef.current = toast.duration;
      startTimer(toast.duration);
      return clearTimer;
    }, [toast.duration, toast.leaving, toast.updateKey, startTimer, clearTimer]);

    // Leave requests (hide/hideAll/max-visible eviction) animate out cleanly
    useEffect(() => {
      if (!toast.leaving) return;
      clearTimer();
      playExit(() => {
        latest.current.toast.onDismiss?.();
        latest.current.onDismiss();
      });
    }, [toast.leaving, clearTimer, playExit]);

    // Entrance spring animation (slide + subtle scale pop + fade)
    useEffect(() => {
      if (reducedMotion) {
        enterOpacity.setValue(1);
        enterY.setValue(0);
        enterScale.setValue(1);
        return;
      }
      const anim = Animated.parallel([
        Animated.timing(enterOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(enterY, {
          toValue: 0,
          stiffness: 340,
          damping: 26,
          mass: 0.85,
          useNativeDriver: true,
        }),
        Animated.spring(enterScale, {
          toValue: 1,
          stiffness: 340,
          damping: 24,
          mass: 0.82,
          useNativeDriver: true,
        }),
      ]);
      enterAnim.current = anim;
      anim.start();
    }, [enterOpacity, enterY, enterScale, reducedMotion]);

    // Smoothly animate depth-stacking transitions (when sibling arrives/leaves or stack expands)
    useEffect(() => {
      if (reducedMotion) {
        stackScale.setValue(targetDepth.scale);
        stackOffsetY.setValue(targetDepth.offsetY);
        stackOpacity.setValue(targetDepth.opacity);
        return;
      }
      const anim = Animated.parallel([
        Animated.spring(stackScale, {
          toValue: targetDepth.scale,
          stiffness: 320,
          damping: 25,
          mass: 0.82,
          useNativeDriver: true,
        }),
        Animated.spring(stackOffsetY, {
          toValue: targetDepth.offsetY,
          stiffness: 320,
          damping: 25,
          mass: 0.82,
          useNativeDriver: true,
        }),
        Animated.timing(stackOpacity, {
          toValue: targetDepth.opacity,
          duration: 180,
          useNativeDriver: true,
        }),
      ]);
      anim.start();
      return () => anim.stop();
    }, [
      targetDepth.scale,
      targetDepth.offsetY,
      targetDepth.opacity,
      reducedMotion,
      stackScale,
      stackOffsetY,
      stackOpacity,
    ]);

    // Directional swipe-to-dismiss (horizontal OR natural edge-out vertical) +
    // pull-inward to fan open a collapsed multi-toast stack + velocity flick + drag fade.
    const panResponder = useMemo(() => {
      if (!config.swipeToDismiss) return undefined;

      const snapBack = () => {
        Animated.parallel([
          Animated.spring(dragX, {
            toValue: 0,
            stiffness: 320,
            damping: 24,
            useNativeDriver: true,
          }),
          Animated.spring(dragY, {
            toValue: 0,
            stiffness: 320,
            damping: 24,
            useNativeDriver: true,
          }),
          Animated.timing(dragOpacity, {
            toValue: 1,
            duration: 140,
            useNativeDriver: true,
          }),
        ]).start();
      };

      return PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, g) => {
          const absX = Math.abs(g.dx);
          const absY = Math.abs(g.dy);
          if (absX > 8 && absX >= absY) return true;
          if (absY > 8 && absY > absX) {
            const isTop = latest.current.toast.position === 'top';
            const draggingTowardEdge = isTop ? g.dy < 0 : g.dy > 0;
            const canPullToExpand =
              latest.current.collapsed && latest.current.stackCount > 1 && !draggingTowardEdge;
            return draggingTowardEdge || canPullToExpand;
          }
          return false;
        },
        onPanResponderMove: (_, g) => {
          const absX = Math.abs(g.dx);
          const absY = Math.abs(g.dy);
          const isTop = latest.current.toast.position === 'top';

          if (absX >= absY) {
            dragX.setValue(g.dx);
            dragY.setValue(0);
            const progress = Math.min(1, absX / 160);
            dragOpacity.setValue(Math.max(0.25, 1 - progress * 0.75));
          } else {
            const towardEdge = isTop ? g.dy < 0 : g.dy > 0;
            dragX.setValue(0);
            // Rubber-band resistance when pulling inward (toward center)
            dragY.setValue(towardEdge ? g.dy : g.dy * 0.35);
            if (towardEdge) {
              const progress = Math.min(1, absY / 90);
              dragOpacity.setValue(Math.max(0.25, 1 - progress * 0.75));
            } else {
              dragOpacity.setValue(1);
            }
          }
        },
        onPanResponderRelease: (_, g) => {
          const absX = Math.abs(g.dx);
          const absY = Math.abs(g.dy);
          const isTop = latest.current.toast.position === 'top';

          // Horizontal dismiss (distance or flick velocity)
          if (absX >= absY && (absX > 90 || Math.abs(g.vx) > 0.65)) {
            isDismissing.current = true;
            clearTimer();
            const targetX =
              (g.dx !== 0 ? Math.sign(g.dx) : Math.sign(g.vx)) * latest.current.screenWidth;
            Animated.parallel([
              Animated.timing(dragX, {
                toValue: targetX,
                duration: 170,
                useNativeDriver: true,
              }),
              Animated.timing(dragOpacity, {
                toValue: 0,
                duration: 160,
                useNativeDriver: true,
              }),
            ]).start(({ finished }) => {
              if (!finished) return;
              const { toast: t, onDismiss: remove } = latest.current;
              t.onDismiss?.();
              remove();
            });
            return;
          }

          // Natural vertical edge-out dismiss (swipe UP on top, swipe DOWN on bottom)
          const dismissVertically = isTop
            ? g.dy < -36 || g.vy < -0.55
            : g.dy > 36 || g.vy > 0.55;
          if (absY > absX && dismissVertically) {
            isDismissing.current = true;
            clearTimer();
            Animated.parallel([
              Animated.timing(dragY, {
                toValue: isTop ? -96 : 96,
                duration: 160,
                useNativeDriver: true,
              }),
              Animated.timing(dragOpacity, {
                toValue: 0,
                duration: 150,
                useNativeDriver: true,
              }),
            ]).start(({ finished }) => {
              if (!finished) return;
              const { toast: t, onDismiss: remove } = latest.current;
              t.onDismiss?.();
              remove();
            });
            return;
          }

          // Pull inward on a collapsed multi-toast stack -> fan it open!
          const pulledInward = isTop ? g.dy > 26 : g.dy < -26;
          if (
            absY > absX &&
            pulledInward &&
            latest.current.collapsed &&
            latest.current.stackCount > 1
          ) {
            latest.current.onExpandStack?.();
          }

          snapBack();
        },
        onPanResponderTerminate: snapBack,
      });
    }, [config.swipeToDismiss, dragX, dragY, dragOpacity, clearTimer]);

    const shadow = getShadow(5, isDark);
    const toastRadius = Math.max(20, theme.radii.large);
    const toastWidth = Math.min(screenWidth - 32, 420);
    const toastMaterial = toast.material ?? config.material;
    const resolvedMaterial = useResolvedSurfaceMaterial(toastMaterial);
    const isTranslucent = resolvedMaterial !== 'solid';

    const combinedOpacity = useMemo(
      () => Animated.multiply(Animated.multiply(enterOpacity, stackOpacity), dragOpacity),
      [enterOpacity, stackOpacity, dragOpacity]
    );
    const combinedScale = useMemo(
      () => Animated.multiply(enterScale, stackScale),
      [enterScale, stackScale]
    );

    const isStackedBehind = collapsed && stackCount > 1;
    const showDefaultSemanticBadge =
      toast.icon === undefined &&
      (toast.variant === 'success' ||
        toast.variant === 'error' ||
        toast.variant === 'warning' ||
        toast.variant === 'info' ||
        toast.variant === 'loading');

    const handleCardLayout = useCallback(
      (e: LayoutChangeEvent) => {
        if (depth === 0 && onMeasureHeight) {
          onMeasureHeight(e.nativeEvent.layout.height);
        }
      },
      [depth, onMeasureHeight]
    );

    const containerStyle: Animated.AnimatedProps<ViewStyle> = {
      opacity: combinedOpacity,
      transform: [
        { translateY: enterY },
        { translateY: stackOffsetY },
        { translateY: dragY },
        { translateX: dragX },
        { scale: combinedScale },
      ],
      backgroundColor: isTranslucent ? 'transparent' : colors.backgroundColor,
      borderColor: isTranslucent
        ? isDark
          ? 'rgba(255, 255, 255, 0.16)'
          : 'rgba(255, 255, 255, 0.55)'
        : colors.borderColor,
      borderWidth: 1,
      borderRadius: toastRadius,
      borderCurve: 'continuous',
      paddingHorizontal: 14,
      paddingVertical: 12,
      zIndex: targetDepth.zIndex,
      ...(isStackedBehind
        ? {
            position: 'absolute',
            left: 0,
            right: 0,
            ...(toast.position === 'top' ? { top: 0 } : { bottom: 0 }),
          }
        : {
            marginTop: index === 0 ? 0 : config.gap,
          }),
      ...(shadow || {}),
      maxWidth: toastWidth,
      width: toastWidth,
    };

    const closeBg = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
    const closeFg = isDark ? theme.colors.gray.dark[11] : theme.colors.gray[11];

    const bodyContent = (
      <View
        style={[
          styles.contentContainer,
          { alignItems: toast.description ? 'flex-start' : 'center' },
        ]}
      >
        {/* Icon (custom or automatic semantic status badge) */}
        {toast.icon !== null && (toast.icon || showDefaultSemanticBadge) ? (
          <View style={[styles.iconContainer, toast.description ? styles.iconTopAlign : null]}>
            {toast.icon ? (
              toast.icon
            ) : (
              <SemanticToastBadge
                variant={toast.variant}
                badgeBg={colors.badgeBg}
                fgColor={colors.semanticColor}
              />
            )}
          </View>
        ) : null}

        {/* Text content */}
        <View style={styles.textContainer}>
          <Text
            weight="semibold"
            style={{
              color: colors.titleColor,
              fontSize: theme.typography.fontSizes[3].fontSize,
              lineHeight: 20,
            }}
            numberOfLines={1}
          >
            {toast.title}
          </Text>
          {toast.description && (
            <Text
              style={[
                styles.description,
                {
                  color: colors.descriptionColor,
                  fontSize: theme.typography.fontSizes[2].fontSize,
                  lineHeight: theme.typography.fontSizes[2].fontSize * 1.4,
                },
              ]}
              numberOfLines={2}
            >
              {toast.description}
            </Text>
          )}
        </View>

        {/* Action pill button */}
        {toast.action && (
          <AnimatedPressable
            onPress={toast.action.onPress}
            pressedScale={0.95}
            pressedOpacity={0.85}
            hapticFeedback={false}
            style={[styles.actionButton, { backgroundColor: colors.badgeBg }]}
            accessibilityRole="button"
            accessibilityLabel={toast.action.label}
          >
            <Text weight="semibold" style={{ color: colors.semanticColor, fontSize: 13 }}>
              {toast.action.label}
            </Text>
          </AnimatedPressable>
        )}

        {/* Calm circular close button */}
        {toast.showClose && (
          <AnimatedPressable
            onPress={() => dismiss(true)}
            pressedScale={0.9}
            pressedOpacity={0.8}
            hapticFeedback={false}
            style={[styles.closeButton, { backgroundColor: closeBg }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
          >
            <XIcon width={11} height={11} color={closeFg} />
          </AnimatedPressable>
        )}
      </View>
    );

    return (
      <Animated.View
        ref={ref}
        onLayout={handleCardLayout}
        pointerEvents={isStackedBehind && depth > 0 ? 'none' : 'auto'}
        style={[containerStyle, style]}
        {...(panResponder?.panHandlers || {})}
        onTouchStart={pauseTimer}
        onTouchEnd={resumeTimer}
        onTouchCancel={resumeTimer}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityLabel={toast.accessibilityLabel || toast.title}
      >
        <SurfaceBackdrop material={toastMaterial} borderRadius={toastRadius} />
        {isStackedBehind && depth === 0 && onExpandStack ? (
          <Pressable
            android_ripple={null}
            onPress={onExpandStack}
            accessibilityHint="Tap to expand stacked notifications"
          >
            {bodyContent}
          </Pressable>
        ) : (
          bodyContent
        )}
      </Animated.View>
    );
  }
);

ToastRoot.displayName = 'Toast.Root';

// ============================================================================
// Stack Controls Pill (shown when a collapsed multi-toast stack is fanned open)
// ============================================================================

interface StackControlsBarProps {
  onCollapse: () => void;
  onClearAll: () => void;
  material?: ToastConfig['material'];
}

const StackControlsBar: React.FC<StackControlsBarProps> = ({
  onCollapse,
  onClearAll,
  material,
}) => {
  const theme = useTheme();
  const isDark = useThemeMode() === 'dark';
  const resolvedMaterial = useResolvedSurfaceMaterial(material);
  const isTranslucent = resolvedMaterial !== 'solid';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;

  const pillSurface: ViewStyle = {
    backgroundColor: isTranslucent ? 'transparent' : isDark ? grayScale[3] : '#ffffff',
    borderColor: isTranslucent
      ? isDark
        ? 'rgba(255, 255, 255, 0.16)'
        : 'rgba(255, 255, 255, 0.55)'
      : isDark
        ? grayScale[5]
        : grayScale[4],
    borderWidth: 1,
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    overflow: 'hidden',
  };

  return (
    <View style={styles.stackControlsRow} pointerEvents="box-none">
      <AnimatedPressable
        onPress={onCollapse}
        pressedScale={0.94}
        style={pillSurface}
        accessibilityRole="button"
        accessibilityLabel="Collapse notifications"
      >
        <SurfaceBackdrop material={material} borderRadius={9999} />
        <Text size={1} weight="medium" style={{ color: grayScale[12] }}>
          Show less
        </Text>
      </AnimatedPressable>
      <AnimatedPressable
        onPress={onClearAll}
        pressedScale={0.94}
        style={pillSurface}
        accessibilityRole="button"
        accessibilityLabel="Clear all notifications"
      >
        <SurfaceBackdrop material={material} borderRadius={9999} />
        <Text size={1} weight="medium" style={{ color: grayScale[11] }}>
          Clear all
        </Text>
      </AnimatedPressable>
    </View>
  );
};

// ============================================================================
// Toast Viewport Component
// ============================================================================

const ToastViewport = forwardRef<View, ToastViewportProps>(({ style }, ref) => {
  const { toasts, removeToast, hideAllToasts, config } = useToastContext();
  const { width: screenWidth } = useWindowDimensions();

  const [topExpanded, setTopExpanded] = useState(false);
  const [bottomExpanded, setBottomExpanded] = useState(false);
  const [topFrontHeight, setTopFrontHeight] = useState(64);
  const [bottomFrontHeight, setBottomFrontHeight] = useState(64);

  // Group toasts by position. Newest sits nearest the screen edge it expands
  // from: the top stack renders newest-first, the bottom stack oldest-first
  // (so its last child — the newest — is the bottom-most).
  const topToasts = toasts.filter((t) => t.position === 'top').reverse();
  const bottomToasts = toasts.filter((t) => t.position === 'bottom');

  const activeTopCount = topToasts.filter((t) => !t.leaving).length;
  const activeBottomCount = bottomToasts.filter((t) => !t.leaving).length;

  // Auto-collapse once a stack drops back to <= 1 active toast
  useEffect(() => {
    if (activeTopCount <= 1 && topExpanded) setTopExpanded(false);
  }, [activeTopCount, topExpanded]);

  useEffect(() => {
    if (activeBottomCount <= 1 && bottomExpanded) setBottomExpanded(false);
  }, [activeBottomCount, bottomExpanded]);

  if (toasts.length === 0) return null;

  const isTopCollapsed = config.stackBehavior === 'collapsed' && !topExpanded;
  const isBottomCollapsed = config.stackBehavior === 'collapsed' && !bottomExpanded;
  const toastWidth = Math.min(screenWidth - 32, 420);

  const topDeckHeight =
    isTopCollapsed && activeTopCount > 1
      ? topFrontHeight + (Math.min(activeTopCount, 3) - 1) * 11
      : undefined;
  const bottomDeckHeight =
    isBottomCollapsed && activeBottomCount > 1
      ? bottomFrontHeight + (Math.min(activeBottomCount, 3) - 1) * 11
      : undefined;

  // Compute depth (0 = newest active toast) cleanly for each toast
  let topActiveSeen = 0;
  const topDepths = topToasts.map((t) => (t.leaving ? 3 : topActiveSeen++));

  let bottomActiveSeen = 0;
  const bottomDepths = new Array<number>(bottomToasts.length);
  for (let i = bottomToasts.length - 1; i >= 0; i--) {
    bottomDepths[i] = bottomToasts[i].leaving ? 3 : bottomActiveSeen++;
  }

  return (
    <View ref={ref} style={[styles.viewport, style]} pointerEvents="box-none">
      {/* Top positioned toasts */}
      {topToasts.length > 0 && (
        <View
          style={[
            styles.topContainer,
            {
              paddingTop:
                Platform.OS === 'android'
                  ? (StatusBar.currentHeight ?? 24) + 12
                  : Platform.OS === 'ios'
                    ? 52
                    : 16,
            },
          ]}
          pointerEvents="box-none"
        >
          <View
            style={[
              { width: toastWidth },
              topDeckHeight !== undefined ? { height: topDeckHeight } : null,
            ]}
            pointerEvents="box-none"
          >
            {topToasts.map((toast, index) => (
              <ToastRoot
                key={toast.id}
                toast={toast}
                onDismiss={() => removeToast(toast.id)}
                config={config}
                index={index}
                depth={topDepths[index]}
                stackCount={activeTopCount}
                collapsed={isTopCollapsed}
                onExpandStack={() => setTopExpanded(true)}
                onMeasureHeight={setTopFrontHeight}
              />
            ))}
          </View>
          {config.stackBehavior === 'collapsed' && topExpanded && activeTopCount > 1 && (
            <View style={{ width: toastWidth, marginTop: 8 }} pointerEvents="box-none">
              <StackControlsBar
                onCollapse={() => setTopExpanded(false)}
                onClearAll={hideAllToasts}
                material={config.material}
              />
            </View>
          )}
        </View>
      )}

      {/* Bottom positioned toasts */}
      {bottomToasts.length > 0 && (
        <View
          style={[
            styles.bottomContainer,
            { paddingBottom: Platform.OS === 'ios' ? 34 : 16 },
          ]}
          pointerEvents="box-none"
        >
          {config.stackBehavior === 'collapsed' && bottomExpanded && activeBottomCount > 1 && (
            <View style={{ width: toastWidth, marginBottom: 8 }} pointerEvents="box-none">
              <StackControlsBar
                onCollapse={() => setBottomExpanded(false)}
                onClearAll={hideAllToasts}
                material={config.material}
              />
            </View>
          )}
          <View
            style={[
              { width: toastWidth },
              bottomDeckHeight !== undefined ? { height: bottomDeckHeight } : null,
            ]}
            pointerEvents="box-none"
          >
            {bottomToasts.map((toast, index) => (
              <ToastRoot
                key={toast.id}
                toast={toast}
                onDismiss={() => removeToast(toast.id)}
                config={config}
                index={index}
                depth={bottomDepths[index]}
                stackCount={activeBottomCount}
                collapsed={isBottomCollapsed}
                onExpandStack={() => setBottomExpanded(true)}
                onMeasureHeight={setBottomFrontHeight}
              />
            ))}
          </View>
        </View>
      )}
    </View>
  );
});

ToastViewport.displayName = 'Toast.Viewport';

// ============================================================================
// Toast Title Component (for custom toasts)
// ============================================================================

const ToastTitle = forwardRef<React.ComponentRef<typeof Text>, ToastTitleProps>(
  ({ children, style }, ref) => {
    const theme = useTheme();

    return (
      <Text
        ref={ref}
        style={[styles.title, { fontSize: theme.typography.fontSizes[2].fontSize }, style]}
      >
        {children}
      </Text>
    );
  }
);

ToastTitle.displayName = 'Toast.Title';

// ============================================================================
// Toast Description Component (for custom toasts)
// ============================================================================

const ToastDescription = forwardRef<React.ComponentRef<typeof Text>, ToastDescriptionProps>(
  ({ children, style }, ref) => {
    const theme = useTheme();

    return (
      <Text
        ref={ref}
        style={[styles.description, { fontSize: theme.typography.fontSizes[1].fontSize }, style]}
      >
        {children}
      </Text>
    );
  }
);

ToastDescription.displayName = 'Toast.Description';

// ============================================================================
// Toast Close Component (for custom toasts)
// ============================================================================

const ToastClose = forwardRef<View, ToastCloseProps>(({ children, onPress, style }, ref) => {
  const theme = useTheme();
  const isDark = useThemeMode() === 'dark';
  const iconColor = isDark ? theme.colors.gray.dark[11] : theme.colors.gray[11];
  const closeBg = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  return (
    <Pressable
      ref={ref}
      android_ripple={null}
      onPress={onPress}
      style={({ pressed }) => [
        styles.closeButton,
        { backgroundColor: closeBg, opacity: pressed ? 0.7 : 1 },
        style,
      ]}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      {children || <XIcon width={11} height={11} color={iconColor} />}
    </Pressable>
  );
});

ToastClose.displayName = 'Toast.Close';

// ============================================================================
// Toast Action Component
// ============================================================================

const ToastAction = forwardRef<View, ToastActionProps>(({ label, onPress, style }, ref) => {
  const theme = useTheme();

  return (
    <Pressable
      ref={ref}
      android_ripple={null}
      onPress={onPress}
      style={({ pressed }) => [styles.actionButton, { opacity: pressed ? 0.7 : 1 }, style]}
    >
      <Text
        weight="semibold"
        style={[
          styles.actionText,
          {
            color:
              theme.accentColor === 'indigo'
                ? theme.colors.indigo[9]
                : theme.colors[theme.accentColor]?.[9] || theme.colors.indigo[9],
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
});

ToastAction.displayName = 'Toast.Action';

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  viewport: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'box-none',
  },
  topContainer: {
    position: 'absolute',
    top: 8,
    left: 16,
    right: 16,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTopAlign: {
    marginTop: 1,
  },
  semanticBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    gap: 2,
    justifyContent: 'center',
  },
  title: {
    fontWeight: '600',
  },
  description: {
    marginTop: 1,
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    marginLeft: 4,
  },
  actionText: {
    fontSize: 13,
  },
  closeButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  stackControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
});

// ============================================================================
// Compound Export
// ============================================================================

const Toast = {
  Root: ToastRoot,
  Viewport: ToastViewport,
  Title: ToastTitle,
  Description: ToastDescription,
  Close: ToastClose,
  Action: ToastAction,
};

export {
  Toast,
  ToastRoot,
  ToastViewport,
  ToastTitle,
  ToastDescription,
  ToastClose,
  ToastAction,
};

// Export types
export type {
  ToastVariant,
  ToastPosition,
  ToastStackBehavior,
  ToastOptions,
  ToastPromiseOptions,
  ToastData,
  ToastConfig,
  ResolvedToastConfig,
  ToastController,
  ToastContextValue,
  ToastRootProps,
  ToastViewportProps,
  ToastTitleProps,
  ToastDescriptionProps,
  ToastCloseProps,
  ToastActionProps,
};
