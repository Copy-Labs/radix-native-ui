import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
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
import { getVariantColors } from '../theme/color-helpers';
import AnimatedPressable from '../components/primitives/AnimatedPressable';
import { triggerHaptic } from '../utils/haptics';
import type {
  FloatingTabBarRootProps,
  FloatingTabBarItemProps,
  FloatingTabBarSize,
  FloatingTabBarVariant,
  FloatingTabBarZone,
} from '../components/navigation/FloatingTabBar';

interface ItemLayout {
  x?: number;
  width?: number;
  iconY?: number;
}

interface MeasuredZone {
  value: string;
  x: number;
  width: number;
  center: number;
}

interface FloatingTabBarStableContext {
  select: (value: string) => void;
  reportLayout: (value: string, patch: ItemLayout) => void;
  forgetLayout: (value: string) => void;
  disabled: boolean;
  hapticFeedback: boolean;
  variant: FloatingTabBarVariant;
  size: FloatingTabBarSize;
  metrics: { iconSize: number; fontSize: number; paddingVertical: number; pillSize: number };
  activePillColor: string;
  activeTintColor: string;
  inactiveTintColor: string;
  disabledTintColor: string;
  badgeBackgroundColor: string;
  badgeTextColor: string;
  surfaceColor: string;
  radii: number;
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

const SIZE_METRICS: Record<FloatingTabBarSize, FloatingTabBarStableContext['metrics']> = {
  1: { iconSize: 16, fontSize: 10, paddingVertical: 6, pillSize: 30 },
  2: { iconSize: 18, fontSize: 11, paddingVertical: 7, pillSize: 34 },
  3: { iconSize: 21, fontSize: 12, paddingVertical: 8, pillSize: 40 },
  4: { iconSize: 24, fontSize: 13, paddingVertical: 10, pillSize: 46 },
};

const ELEVATION_SHADOWS: Record<number, ViewStyle> = {
  0: {},
  1: { shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  2: { shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  3: { shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 10 },
};

const STRETCH_VELOCITY_DIVISOR = 900;
const STRETCH_SCALE_X = 0.22;
const STRETCH_SCALE_Y = 0.15;

/**
 * UI-thread Reanimated + Gesture Handler FloatingTabBar.
 * Drop-in replacement for `FloatingTabBar` from `radix-native-ui` with 120Hz
 * finger-tracked pill motion and velocity-driven liquid stretch.
 */
const FloatingTabBarRoot = ({
  children,
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  variant = 'pill',
  color,
  size = 3,
  radius = 'full',
  elevation = 2,
  inset = 16,
  dragToSelect = true,
  disabled = false,
  hapticFeedback = true,
  style,
}: FloatingTabBarRootProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const reducedMotion = useReducedMotion();
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const activeColor = color ?? theme.accentColor;
  const softColors = getVariantColors(theme, activeColor, mode, 'soft', false);
  const solidColors = getVariantColors(theme, activeColor, mode, 'solid', false);
  const radii = theme.radii[radius] ?? theme.radii.full;
  const metrics = SIZE_METRICS[size];
  const surfaceColor = isDark ? grayScale['2'] : grayScale['1'];

  const isControlled = controlledValue !== undefined;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const activeValue = isControlled ? controlledValue : internalValue;
  const [hoverValue, setHoverValue] = useState<string | null>(null);

  const activeRef = useRef(activeValue);
  activeRef.current = activeValue;

  const layoutsRef = useRef<Record<string, ItemLayout>>({});
  const [layoutTick, setLayoutTick] = useState(0);

  const zonesShared = useSharedValue<MeasuredZone[]>([]);
  const pillX = useSharedValue(0);
  const pillY = useSharedValue(0);
  const pillOpacity = useSharedValue(0);
  const pillStretch = useSharedValue(0);
  const lastHoverIndex = useSharedValue(-1);
  const hasPositionedRef = useRef(false);

  const itemCount = React.Children.count(children);
  const avgWidth = useMemo(() => {
    const measured = Object.values(layoutsRef.current).filter(
      (l): l is Required<Pick<ItemLayout, 'x' | 'width'>> & ItemLayout =>
        l.x !== undefined && l.width !== undefined
    );
    if (measured.length === 0) return metrics.pillSize + 24;
    return measured.reduce((sum, l) => sum + l.width, 0) / measured.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layoutTick, metrics.pillSize, itemCount]);

  const effectivePillWidth =
    variant === 'pill' ? Math.max(metrics.pillSize + 12, avgWidth - 10) : metrics.pillSize;

  const syncZones = useCallback(() => {
    const next: MeasuredZone[] = Object.entries(layoutsRef.current)
      .filter(([, l]) => l.x !== undefined && l.width !== undefined)
      .map(([v, l]) => ({
        value: v,
        x: l.x as number,
        width: l.width as number,
        center: (l.x as number) + (l.width as number) / 2,
      }))
      .sort((a, b) => a.x - b.x);
    zonesShared.value = next;
    return next;
  }, [zonesShared]);

  const reportLayoutImpl = useCallback(
    (itemValue: string, patch: ItemLayout) => {
      const prev = layoutsRef.current[itemValue] ?? {};
      const next = { ...prev, ...patch };
      if (prev.x === next.x && prev.width === next.width && prev.iconY === next.iconY) {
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
    (nextValue: string) => {
      if (disabled) return;
      if (globalHaptics && hapticFeedback && nextValue !== activeRef.current) {
        triggerHaptic('selection');
      }
      if (!isControlled) {
        setInternalValue(nextValue);
      }
      onValueChange?.(nextValue);
    },
    [disabled, globalHaptics, hapticFeedback, isControlled, onValueChange]
  );

  const positionPill = useCallback(
    (targetValue: string, animate: boolean) => {
      const l = layoutsRef.current[targetValue];
      if (!l || l.x === undefined || l.width === undefined) return;
      const center = l.x + l.width / 2;
      const targetX = center - effectivePillWidth / 2;
      const targetY =
        variant === 'pill'
          ? Math.max(4, (l.iconY ?? metrics.paddingVertical) - 4)
          : (l.iconY ?? metrics.paddingVertical);

      pillY.value = targetY;
      pillOpacity.value = 1;

      if (!animate || reducedMotion || !hasPositionedRef.current) {
        hasPositionedRef.current = true;
        pillX.value = targetX;
      } else {
        pillX.value = withSpring(targetX, { damping: 24, stiffness: 320, mass: 0.85 });
      }
    },
    [effectivePillWidth, variant, metrics.paddingVertical, pillX, pillY, pillOpacity, reducedMotion]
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
        select(zoneValue);
      } else {
        positionPill(activeRef.current, true);
      }
    },
    [select, positionPill]
  );

  const panGesture = useMemo(() => {
    return Gesture.Pan()
      .enabled(dragToSelect && !disabled)
      .activeOffsetX([-10, 10])
      .failOffsetY([-12, 12])
      .onStart(() => {
        pillStretch.value = 0;
        lastHoverIndex.value = -1;
      })
      .onUpdate((e) => {
        const zones = zonesShared.value;
        if (zones.length < 2) return;
        const firstCenter = zones[0].center;
        const lastCenter = zones[zones.length - 1].center;
        const clampedCenter = Math.min(lastCenter, Math.max(firstCenter, e.x));
        pillX.value = clampedCenter - effectivePillWidth / 2;

        if (!reducedMotion) {
          const speedRatio = Math.min(1, Math.abs(e.velocityX) / STRETCH_VELOCITY_DIVISOR);
          pillStretch.value = pillStretch.value * 0.6 + speedRatio * 0.4;
        }

        let hoveredIdx = -1;
        for (let i = 0; i < zones.length; i++) {
          const z = zones[i];
          if (e.x >= z.x && e.x <= z.x + z.width) {
            hoveredIdx = i;
            break;
          }
        }
        if (hoveredIdx !== lastHoverIndex.value) {
          lastHoverIndex.value = hoveredIdx;
          runOnJS(onHoverZoneChangeJS)(hoveredIdx >= 0 ? zones[hoveredIdx].value : null);
        }
      })
      .onEnd((e) => {
        pillStretch.value = reducedMotion ? 0 : withTiming(0, { duration: 150 });
        const zones = zonesShared.value;
        let hoveredIdx = -1;
        for (let i = 0; i < zones.length; i++) {
          const z = zones[i];
          if (e.x >= z.x && e.x <= z.x + z.width) {
            hoveredIdx = i;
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
    pillStretch,
    effectivePillWidth,
    reducedMotion,
    lastHoverIndex,
    onHoverZoneChangeJS,
    onCommitZoneJS,
  ]);

  const pillAnimatedStyle = useAnimatedStyle(() => {
    const sx = 1 + pillStretch.value * STRETCH_SCALE_X;
    const sy = 1 - pillStretch.value * STRETCH_SCALE_Y;
    return {
      opacity: pillOpacity.value,
      transform: [
        { translateX: pillX.value },
        { translateY: pillY.value },
        { scaleX: sx },
        { scaleY: sy },
      ],
    };
  });

  const stableContextValue = useMemo<FloatingTabBarStableContext>(
    () => ({
      select,
      reportLayout: reportLayoutImpl,
      forgetLayout,
      disabled,
      hapticFeedback,
      variant,
      size,
      metrics,
      activePillColor: softColors.backgroundColor ?? grayScale['4'],
      activeTintColor: softColors.textColor,
      inactiveTintColor: grayScale[10],
      disabledTintColor: grayScale['7'],
      badgeBackgroundColor: activeColor === 'gray' ? grayScale['11'] : solidColors.backgroundColor,
      badgeTextColor: grayScale['1'],
      surfaceColor,
      radii: radius === 'full' ? 9999 : radii,
    }),
    [
      select,
      reportLayoutImpl,
      forgetLayout,
      disabled,
      hapticFeedback,
      variant,
      size,
      metrics,
      softColors,
      solidColors,
      grayScale,
      activeColor,
      surfaceColor,
      radius,
      radii,
    ]
  );

  const unstableContextValue = useMemo<FloatingTabBarUnstableContext>(
    () => ({ activeValue, hoverValue }),
    [activeValue, hoverValue]
  );

  const glassColor = isDark ? 'rgba(32,32,35,0.82)' : 'rgba(255,255,255,0.82)';
  const glassEdge = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.85)';

  const surfaceStyle: ViewStyle = {
    backgroundColor: glassColor,
    borderRadius: radius === 'full' ? 9999 : radii,
    marginHorizontal: inset,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: glassEdge,
    ...ELEVATION_SHADOWS[elevation],
  };

  const pillStaticStyle: ViewStyle = {
    position: 'absolute',
    left: 0,
    top: 0,
    backgroundColor:
      variant === 'dock' ? (isDark ? grayScale['3'] : grayScale['1']) : softColors.backgroundColor,
    borderWidth: variant === 'dock' ? 1 : 0,
    borderColor: glassEdge,
    width: effectivePillWidth,
    height: variant === 'pill' ? metrics.pillSize + 12 : metrics.pillSize,
    borderRadius: variant === 'pill' ? Math.min(18, radii) : metrics.pillSize / 2,
    ...(variant === 'dock'
      ? {
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.3 : 0.14,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
        }
      : {}),
  };

  return (
    <FloatingTabBarStableContext.Provider value={stableContextValue}>
      <FloatingTabBarUnstableContext.Provider value={unstableContextValue}>
        <GestureDetector gesture={panGesture}>
          <View style={[surfaceStyle, style]}>
            <Animated.View pointerEvents="none" style={[pillStaticStyle, pillAnimatedStyle]} />
            {children}
          </View>
        </GestureDetector>
      </FloatingTabBarUnstableContext.Provider>
    </FloatingTabBarStableContext.Provider>
  );
};

FloatingTabBarRoot.displayName = 'FloatingTabBarRoot';

const FloatingTabBarItem = ({
  value,
  label,
  icon,
  badge,
  disabled,
  style,
}: FloatingTabBarItemProps) => {
  const stable = useFloatingTabBarStableContext('Item');
  const { activeValue, hoverValue } = useFloatingTabBarUnstableContext('Item');
  const reducedMotion = useReducedMotion();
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
    badgeBackgroundColor,
    badgeTextColor,
    surfaceColor,
  } = stable;

  const isDisabled = rootDisabled || !!disabled;
  const isActive = activeValue === value;
  const isHot = isActive || hoverValue === value;

  const progress = useSharedValue(isActive ? 1 : 0);

  useEffect(() => {
    const target = isHot ? 1 : 0;
    progress.value = reducedMotion ? target : withTiming(target, { duration: 160 });
  }, [isHot, reducedMotion, progress]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + progress.value * 0.08 }],
  }));

  useEffect(() => () => forgetLayout(value), [value, forgetLayout]);

  const tintColor = isDisabled ? disabledTintColor : isHot ? activeTintColor : inactiveTintColor;
  const iconOwnProps = (icon.props ?? {}) as { size?: number; color?: string };
  const iconElement = React.isValidElement(icon)
    ? React.cloneElement(icon as React.ReactElement<any>, {
        size: iconOwnProps.size ?? metrics.iconSize,
        color: iconOwnProps.color ?? tintColor,
      })
    : icon;

  const badgeNode =
    badge === undefined || badge === null ? null : typeof badge === 'number' ? (
      <View
        style={[
          styles.badge,
          { backgroundColor: badgeBackgroundColor, borderColor: surfaceColor },
        ]}
      >
        <Text style={[styles.badgeText, { color: badgeTextColor }]}>
          {badge > 99 ? '99+' : badge}
        </Text>
      </View>
    ) : (
      <View style={styles.badgeAnchor}>{badge}</View>
    );

  return (
    <AnimatedPressable
      style={[styles.item, style]}
      onPress={() => select(value)}
      disabled={isDisabled}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive, disabled: isDisabled }}
      accessibilityLabel={typeof label === 'string' ? label : value}
      pressedScale={0.95}
      animationDuration={100}
      hapticFeedback={false}
      onLayout={(e) =>
        reportLayout(value, { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width })
      }
    >
      <View style={[styles.itemInner, { paddingVertical: metrics.paddingVertical }]}>
        <View
          style={[styles.iconWrap, { width: metrics.pillSize, height: metrics.pillSize }]}
          onLayout={(e) => reportLayout(value, { iconY: e.nativeEvent.layout.y })}
        >
          <Animated.View style={iconAnimatedStyle}>{iconElement}</Animated.View>
          {badgeNode ? (
            <View style={styles.badgeWrap} pointerEvents="none">
              {badgeNode}
            </View>
          ) : null}
        </View>
        {variant !== 'icons' && (
          <Text
            size={1}
            numberOfLines={1}
            style={{
              color: tintColor,
              fontSize: metrics.fontSize,
              marginTop: 4,
              fontWeight: isActive ? '600' : '400',
              opacity: isDisabled ? 0.5 : variant === 'dock' ? (isHot ? 1 : 0) : 1,
            }}
          >
            {label}
          </Text>
        )}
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
  item: {
    flex: 1,
  },
  itemInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeWrap: {
    position: 'absolute',
    top: -3,
    right: -3,
  },
  badge: {
    minWidth: 17,
    height: 17,
    borderRadius: 9999,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 12,
  },
  badgeAnchor: {},
});
