import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';
import { Text } from '../typography/Text';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../primitives/SurfaceBackdrop';
import { getMotionDuration } from '../../theme/motion';
import AnimatedPressable from '../primitives/AnimatedPressable';
import { triggerHaptic } from '../../utils/haptics';
import {
  FLOATING_TAB_BAR_METRICS,
  STRETCH_SCALE_X,
  STRETCH_SCALE_Y,
  clampPillCenter,
  computeCapsuleWidth,
  detectEnabledTabZone,
  detectTabZone,
  getNextEnabledTabValue,
  pillTranslateFor,
  resolveFloatingTabBarVisuals,
  type FloatingTabBarItemProps,
  type FloatingTabBarMetrics,
  type FloatingTabBarRootProps,
  type FloatingTabBarSize,
  type FloatingTabBarVariant,
  type FloatingTabBarZone,
} from './floatingTabBarShared';

// Re-export pure geometry helpers so unit tests and consumers can import them directly.
export {
  detectTabZone,
  detectEnabledTabZone,
  clampPillCenter,
  pillTranslateFor,
  computeCapsuleWidth,
  getNextEnabledTabValue,
};

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface ItemLayoutPatch {
  x?: number;
  width?: number;
  disabled?: boolean;
}

type SelectionSource = 'tap' | 'drag' | 'keyboard';

interface FloatingTabBarStableContext {
  select: (value: string, source?: SelectionSource) => void;
  reportLayout: (value: string, patch: ItemLayoutPatch) => void;
  forgetLayout: (value: string) => void;
  disabled: boolean;
  variant: FloatingTabBarVariant;
  metrics: FloatingTabBarMetrics;
  activeTintColor: string;
  inactiveTintColor: string;
  disabledTintColor: string;
  hoverBgColor: string;
  badgeBackgroundColor: string;
  badgeTextColor: string;
  badgeRingColor: string;
  innerPillRadius: number;
}

interface FloatingTabBarUnstableContext {
  activeValue: string;
  hoverValue: string | null;
}

const FloatingTabBarStableContext = createContext<FloatingTabBarStableContext | null>(null);
const FloatingTabBarUnstableContext = createContext<FloatingTabBarUnstableContext | null>(null);

function useFloatingTabBarStableContext(component: string) {
  const context = useContext(FloatingTabBarStableContext);
  if (!context) {
    throw new Error(`FloatingTabBar.${component} must be used within FloatingTabBar.Root`);
  }
  return context;
}

function useFloatingTabBarUnstableContext(component: string) {
  const context = useContext(FloatingTabBarUnstableContext);
  if (!context) {
    throw new Error(`FloatingTabBar.${component} must be used within FloatingTabBar.Root`);
  }
  return context;
}

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------

const STRETCH_STEP_DIVISOR = 28;

