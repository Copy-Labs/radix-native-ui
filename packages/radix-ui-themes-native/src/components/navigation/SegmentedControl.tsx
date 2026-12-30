import React, {
  type ReactNode,
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
  isValidElement,
  type ReactElement,
} from 'react';
import {
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type LayoutChangeEvent,
  Animated,
} from 'react-native';
import { View } from '../primitives';
import { Text } from '../typography';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { getGrayAlpha, getVariantColors } from '../../theme/color-helpers';
import type { BaseColorScale, Color, RadiusSize } from '../../theme';
import type { SizeInput } from '../../utils/size';
import AnimatedPressable from '../primitives/AnimatedPressable';
import { triggerHaptic } from '../../utils';

// ============================================================================
// Context
// ============================================================================

interface SegmentedControlContextValue {
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  size: 1 | 2 | 3 | 4;
  color?: Color;
  radius?: RadiusSize;
  highContrast?: boolean;
  isDark: boolean;
  grayScale: BaseColorScale;
  grayAlpha: BaseColorScale;
  activeColor: Color;
  radii: number;
  selectedRadius: RadiusSize;
  solidVariantColors: { backgroundColor: string; textColor: string };
  softVariantColors: { backgroundColor: string; textColor: string };
  sizeValues: {
    height: number;
    fontSize: number;
    paddingHorizontal: number;
    inset: number;
  };
  onItemLayout: (value: string, event: LayoutChangeEvent) => void;
  theme: ReturnType<typeof useTheme>;
  pillBackgroundColor: string;
  hapticFeedback: boolean;
  globalHaptics: boolean;
  itemOrder: string[];
  // For Value / Icon components
  itemValue: string | null;
  isItemSelected: boolean;
  itemDisabled: boolean;
}

const SegmentedControlContext = createContext<SegmentedControlContextValue | null>(null);

function useSegmentedControlContext() {
  const context = useContext(SegmentedControlContext);
  if (!context) {
    throw new Error('SegmentedControl.Item must be used within SegmentedControl.Root');
  }
  return context;
}

// ============================================================================
// Value Component
// ============================================================================

interface SegmentedControlValueProps {
  children: ReactNode;
}

const SegmentedControlValue = ({ children }: SegmentedControlValueProps) => {
  const {
    color,
    grayScale,
    solidVariantColors,
    softVariantColors,
    sizeValues,
    isItemSelected,
    itemDisabled,
  } = useSegmentedControlContext();

  const textColor = itemDisabled
    ? grayScale[9]
    : color
      ? isItemSelected
        ? solidVariantColors.textColor
        : softVariantColors.textColor
      : isItemSelected
        ? grayScale[12]
        : grayScale[10];

  return (
    <Text
      numberOfLines={1}
      weight={isItemSelected ? 'semibold' : 'medium'}
      style={{ color: textColor, fontSize: sizeValues.fontSize }}
    >
      {children}
    </Text>
  );
};

SegmentedControlValue.displayName = 'SegmentedControlValue';

// ============================================================================
// Icon Component
// ============================================================================

interface SegmentedControlIconProps {
  children: ReactElement;
}

const SegmentedControlIcon = ({ children }: SegmentedControlIconProps) => {
  const {
    color,
    grayScale,
    solidVariantColors,
    softVariantColors,
    sizeValues,
    isItemSelected,
    itemDisabled,
  } = useSegmentedControlContext();

  const iconColor = itemDisabled
    ? grayScale[9]
    : color
      ? isItemSelected
        ? solidVariantColors.textColor
        : softVariantColors.textColor
      : isItemSelected
        ? grayScale[12]
        : grayScale[10];

  const iconSize = sizeValues.fontSize + 1;
  const childProps = (children.props ?? {}) as { size?: number; color?: string; [key: string]: unknown };

  return React.cloneElement(children as React.ReactElement<any>, {
    ...childProps,
    color: childProps.color ?? iconColor,
    size: childProps.size ?? iconSize,
  });
};

SegmentedControlIcon.displayName = 'SegmentedControlIcon';

