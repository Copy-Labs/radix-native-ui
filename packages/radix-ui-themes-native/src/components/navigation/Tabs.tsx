import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import {
  Animated,
  StyleSheet,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { View } from '../primitives';
import AnimatedPressable from '../primitives/AnimatedPressable';
import { Text } from '../typography';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { BaseColorScale, ColorScale, RadiusScale } from '../../theme';
import { getAccentColor, getGrayAlpha } from '../../theme/color-helpers';
import { triggerHaptic } from '../../utils';

// ============================================================================
// Tabs Context
// ============================================================================

interface TabLayoutRect {
  x: number;
  width: number;
}

interface TabsContextValue {
  value: string;
  onValueChange: (value: string) => void;
  colors: ColorScale | BaseColorScale;
  grayAlpha: ReturnType<typeof getGrayAlpha>;
  accentColor: string;
  radii: RadiusScale | Record<number, number>;
  hapticFeedback: boolean;
  globalHaptics: boolean;
  tabLayouts: Record<string, TabLayoutRect>;
  registerTabLayout: (tabValue: string, rect: TabLayoutRect) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

const useTabs = () => {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tabs components must be used within a Tabs.Root');
  }
  return context;
};

// ============================================================================
// Tabs.Root - Main component that manages state
// ============================================================================

interface TabsRootProps {
  children: ReactNode;
  /** Default value of the active tab */
  defaultValue?: string;
  /** Controlled value of the active tab */
  value?: string;
  /** Callback when value changes */
  onValueChange?: (value: string) => void;
  /** Enable selection haptic feedback on tab switches (default `true`). */
  hapticFeedback?: boolean;
}

export const TabsRoot = ({
  children,
  defaultValue,
  value: controlledValue,
  onValueChange,
  hapticFeedback = true,
}: TabsRootProps) => {
  const [internalValue, setInternalValue] = useState(defaultValue || '');
  const value = controlledValue !== undefined ? controlledValue : internalValue;

  const handleValueChange = useCallback(
    (newValue: string) => {
      if (controlledValue === undefined) {
        setInternalValue(newValue);
      }
      onValueChange?.(newValue);
    },
    [controlledValue, onValueChange]
  );

  const [tabLayouts, setTabLayouts] = useState<Record<string, TabLayoutRect>>({});
  const registerTabLayout = useCallback((tabValue: string, rect: TabLayoutRect) => {
    setTabLayouts((prev) => {
      const existing = prev[tabValue];
      if (existing && existing.x === rect.x && existing.width === rect.width) {
        return prev;
      }
      return { ...prev, [tabValue]: rect };
    });
  }, []);

  const theme = useTheme();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const colors = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);
  const accentColor = getAccentColor(theme, mode)[9];
  const radii = theme.radii;

  const contextValue = useMemo<TabsContextValue>(
    () => ({
      value,
      onValueChange: handleValueChange,
      colors,
      grayAlpha,
      accentColor,
      radii,
      hapticFeedback,
      globalHaptics,
      tabLayouts,
      registerTabLayout,
    }),
    [
      value,
      handleValueChange,
      colors,
      grayAlpha,
      accentColor,
      radii,
      hapticFeedback,
      globalHaptics,
      tabLayouts,
      registerTabLayout,
    ]
  );

  return (
    <TabsContext.Provider value={contextValue}>
      <View style={styles.root}>{children}</View>
    </TabsContext.Provider>
  );
};

// ============================================================================
// Tabs.List - Container with spring-sliding active underline indicator
// ============================================================================

interface TabsListProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Show bottom track rule & spring-sliding underline indicator (default `true`). */
  showUnderline?: boolean;
}

