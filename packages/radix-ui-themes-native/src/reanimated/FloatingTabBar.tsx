import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Text } from '../components/typography/Text';
import { useTheme, useThemeMode, useHaptics } from '../hooks/useTheme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../components/primitives/SurfaceBackdrop';
import { getMotionDuration } from '../theme/motion';
import AnimatedPressable from '../components/primitives/AnimatedPressable';
import { triggerHaptic } from '../utils/haptics';
import {
  FLOATING_TAB_BAR_METRICS,
  STRETCH_SCALE_X,
  STRETCH_SCALE_Y,
  computeCapsuleWidth,
  getNextEnabledTabValue,
  resolveFloatingTabBarVisuals,
  type FloatingTabBarItemProps,
  type FloatingTabBarMetrics,
  type FloatingTabBarRootProps,
  type FloatingTabBarSize,
  type FloatingTabBarVariant,
  type FloatingTabBarZone,
} from '../components/navigation/floatingTabBarShared';

interface ItemLayoutPatch {
  x?: number;
  width?: number;
  disabled?: boolean;
}

interface MeasuredZone {
  value: string;
  x: number;
  width: number;
  center: number;
  capsuleWidth: number;
  disabled: boolean;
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

const STRETCH_VELOCITY_DIVISOR = 900;
const PILL_SPRING = { damping: 24, stiffness: 320, mass: 0.85 };

/**
 * UI-thread Reanimated + Gesture Handler FloatingTabBar.
 * Drop-in replacement for `FloatingTabBar` from `radix-native-ui` with 120Hz
 * finger-tracked pill motion, dynamic capsule width, and velocity-driven liquid stretch.
 */
const FloatingTabBarRoot = ({
  children,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  onReselect,
  variant = 'dock',
  color,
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

  const isControlled = controlledValue !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const activeValue = isControlled ? controlledValue : internalValue;
  const [hoverValue, setHoverValue] = useState<string | null>(null);

  const activeRef = useRef(activeValue);
  activeRef.current = activeValue;

  const layoutsRef = useRef<Record<string, ItemLayoutPatch>>({});
  const [layoutTick, setLayoutTick] = useState(0);

  const zonesShared = useSharedValue<MeasuredZone[]>([]);
  const pillX = useSharedValue(0);
  const pillW = useSharedValue(0);
  const pillOpacity = useSharedValue(0);
  const pillStretch = useSharedValue(0);
  const lastHoverIndex = useSharedValue(-1);
  const hasPositionedRef = useRef(false);
  const snapBackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (snapBackTimerRef.current) {
        clearTimeout(snapBackTimerRef.current);
        snapBackTimerRef.current = null;
      }
    };
  }, []);

  const syncZones = useCallback(() => {
    const next: MeasuredZone[] = Object.entries(layoutsRef.current)
      .filter(([, l]) => l.x !== undefined && l.width !== undefined)
      .map(([v, l]) => {
        const w = l.width as number;
        return {
          value: v,
          x: l.x as number,
          width: w,
          center: (l.x as number) + w / 2,
          capsuleWidth: computeCapsuleWidth(w, variant, metrics),
          disabled: Boolean(l.disabled),
        };
      })
      .sort((a, b) => a.x - b.x);
    zonesShared.value = next;
    return next;
  }, [zonesShared, variant, metrics]);

  useEffect(() => {
    syncZones();
  }, [syncZones]);

  const reportLayout = useCallback(
    (itemValue: string, patch: ItemLayoutPatch) => {
      const prev = layoutsRef.current[itemValue] ?? {};
      const next: ItemLayoutPatch = { ...prev, ...patch };
      if (prev.x === next.x && prev.width === next.width && prev.disabled === next.disabled) {
        return;
      }
      layoutsRef.current[itemValue] = next;
      syncZones();
      setLayoutTick((t) => t + 1);
    },
    [syncZones]
  );

  const forgetLayout = useCallback(
    (itemValue: string) => {
      if (!(itemValue in layoutsRef.current)) return;
      delete layoutsRef.current[itemValue];
      syncZones();
      setLayoutTick((t) => t + 1);
    },
    [syncZones]
  );

  const select = useCallback(
    (nextValue: string, source: SelectionSource = 'tap') => {
      if (disabled) return;
      const entry = layoutsRef.current[nextValue];
      if (entry?.disabled) return;

      if (nextValue === activeRef.current) {
        if (onReselect) {
          onReselect(nextValue);
          if (source === 'tap' && globalHaptics && hapticFeedback) {
            triggerHaptic('selection');
          }
        }
        return;
      }

      if (!isControlled) {
        setInternalValue(nextValue);
      }
      onValueChange?.(nextValue);
      if (source !== 'drag' && globalHaptics && hapticFeedback) {
        triggerHaptic('press');
      }
    },
    [disabled, globalHaptics, hapticFeedback, isControlled, onValueChange, onReselect]
  );

  const positionPill = useCallback(
    (targetValue: string, animate: boolean) => {
      const l = layoutsRef.current[targetValue];
      if (!l || l.x === undefined || l.width === undefined) {
        pillOpacity.value = reducedMotion ? 0 : withTiming(0, { duration: 100 });
        return;
      }

      const capsuleW = computeCapsuleWidth(l.width, variant, metrics);
      const center = l.x + l.width / 2;
      const targetX = center - capsuleW / 2;

      pillOpacity.value = reducedMotion ? 1 : withTiming(1, { duration: 120 });

      if (!animate || reducedMotion || !hasPositionedRef.current) {
        hasPositionedRef.current = true;
        pillX.value = targetX;
        pillW.value = capsuleW;
      } else {
        pillX.value = withSpring(targetX, PILL_SPRING);
        pillW.value = withSpring(capsuleW, PILL_SPRING);
      }
    },
    [variant, metrics, pillX, pillW, pillOpacity, reducedMotion]
  );

  useEffect(() => {
    positionPill(activeValue, hasPositionedRef.current);
  }, [activeValue, layoutTick, positionPill]);

  const onHoverZoneChangeJS = useCallback(
    (zoneValue: string | null) => {
      setHoverValue(zoneValue);
      if (zoneValue && zoneValue !== activeRef.current && globalHaptics && hapticFeedback) {
        triggerHaptic('selection');
      }
    },
    [globalHaptics, hapticFeedback]
  );

  const onCommitZoneJS = useCallback(
    (zoneValue: string | null) => {
      setHoverValue(null);
      if (zoneValue && zoneValue !== activeRef.current) {
        const prevActive = activeRef.current;
        select(zoneValue, 'drag');
        if (snapBackTimerRef.current) clearTimeout(snapBackTimerRef.current);
        snapBackTimerRef.current = setTimeout(() => {
          snapBackTimerRef.current = null;
          if (activeRef.current === prevActive) {
            positionPill(activeRef.current, true);
          }
        }, 48);
      } else {
        positionPill(activeRef.current, true);
      }
    },
    [select, positionPill]
  );

  const panGesture = useMemo(() => {
    return Gesture.Pan()
      .enabled(dragToSelect && !disabled)
      .activeOffsetX([-8, 8])
      .failOffsetY([-12, 12])
      .onStart(() => {
        pillStretch.value = 0;
        lastHoverIndex.value = -1;
      })
      .onUpdate((e) => {
        const zones = zonesShared.value;
        if (zones.length < 2) return;

        let enabledCount = 0;
        for (let i = 0; i < zones.length; i++) {
          if (!zones[i].disabled) enabledCount++;
        }
        if (enabledCount < 2) return;

        const firstCenter = zones[0].center;
        const lastCenter = zones[zones.length - 1].center;
        const clampedCenter = Math.min(lastCenter, Math.max(firstCenter, e.x));

        let hoveredIdx = -1;
        for (let i = 0; i < zones.length; i++) {
          const z = zones[i];
          if (e.x >= z.x && e.x <= z.x + z.width) {
            hoveredIdx = z.disabled ? -1 : i;
            break;
          }
        }

        const activeW =
          hoveredIdx >= 0
            ? zones[hoveredIdx].capsuleWidth
            : pillW.value > 0
              ? pillW.value
              : zones[0].capsuleWidth;

        pillX.value = clampedCenter - activeW / 2;
        if (hoveredIdx >= 0 && pillW.value !== activeW) {
          pillW.value = reducedMotion ? activeW : withSpring(activeW, PILL_SPRING);
        }

        if (!reducedMotion) {
          const speedRatio = Math.min(1, Math.abs(e.velocityX) / STRETCH_VELOCITY_DIVISOR);
          pillStretch.value = pillStretch.value * 0.6 + speedRatio * 0.4;
        }

        if (hoveredIdx !== lastHoverIndex.value) {
          lastHoverIndex.value = hoveredIdx;
          runOnJS(onHoverZoneChangeJS)(hoveredIdx >= 0 ? zones[hoveredIdx].value : null);
        }
      })
      .onEnd((e) => {
        pillStretch.value = reducedMotion ? 0 : withTiming(0, { duration: 140 });
        const zones = zonesShared.value;
        let hoveredIdx = -1;
        for (let i = 0; i < zones.length; i++) {
          const z = zones[i];
          if (e.x >= z.x && e.x <= z.x + z.width) {
            hoveredIdx = z.disabled ? -1 : i;
            break;
          }
        }
        lastHoverIndex.value = -1;
        runOnJS(onCommitZoneJS)(hoveredIdx >= 0 ? zones[hoveredIdx].value : null);
      });
  }, [
    dragToSelect,
    disabled,
    zonesShared,
    pillX,
    pillW,
    pillStretch,
    reducedMotion,
    lastHoverIndex,
    onHoverZoneChangeJS,
    onCommitZoneJS,
  ]);

  const pillAnimatedStyle = useAnimatedStyle(() => {
    const sx = 1 + pillStretch.value * STRETCH_SCALE_X;
    const sy = 1 - pillStretch.value * STRETCH_SCALE_Y;
    return {
      width: pillW.value,
      opacity: pillOpacity.value,
      transform: [{ translateX: pillX.value }, { scaleX: sx }, { scaleY: sy }],
    };
  });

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
        const zones: FloatingTabBarZone[] = Object.entries(layoutsRef.current)
          .filter(([, l]) => l.x !== undefined && l.width !== undefined)
          .map(([v, l]) => ({
            value: v,
            x: l.x as number,
            width: l.width as number,
            disabled: Boolean(l.disabled),
          }))
          .sort((a, b) => a.x - b.x);
        const next = getNextEnabledTabValue(zones, activeRef.current, dir);
        if (next) {
          e.preventDefault?.();
          select(next, 'keyboard');
        }
      },
    };
  }, [disabled, select]);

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
      <GestureDetector gesture={panGesture}>
        <View style={styles.track}>
          <Animated.View
            pointerEvents="none"
            style={[visuals.pillBaseStyle, pillAnimatedStyle]}
          />
          {children}
        </View>
      </GestureDetector>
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

  useEffect(() => {
    reportLayout(value, { disabled: isDisabled });
  }, [value, isDisabled, reportLayout]);

  useEffect(() => () => forgetLayout(value), [value, forgetLayout]);

  const progress = useSharedValue(isHot ? 1 : 0);

  useEffect(() => {
    const target = isHot ? 1 : 0;
    const duration = getMotionDuration(theme.motion.durations.normal, reducedMotion);
    progress.value = duration === 0 ? target : withTiming(target, { duration });
  }, [isHot, reducedMotion, progress, theme.motion.durations.normal]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + progress.value * 0.06 }],
  }));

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
          <Animated.View style={iconAnimatedStyle}>{iconElement}</Animated.View>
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