// ============================================================================
// Item Component
// ============================================================================

interface SegmentedControlItemProps {
  value: string;
  disabled?: boolean;
  children: ReactNode;
}

const SegmentedControlItem = ({
  value,
  disabled: itemDisabled,
  children,
}: SegmentedControlItemProps) => {
  const parentContext = useSegmentedControlContext();
  const {
    value: selectedValue,
    onValueChange,
    disabled,
    sizeValues,
    grayScale,
    softVariantColors,
    solidVariantColors,
    color,
    onItemLayout,
    hapticFeedback,
    globalHaptics,
    itemOrder,
    isDark,
    grayAlpha,
  } = parentContext;

  const isSelected = value === selectedValue;
  const isDisabled = Boolean(disabled || itemDisabled);

  // Subtle iOS vertical hairline separator between adjacent inactive segments
  const itemIndex = itemOrder.indexOf(value);
  const nextValue = itemIndex >= 0 && itemIndex < itemOrder.length - 1 ? itemOrder[itemIndex + 1] : null;
  const showRightDivider =
    Boolean(nextValue) && !isSelected && nextValue !== selectedValue;
  const dividerColor = color
    ? isDark
      ? 'rgba(255,255,255,0.12)'
      : 'rgba(0,0,0,0.08)'
    : isDark
      ? grayAlpha[5]
      : grayAlpha[4];

  const hasStructuredChild =
    isValidElement(children) &&
    ((children.type as any)?.displayName === 'SegmentedControlValue' ||
      (children.type as any)?.displayName === 'SegmentedControlIcon');

  const mergedContext = useMemo<SegmentedControlContextValue>(
    () => ({
      ...parentContext,
      itemValue: value,
      isItemSelected: isSelected,
      itemDisabled: isDisabled,
    }),
    [parentContext, value, isSelected, isDisabled]
  );

  const handlePress = useCallback(() => {
    if (!isDisabled) {
      onValueChange(value);
      if (globalHaptics && hapticFeedback) {
        triggerHaptic('selection');
      }
    }
  }, [isDisabled, onValueChange, value, globalHaptics, hapticFeedback]);

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      onItemLayout(value, event);
    },
    [onItemLayout, value]
  );

  const optionStyle: ViewStyle = {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: '100%',
    paddingHorizontal: sizeValues.paddingHorizontal,
    opacity: isDisabled ? 0.45 : 1,
  };

  const textColor = isDisabled
    ? grayScale[9]
    : color
      ? isSelected
        ? solidVariantColors.textColor
        : softVariantColors.textColor
      : isSelected
        ? grayScale[12]
        : grayScale[10];

  const isPrimitiveChild = typeof children === 'string' || typeof children === 'number';

  return (
    <SegmentedControlContext.Provider value={mergedContext}>
      <AnimatedPressable
        style={optionStyle}
        onPress={handlePress}
        onLayout={handleLayout}
        disabled={isDisabled}
        accessibilityRole="radio"
        accessibilityState={{ checked: isSelected, disabled: isDisabled }}
        pressedScale={0.97}
        pressedOpacity={0.85}
        animationDuration={90}
        hapticFeedback={false}
      >
        {hasStructuredChild || !isPrimitiveChild ? (
          children
        ) : (
          <Text
            numberOfLines={1}
            weight={isSelected ? 'semibold' : 'medium'}
            style={{ color: textColor, fontSize: sizeValues.fontSize }}
          >
            {children}
          </Text>
        )}
        {showRightDivider ? (
          <View
            pointerEvents="none"
            style={[
              styles.divider,
              {
                height: Math.round(sizeValues.height * 0.38),
                backgroundColor: dividerColor,
              },
            ]}
          />
        ) : null}
      </AnimatedPressable>
    </SegmentedControlContext.Provider>
  );
};

SegmentedControlItem.displayName = 'SegmentedControlItem';

// ============================================================================
// Root Component
// ============================================================================