export const TabsList = ({ children, style, showUnderline = true }: TabsListProps) => {
  const { value, colors, grayAlpha, accentColor, tabLayouts } = useTabs();
  const theme = useTheme();
  const isDark = useThemeMode() === 'dark';
  const reducedMotion = useReducedMotion();

  const indicatorX = useRef(new Animated.Value(0)).current;
  const hasSnappedInitial = useRef(false);
  const springRef = useRef<Animated.CompositeAnimation | null>(null);

  const activeRect = tabLayouts[value];

  useEffect(() => {
    if (!activeRect) return;
    springRef.current?.stop();

    if (!hasSnappedInitial.current || reducedMotion) {
      hasSnappedInitial.current = true;
      indicatorX.setValue(activeRect.x);
      return;
    }

    const anim = Animated.spring(indicatorX, {
      toValue: activeRect.x,
      tension: theme.motion.springs.snappy.tension,
      friction: theme.motion.springs.snappy.friction,
      useNativeDriver: true,
    });
    springRef.current = anim;
    anim.start();
    return () => anim.stop();
  }, [
    activeRect,
    indicatorX,
    reducedMotion,
    theme.motion.springs.snappy.tension,
    theme.motion.springs.snappy.friction,
  ]);

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.list,
        {
          borderBottomWidth: showUnderline ? StyleSheet.hairlineWidth : 0,
          borderBottomColor: isDark ? colors[5] : grayAlpha[5],
        },
        style,
      ]}
    >
      <View style={styles.listInner}>{children}</View>
      {showUnderline && activeRect && activeRect.width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicator,
            {
              width: activeRect.width,
              backgroundColor: accentColor,
              transform: [{ translateX: indicatorX }],
            },
          ]}
        />
      ) : null}
    </View>
  );
};

// ============================================================================
// Tabs.Trigger - Individual tab button
// ============================================================================

interface TabsTriggerProps {
  children: ReactNode;
  value: string;
  disabled?: boolean;
  icon?: ReactNode;
}

export const TabsTrigger = ({
  children,
  value,
  disabled = false,
  icon,
}: TabsTriggerProps) => {
  const {
    value: activeValue,
    onValueChange,
    colors,
    hapticFeedback,
    globalHaptics,
    registerTabLayout,
  } = useTabs();
  const theme = useTheme();
  const isActive = activeValue === value;

  const handlePress = () => {
    if (!disabled) {
      if (value !== activeValue && globalHaptics && hapticFeedback) {
        triggerHaptic('selection');
      }
      onValueChange(value);
    }
  };

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      registerTabLayout(value, { x, width });
    },
    [registerTabLayout, value]
  );

  const labelColor = isActive ? colors[12] : colors[10];
  const renderedIcon =
    icon && React.isValidElement(icon)
      ? React.cloneElement(icon as React.ReactElement<any>, {
          color: (icon as React.ReactElement<any>).props?.color ?? labelColor,
          size: (icon as React.ReactElement<any>).props?.size ?? 16,
        })
      : icon;

  return (
    <AnimatedPressable
      onPress={handlePress}
      onLayout={handleLayout}
      disabled={disabled}
      pressedScale={0.97}
      pressedOpacity={0.85}
      animationDuration={90}
      hapticFeedback={false}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive, disabled }}
      style={[
        styles.trigger,
        {
          paddingVertical: 10,
          paddingHorizontal: theme.space[3],
          gap: theme.space[2],
          opacity: disabled ? 0.45 : 1,
        },
      ]}
    >
      {renderedIcon ? <View style={styles.iconWrap}>{renderedIcon}</View> : null}
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text
          numberOfLines={1}
          weight={isActive ? 'semibold' : 'medium'}
          style={{
            color: labelColor,
            fontSize: theme.typography.fontSizes[2].fontSize,
          }}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </AnimatedPressable>
  );
};

// ============================================================================
// Tabs.Content - Content panel for a tab
// ============================================================================

interface TabsContentProps {
  children: ReactNode;
  value: string;
  style?: StyleProp<ViewStyle>;
}

export const TabsContent = ({ children, value, style }: TabsContentProps) => {
  const { value: activeValue } = useTabs();
  const theme = useTheme();

  if (activeValue !== value) {
    return null;
  }

  return (
    <View
      style={[
        styles.content,
        {
          padding: theme.space[4],
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

// ============================================================================
// Tabs.Icon - Icon sub-component
// ============================================================================

interface TabsIconProps {
  children: ReactNode;
}

export const TabsIcon = ({ children }: TabsIconProps) => {
  return <>{children}</>;
};

// ============================================================================
// Export
// ============================================================================

export const Tabs = {
  Root: TabsRoot,
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
  Icon: TabsIcon,
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
  },
  list: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  listInner: {
    flexDirection: 'row',
    flex: 1,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    height: 2,
    borderRadius: 1,
  },
  content: {
    width: '100%',
  },
});

export type {
  TabsRootProps,
  TabsListProps,
  TabsTriggerProps,
  TabsContentProps,
  TabsIconProps,
};