const FloatingTabBarRoot = ({
  children,
  value,
  onValueChange,
  onReselect,
  defaultValue,
  color,
  variant = 'dock',
  size = 3,
  radius = 'full',
  elevation = 2,
  inset = 16,
  floating = false,
  bottomOffset = 16,
  dragToSelect = true,
  disabled = false,
  hapticFeedback = true,
  accessibilityLabel = 'Tab bar',
  material,
  style,
  testID,
}: FloatingTabBarRootProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const reducedMotion = useReducedMotion();
  const resolvedMaterial = useResolvedSurfaceMaterial(material);
  const isTranslucent = resolvedMaterial !== 'solid';

  const metrics = FLOATING_TAB_BAR_METRICS[size];
  const visuals = useMemo(
    () =>
      resolveFloatingTabBarVisuals({
        theme,
        mode,
        color,
        variant,
        radius,
        elevation,
        inset,
        metrics,
        translucent: isTranslucent,
      }),
    [theme, mode, color, variant, radius, elevation, inset, metrics, isTranslucent]
  );

  // Controlled vs uncontrolled active state.
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string | undefined>(defaultValue);
  const activeValue = isControlled ? (value as string) : (internalValue ?? '');

  const activeRef = useRef(activeValue);
  activeRef.current = activeValue;

  const layoutsRef = useRef(new Map<string, ItemLayoutPatch>());
  const layoutsVersionRef = useRef(0);
  const [layoutTick, setLayoutTick] = useState(0);
  const [hoverValue, setHoverValue] = useState<string | null>(null);
  const [pillWidth, setPillWidth] = useState(0);

  // Track container ref & window X for accurate screen -> track coordinate mapping.
  const trackRef = useRef<View>(null);
  const trackPageXRef = useRef<number | null>(null);

  const measureTrackPageX = useCallback(() => {
    const node = trackRef.current as
      | (View & { getBoundingClientRect?: () => { left: number } })
      | null;
    if (!node) return;
    if (Platform.OS === 'web' && typeof node.getBoundingClientRect === 'function') {
      const rect = node.getBoundingClientRect();
      if (typeof rect.left === 'number' && !Number.isNaN(rect.left)) {
        trackPageXRef.current = rect.left;
      }
      return;
    }
    if (typeof node.measureInWindow === 'function') {
      node.measureInWindow((x) => {
        if (typeof x === 'number' && !Number.isNaN(x)) {
          trackPageXRef.current = x;
        }
      });
    }
  }, []);

  // Animated values (100% native-driver transform + opacity).
  const pillX = useRef(new Animated.Value(0)).current;
  const pillOpacity = useRef(new Animated.Value(0)).current;
  const pillStretch = useRef(new Animated.Value(0)).current;

  const draggingRef = useRef(false);
  const dragStartCenterRef = useRef(0);
  const lastTrackXRef = useRef(0);
  const hoverRef = useRef<string | null>(null);
  const pillMountedRef = useRef(false);
  const pillAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const stretchAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const stretchValRef = useRef(0);
  const snapBackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (snapBackTimerRef.current) {
        clearTimeout(snapBackTimerRef.current);
        snapBackTimerRef.current = null;
      }
      pillAnimRef.current?.stop();
      stretchAnimRef.current?.stop();
    };
  }, []);

  const reportLayout = useCallback((itemValue: string, patch: ItemLayoutPatch) => {
    const prev = layoutsRef.current.get(itemValue) ?? {};
    const next: ItemLayoutPatch = { ...prev, ...patch };
    layoutsRef.current.set(itemValue, next);

    const changed =
      (patch.x !== undefined && patch.x !== prev.x) ||
      (patch.width !== undefined && patch.width !== prev.width) ||
      (patch.disabled !== undefined && patch.disabled !== prev.disabled);

    if (changed) {
      layoutsVersionRef.current += 1;
      setLayoutTick(layoutsVersionRef.current);
    }
  }, []);

  const forgetLayout = useCallback((itemValue: string) => {
    if (!layoutsRef.current.has(itemValue)) return;
    layoutsRef.current.delete(itemValue);
    layoutsVersionRef.current += 1;
    setLayoutTick(layoutsVersionRef.current);
  }, []);

  const readyLayouts = useCallback((): FloatingTabBarZone[] => {
    const out: FloatingTabBarZone[] = [];
    layoutsRef.current.forEach((l, v) => {
      if (l.x !== undefined && l.width !== undefined) {
        out.push({ value: v, x: l.x, width: l.width, disabled: Boolean(l.disabled) });
      }
    });
    return out.sort((a, b) => a.x - b.x);
  }, []);

  const select = useCallback(
    (next: string, source: SelectionSource = 'tap') => {
      if (disabled) return;
      const entry = layoutsRef.current.get(next);
      if (entry?.disabled) return;

      if (next === activeRef.current) {
        if (onReselect) {
          onReselect(next);
          if (source === 'tap' && globalHaptics && hapticFeedback) {
            triggerHaptic('selection');
          }
        }
        return;
      }

      if (!isControlled) setInternalValue(next);
      onValueChange?.(next);
      // Drag commits already ticked `'selection'` on zone entry — avoid double-firing haptics.
      if (source !== 'drag' && globalHaptics && hapticFeedback) {
        triggerHaptic('press');
      }
    },
    [disabled, isControlled, onValueChange, onReselect, globalHaptics, hapticFeedback]
  );

  const positionPill = useCallback(
    (anchor: string, opts: { animate: boolean; spring?: boolean }) => {
      const entry = layoutsRef.current.get(anchor);
      if (!entry || entry.x === undefined || entry.width === undefined) {
        Animated.timing(pillOpacity, {
          toValue: 0,
          duration: getMotionDuration(theme.motion.durations.fast, reducedMotion),
          useNativeDriver: true,
        }).start();
        return;
      }

      const capsuleW = computeCapsuleWidth(entry.width, variant, metrics);
      setPillWidth((prev) => (prev === capsuleW ? prev : capsuleW));

      const center = entry.x + entry.width / 2;
      const translate = pillTranslateFor(center, capsuleW);

      pillAnimRef.current?.stop();

      if (!opts.animate || reducedMotion) {
        pillX.setValue(translate);
      } else {
        // Do NOT reset pillX to a stale pre-animation value — let the native driver
        // smoothly redirect from its live in-flight position on rapid tap interruptions.
        const anim = opts.spring
          ? Animated.spring(pillX, {
              toValue: translate,
              tension: theme.motion.springs.snappy.tension,
              friction: theme.motion.springs.snappy.friction,
              useNativeDriver: true,
            })
          : Animated.timing(pillX, {
              toValue: translate,
              duration: getMotionDuration(theme.motion.timings.field.duration, reducedMotion),
              easing: theme.motion.timings.field.easing,
              useNativeDriver: true,
            });
        pillAnimRef.current = anim;
        anim.start();
      }

      Animated.timing(pillOpacity, {
        toValue: 1,
        duration: getMotionDuration(theme.motion.durations.fast, reducedMotion),
        useNativeDriver: true,
      }).start();
    },
    [variant, metrics, pillX, pillOpacity, reducedMotion, theme.motion]
  );

  useEffect(() => {
    if (draggingRef.current) return;
    if (!activeValue) {
      Animated.timing(pillOpacity, {
        toValue: 0,
        duration: getMotionDuration(theme.motion.durations.fast, reducedMotion),
        useNativeDriver: true,
      }).start();
      return;
    }
    positionPill(activeValue, { animate: pillMountedRef.current, spring: true });
    if (layoutsRef.current.has(activeValue)) {
      pillMountedRef.current = true;
    }
  }, [activeValue, layoutTick, positionPill, pillOpacity, reducedMotion, theme.motion.durations.fast]);

  // Keep pillWidth ref for PanResponder without rebuilding responder on every width update.
  const pillWidthRef = useRef(pillWidth);
  pillWidthRef.current = pillWidth;

  const panResponder = useMemo(() => {
    const canDrag = () =>
      dragToSelect && !disabled && readyLayouts().filter((l) => !l.disabled).length >= 2;

    const isHorizontal = (_e: GestureResponderEvent, g: PanResponderGestureState) =>
      canDrag() && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.2;

    const resolveTrackX = (g: PanResponderGestureState): number => {
      const screenX = typeof g.moveX === 'number' && g.moveX !== 0 ? g.moveX : g.x0 + g.dx;
      if (trackPageXRef.current !== null && typeof screenX === 'number' && !Number.isNaN(screenX)) {
        return screenX - trackPageXRef.current;
      }
      return dragStartCenterRef.current + (typeof g.dx === 'number' ? g.dx : 0);
    };

    const trackFinger = (trackX: number) => {
      const layouts = readyLayouts();
      if (layouts.length === 0) return;

      const firstCenter = layouts[0].x + layouts[0].width / 2;
      const lastZone = layouts[layouts.length - 1];
      const lastCenter = lastZone.x + lastZone.width / 2;
      const clamped = clampPillCenter(trackX, firstCenter, lastCenter);

      const step = Math.abs(trackX - lastTrackXRef.current);
      lastTrackXRef.current = trackX;

      const activeW =
        pillWidthRef.current || computeCapsuleWidth(layouts[0].width, variant, metrics);

      pillAnimRef.current?.stop();
      pillX.setValue(pillTranslateFor(clamped, activeW));

      if (!reducedMotion) {
        stretchAnimRef.current?.stop();
        const target = Math.min(1, step / STRETCH_STEP_DIVISOR);
        stretchValRef.current = stretchValRef.current * 0.55 + target * 0.45;
        pillStretch.setValue(stretchValRef.current);
      }

      const idx = detectEnabledTabZone(layouts, trackX);
      const zoneValue = idx >= 0 ? layouts[idx].value : null;
      if (zoneValue !== hoverRef.current) {
        hoverRef.current = zoneValue;
        if (zoneValue && zoneValue !== activeRef.current && globalHaptics && hapticFeedback) {
          triggerHaptic('selection');
        }
        setHoverValue(zoneValue);
      }
    };

    const endDrag = (trackX: number) => {
      draggingRef.current = false;
      const layouts = readyLayouts();
      const idx = detectEnabledTabZone(layouts, trackX);
      const zoneValue = idx >= 0 ? layouts[idx].value : null;

      hoverRef.current = null;
      setHoverValue(null);

      stretchAnimRef.current?.stop();
      stretchValRef.current = 0;
      const decay = Animated.timing(pillStretch, {
        toValue: 0,
        duration: getMotionDuration(theme.motion.durations.fast, reducedMotion),
        useNativeDriver: true,
      });
      stretchAnimRef.current = decay;
      decay.start();

      if (zoneValue && zoneValue !== activeRef.current) {
        const prevActive = activeRef.current;
        select(zoneValue, 'drag');
        if (snapBackTimerRef.current) clearTimeout(snapBackTimerRef.current);
        snapBackTimerRef.current = setTimeout(() => {
          snapBackTimerRef.current = null;
          if (!draggingRef.current && activeRef.current === prevActive) {
            positionPill(activeRef.current, { animate: true, spring: true });
          }
        }, 48);
      } else {
        positionPill(activeRef.current, { animate: true, spring: true });
      }
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: isHorizontal,
      onMoveShouldSetPanResponderCapture: isHorizontal,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (_e, g) => {
        draggingRef.current = true;
        measureTrackPageX();
        const activeEntry = layoutsRef.current.get(activeRef.current);
        if (activeEntry && activeEntry.x !== undefined && activeEntry.width !== undefined) {
          dragStartCenterRef.current = activeEntry.x + activeEntry.width / 2;
        } else {
          const layouts = readyLayouts();
          dragStartCenterRef.current =
            layouts.length > 0 ? layouts[0].x + layouts[0].width / 2 : 0;
        }
        lastTrackXRef.current = resolveTrackX(g);
        pillStretch.setValue(0);
      },
      onPanResponderMove: (_e, g) => {
        if (!draggingRef.current) return;
        trackFinger(resolveTrackX(g));
      },
      onPanResponderRelease: (_e, g) => endDrag(resolveTrackX(g)),
      onPanResponderTerminate: (_e, g) => endDrag(resolveTrackX(g)),
    });
  }, [
    dragToSelect,
    disabled,
    readyLayouts,
    variant,
    metrics,
    pillX,
    pillStretch,
    reducedMotion,
    globalHaptics,
    hapticFeedback,
    select,
    positionPill,
    measureTrackPageX,
    theme.motion.durations.fast,
  ]);

  // WAI-ARIA Web keyboard navigation (ArrowLeft / ArrowRight / Home / End).
  const webKeyboardProps = useMemo(() => {
    if (Platform.OS !== 'web') return {};
    return {
      onKeyDown: (e: { key?: string; preventDefault?: () => void }) => {
        if (disabled) return;
        let dir: 'next' | 'prev' | 'first' | 'last' | null = null;
        if (e.key === 'ArrowRight') dir = 'next';
        else if (e.key === 'ArrowLeft') dir = 'prev';
        else if (e.key === 'Home') dir = 'first';
        else if (e.key === 'End') dir = 'last';
        if (!dir) return;
        const next = getNextEnabledTabValue(readyLayouts(), activeRef.current, dir);
        if (next) {
          e.preventDefault?.();
          select(next, 'keyboard');
        }
      },
    };
  }, [disabled, readyLayouts, select]);

  const stableContextValue = useMemo<FloatingTabBarStableContext>(
    () => ({
      select,
      reportLayout,
      forgetLayout,
      disabled,
      variant,
      metrics,
      activeTintColor: visuals.activeTintColor,
      inactiveTintColor: visuals.inactiveTintColor,
      disabledTintColor: visuals.disabledTintColor,
      hoverBgColor: visuals.hoverBgColor,
      badgeBackgroundColor: visuals.badgeBackgroundColor,
      badgeTextColor: visuals.badgeTextColor,
      badgeRingColor: visuals.badgeRingColor,
      innerPillRadius: visuals.innerPillRadius,
    }),
    [select, reportLayout, forgetLayout, disabled, variant, metrics, visuals]
  );

  const unstableContextValue = useMemo<FloatingTabBarUnstableContext>(
    () => ({ activeValue, hoverValue }),
    [activeValue, hoverValue]
  );

  const pillScaleX = pillStretch.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1 + STRETCH_SCALE_X],
  });
  const pillScaleY = pillStretch.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1 - STRETCH_SCALE_Y],
  });

  const barElement = (
    <View
      testID={testID}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[visuals.surfaceStyle, style]}
      {...(webKeyboardProps as Record<string, unknown>)}
    >
      <SurfaceBackdrop
        material={material}
        borderRadius={visuals.outerRadius}
        continuousCurve={radius !== 'full'}
        interactive
      />
      <View
        ref={trackRef}
        style={styles.track}
        onLayout={measureTrackPageX}
        {...panResponder.panHandlers}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            visuals.pillBaseStyle,
            {
              width: pillWidth,
              opacity: pillOpacity,
              transform: [
                { translateX: pillX },
                { scaleX: pillScaleX },
                { scaleY: pillScaleY },
              ],
            },
          ]}
        />
        {children}
      </View>
    </View>
  );

  return (
    <FloatingTabBarStableContext.Provider value={stableContextValue}>
      <FloatingTabBarUnstableContext.Provider value={unstableContextValue}>
        {floating ? (
          <View pointerEvents="box-none" style={[styles.floatingWrapper, { bottom: bottomOffset }]}>
            {barElement}
          </View>
        ) : (
          barElement
        )}
      </FloatingTabBarUnstableContext.Provider>
    </FloatingTabBarStableContext.Provider>
  );
};