interface SegmentedControlRootProps {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  color?: Color;
  radius?: RadiusSize;
  size?: SizeInput<1 | 2 | 3 | 4>;
  style?: StyleProp<ViewStyle>;
  highContrast?: boolean;
  children: ReactNode;
  hapticFeedback?: boolean;
}

const SegmentedControlRoot = ({
  defaultValue,
  value: controlledValue,
  onValueChange,
  disabled = false,
  color,
  radius,
  size = 3,
  style,
  highContrast,
  children,
  hapticFeedback = true,
}: SegmentedControlRootProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const reducedMotion = useReducedMotion();
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);
  const activeColor = color || theme.accentColor;
  const effectiveHighContrast = highContrast ?? Boolean(theme.highContrast);
  const selectedRadius = radius || theme.radius;
  const radii = theme.radii[selectedRadius] ?? theme.radii.medium;
  const numericSize = (Number(size) as 1 | 2 | 3 | 4) || 3;

  const solidVariantColors = useMemo(
    () => getVariantColors(theme, activeColor, mode, 'solid', effectiveHighContrast),
    [theme, activeColor, mode, effectiveHighContrast]
  );
  const softVariantColors = useMemo(
    () => getVariantColors(theme, activeColor, mode, 'soft', effectiveHighContrast),
    [theme, activeColor, mode, effectiveHighContrast]
  );

  const sizeValues = useMemo(() => {
    switch (numericSize) {
      case 1:
        return {
          height: 32,
          fontSize: theme.typography.fontSizes[1].fontSize,
          paddingHorizontal: theme.space[2],
          inset: 2,
        };
      case 2:
        return {
          height: 36,
          fontSize: theme.typography.fontSizes[2].fontSize,
          paddingHorizontal: theme.space[3],
          inset: 3,
        };
      case 4:
        return {
          height: 52,
          fontSize: theme.typography.fontSizes[4].fontSize,
          paddingHorizontal: theme.space[5],
          inset: 3,
        };
      case 3:
      default:
        return {
          height: 42,
          fontSize: theme.typography.fontSizes[3].fontSize,
          paddingHorizontal: theme.space[4],
          inset: 3,
        };
    }
  }, [numericSize, theme.typography.fontSizes, theme.space]);

  const [internalValue, setInternalValue] = useState(defaultValue || '');
  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? controlledValue! : internalValue;

  const handleValueChange = useCallback(
    (newValue: string) => {
      if (!isControlled) {
        setInternalValue(newValue);
      }
      onValueChange?.(newValue);
    },
    [isControlled, onValueChange]
  );

  const [itemLayouts, setItemLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const pillPosition = useRef(new Animated.Value(0)).current;
  const hasSnappedInitial = useRef(false);
  const springRef = useRef<Animated.CompositeAnimation | null>(null);

  const handleItemLayout = useCallback((itemKey: string, event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setItemLayouts((prev) => {
      const existing = prev[itemKey];
      if (existing && existing.x === x && existing.width === width) {
        return prev;
      }
      return { ...prev, [itemKey]: { x, width } };
    });
  }, []);

  useEffect(() => {
    const selectedLayout = itemLayouts[currentValue];
    if (!selectedLayout) return;

    springRef.current?.stop();

    if (!hasSnappedInitial.current || reducedMotion) {
      hasSnappedInitial.current = true;
      pillPosition.setValue(selectedLayout.x);
      return;
    }

    const anim = Animated.spring(pillPosition, {
      toValue: selectedLayout.x,
      tension: theme.motion.springs.snappy.tension,
      friction: theme.motion.springs.snappy.friction,
      useNativeDriver: true,
    });
    springRef.current = anim;
    anim.start();
    return () => {
      anim.stop();
    };
  }, [
    currentValue,
    itemLayouts,
    pillPosition,
    reducedMotion,
    theme.motion.springs.snappy.tension,
    theme.motion.springs.snappy.friction,
  ]);

  const pillBackgroundColor = color
    ? solidVariantColors.backgroundColor
    : isDark
      ? theme.colors.gray.dark[5]
      : '#ffffff';

  const itemOrder = useMemo(() => {
    const values: string[] = [];
    React.Children.forEach(children, (child) => {
      if (isValidElement<{ value?: string }>(child) && typeof child.props?.value === 'string') {
        values.push(child.props.value);
      }
    });
    return values;
  }, [children]);

  const contextValue = useMemo<SegmentedControlContextValue>(
    () => ({
      value: currentValue,
      onValueChange: handleValueChange,
      disabled,
      size: numericSize,
      color,
      radius,
      highContrast: effectiveHighContrast,
      isDark,
      grayScale,
      grayAlpha,
      activeColor,
      radii,
      selectedRadius,
      solidVariantColors,
      softVariantColors,
      sizeValues,
      onItemLayout: handleItemLayout,
      theme,
      pillBackgroundColor,
      hapticFeedback,
      globalHaptics,
      itemOrder,
      itemValue: null,
      isItemSelected: false,
      itemDisabled: false,
    }),
    [
      currentValue,
      handleValueChange,
      disabled,
      numericSize,
      color,
      radius,
      effectiveHighContrast,
      isDark,
      grayScale,
      grayAlpha,
      activeColor,
      radii,
      selectedRadius,
      solidVariantColors,
      softVariantColors,
      sizeValues,
      handleItemLayout,
      theme,
      pillBackgroundColor,
      hapticFeedback,
      globalHaptics,
      itemOrder,
    ]
  );

  const selectedLayout = itemLayouts[currentValue];
  const pillWidth = selectedLayout?.width || 0;
  const isFullRadius = selectedRadius === 'full';
  const outerRadius = isFullRadius ? 9999 : Math.max(8, radii);
  const pillInnerRadius = isFullRadius ? 9999 : Math.max(5, outerRadius - sizeValues.inset);
  const continuousCurve = !isFullRadius ? { borderCurve: 'continuous' as const } : null;

  const trackBg = color
    ? softVariantColors.backgroundColor
    : isDark
      ? grayScale[3]
      : grayAlpha[3];

  const pillBorderColor = color
    ? 'transparent'
    : isDark
      ? grayAlpha[5]
      : grayAlpha[3];

  return (
    <SegmentedControlContext.Provider value={contextValue}>
      <View
        style={[
          styles.container,
          {
            backgroundColor: trackBg,
            borderRadius: outerRadius,
            ...continuousCurve,
            borderWidth: color ? 0 : StyleSheet.hairlineWidth,
            borderColor: color ? 'transparent' : isDark ? grayScale[5] : grayAlpha[4],
            height: sizeValues.height,
            padding: sizeValues.inset,
          },
          style,
        ]}
        accessibilityRole="radiogroup"
      >
        {pillWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pill,
              {
                top: sizeValues.inset,
                bottom: sizeValues.inset,
                left: 0,
                width: pillWidth,
                backgroundColor: pillBackgroundColor,
                borderRadius: pillInnerRadius,
                ...continuousCurve,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: pillBorderColor,
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: isDark ? 0.28 : 0.1,
                shadowRadius: 3,
                elevation: isDark ? 0 : 1,
                transform: [{ translateX: pillPosition }],
              },
            ]}
          />
        ) : null}
        {children}
      </View>
    </SegmentedControlContext.Provider>
  );
};

SegmentedControlRoot.displayName = 'SegmentedControlRoot';

// ============================================================================
// Compound Component
// ============================================================================

const SegmentedControl = {
  Item: SegmentedControlItem,
  Root: SegmentedControlRoot,
  Value: SegmentedControlValue,
  Icon: SegmentedControlIcon,
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    width: '100%',
    position: 'relative',
  },
  pill: {
    position: 'absolute',
  },
  divider: {
    position: 'absolute',
    right: 0,
    width: StyleSheet.hairlineWidth,
  },
});

export { SegmentedControl };
export type {
  SegmentedControlRootProps,
  SegmentedControlItemProps,
  SegmentedControlValueProps,
  SegmentedControlIconProps,
};