FloatingTabBarRoot.displayName = 'FloatingTabBarRoot';

// ---------------------------------------------------------------------------
// Item
// ---------------------------------------------------------------------------

const FloatingTabBarItem = ({
  value,
  label,
  icon,
  activeIcon,
  badge,
  disabled,
  accessibilityLabel,
  style,
  testID,
}: FloatingTabBarItemProps) => {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const stable = useFloatingTabBarStableContext('Item');
  const { activeValue, hoverValue } = useFloatingTabBarUnstableContext('Item');
  const {
    select,
    reportLayout,
    forgetLayout,
    disabled: rootDisabled,
    variant,
    metrics,
    activeTintColor,
    inactiveTintColor,
    disabledTintColor,
    hoverBgColor,
    badgeBackgroundColor,
    badgeTextColor,
    badgeRingColor,
    innerPillRadius,
  } = stable;

  const isDisabled = rootDisabled || !!disabled;
  const isActive = activeValue === value;
  const isHot = isActive || hoverValue === value;
  const [webHovered, setWebHovered] = useState(false);

  // Sync disabled state with Root so drag-to-select & keyboard nav skip disabled items.
  useEffect(() => {
    reportLayout(value, { disabled: isDisabled });
  }, [value, isDisabled, reportLayout]);

  useEffect(() => () => forgetLayout(value), [value, forgetLayout]);

  // Subtle tactile icon scale on activation.
  const progress = useRef(new Animated.Value(isHot ? 1 : 0)).current;
  useEffect(() => {
    const duration = getMotionDuration(theme.motion.durations.normal, reducedMotion);
    if (duration === 0) {
      progress.setValue(isHot ? 1 : 0);
      return;
    }
    Animated.timing(progress, {
      toValue: isHot ? 1 : 0,
      duration,
      easing: theme.motion.easings.easeOut,
      useNativeDriver: true,
    }).start();
  }, [isHot, progress, reducedMotion, theme.motion]);

  const iconScale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });

  const tintColor = isDisabled ? disabledTintColor : isHot ? activeTintColor : inactiveTintColor;
  const chosenIcon = isHot && activeIcon ? activeIcon : icon;
  const iconOwnProps = (chosenIcon?.props ?? {}) as { size?: number; color?: string };
  const iconElement =
    React.isValidElement(chosenIcon) && chosenIcon.type !== Text
      ? React.cloneElement(chosenIcon as React.ReactElement<Record<string, unknown>>, {
          size: iconOwnProps.size ?? metrics.iconSize,
          color: iconOwnProps.color ?? tintColor,
        })
      : chosenIcon;

  const badgeNode =
    badge === undefined || badge === null ? null : typeof badge === 'number' ? (
      <View
        style={[
          styles.badge,
          {
            minWidth: metrics.badgeSize,
            height: metrics.badgeSize,
            backgroundColor: badgeBackgroundColor,
            borderColor: badgeRingColor,
          },
        ]}
      >
        <Text
          style={[
            styles.badgeText,
            { color: badgeTextColor, fontSize: metrics.badgeFontSize, lineHeight: metrics.badgeFontSize + 2 },
          ]}
        >
          {badge > 99 ? '99+' : badge}
        </Text>
      </View>
    ) : (
      <View style={styles.badgeAnchor}>{badge}</View>
    );

  const showLabel = variant !== 'icons' && label !== undefined && label !== null;
  const resolvedA11yLabel =
    accessibilityLabel ?? (typeof label === 'string' ? label : value);

  const webHoverProps =
    Platform.OS === 'web'
      ? {
          onHoverIn: () => !isDisabled && setWebHovered(true),
          onHoverOut: () => setWebHovered(false),
        }
      : {};

  return (
    <AnimatedPressable
      testID={testID}
      style={[
        styles.item,
        { borderRadius: innerPillRadius },
        webHovered && !isHot && !isDisabled ? { backgroundColor: hoverBgColor } : undefined,
        style,
      ]}
      onPress={() => select(value, 'tap')}
      disabled={isDisabled}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive, disabled: isDisabled }}
      accessibilityLabel={resolvedA11yLabel}
      pressedScale={0.96}
      animationDuration={theme.motion.durations.fast}
      hapticFeedback={false}
      onLayout={(e) =>
        reportLayout(value, {
          x: e.nativeEvent.layout.x,
          width: e.nativeEvent.layout.width,
          disabled: isDisabled,
        })
      }
      {...(webHoverProps as Record<string, unknown>)}
    >
      <View
        style={[
          styles.itemInner,
          showLabel
            ? { paddingVertical: metrics.itemPaddingVertical }
            : { minHeight: metrics.iconOnlyHeight },
        ]}
      >
        <View style={styles.iconWrap}>
          <Animated.View style={{ transform: [{ scale: iconScale }] }}>{iconElement}</Animated.View>
          {badgeNode ? (
            <View style={styles.badgeWrap} pointerEvents="none">
              {badgeNode}
            </View>
          ) : null}
        </View>
        {showLabel ? (
          <Text
            size={1}
            numberOfLines={1}
            style={{
              color: tintColor,
              fontSize: metrics.fontSize,
              lineHeight: metrics.lineHeight,
              marginTop: metrics.labelGap,
              fontWeight: isHot ? '600' : '500',
              opacity: isDisabled ? 0.55 : 1,
            }}
          >
            {label}
          </Text>
        ) : null}
      </View>
    </AnimatedPressable>
  );
};

FloatingTabBarItem.displayName = 'FloatingTabBarItem';

// ---------------------------------------------------------------------------
// Compound attachment
// ---------------------------------------------------------------------------

interface FloatingTabBarCompound {
  Root: typeof FloatingTabBarRoot;
  Item: typeof FloatingTabBarItem;
}

export const FloatingTabBar: FloatingTabBarCompound = {
  Root: FloatingTabBarRoot,
  Item: FloatingTabBarItem,
};

export type {
  FloatingTabBarRootProps,
  FloatingTabBarItemProps,
  FloatingTabBarSize,
  FloatingTabBarVariant,
  FloatingTabBarZone,
};

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
  },
  track: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    position: 'relative',
  },
  item: {
    flex: 1,
  },
  itemInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeWrap: {
    position: 'absolute',
    top: -6,
    right: -10,
  },
  badge: {
    borderRadius: 9999,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  badgeText: {
    fontWeight: '700',
    textAlign: 'center',
  },
  badgeAnchor: {},
});
