import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  type ReactNode,
  type ComponentRef,
} from 'react';
import {
  StyleSheet,
  type ViewStyle,
  type StyleProp,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { View } from '../components/primitives';
import AnimatedPressable from '../components/primitives/AnimatedPressable';
import { Text } from '../components/typography/Text';
import { useTheme, useThemeMode, useHaptics } from '../hooks/useTheme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { getGrayAlpha } from '../theme/color-helpers';
import { getMotionDuration } from '../theme/motion';
import { ChevronDownIcon } from '../components/utilities/icons';
import { triggerHaptic } from '../utils/haptics';
import type {
  AccordionRootProps,
  AccordionItemProps,
  AccordionHeaderProps,
  AccordionTriggerProps,
  AccordionContentProps,
  AccordionType,
  AccordionSize,
} from '../components/disclosure/Accordion';

type Direction = 'ltr' | 'rtl';

interface AccordionContextValue {
  type: AccordionType;
  value: string | string[];
  onValueChange: (value: string | string[]) => void;
  collapsible: boolean;
  disabled: boolean;
  dir: Direction;
  size: AccordionSize;
}

const AccordionContext = createContext<AccordionContextValue | null>(null);

const useAccordionContext = () => {
  const context = useContext(AccordionContext);
  if (!context) {
    throw new Error('Accordion components must be used within an Accordion.Root');
  }
  return context;
};

interface AccordionItemContextValue {
  value: string;
  open: boolean;
  disabled: boolean;
}

const AccordionItemContext = createContext<AccordionItemContextValue | null>(null);

const useAccordionItemContext = () => {
  const context = useContext(AccordionItemContext);
  if (!context) {
    throw new Error('Accordion.Item components must be used within an Accordion.Item');
  }
  return context;
};

const AccordionRoot = React.forwardRef<ComponentRef<typeof View>, AccordionRootProps>(
  (
    {
      type,
      children,
      value: controlledValue,
      defaultValue,
      onValueChange,
      collapsible = false,
      disabled = false,
      dir = 'ltr',
      size = '2',
      style,
    },
    ref
  ) => {
    const isControlled = controlledValue !== undefined;
    const [internalValue, setInternalValue] = useState<string | string[]>(
      defaultValue || (type === 'multiple' ? [] : '')
    );

    const currentValue = isControlled ? controlledValue : internalValue;

    const handleValueChange = useCallback(
      (newValue: string | string[]) => {
        if (!isControlled) {
          setInternalValue(newValue);
        }
        onValueChange?.(newValue);
      },
      [isControlled, onValueChange]
    );

    const contextValue = useMemo<AccordionContextValue>(
      () => ({
        type,
        value: currentValue,
        onValueChange: handleValueChange,
        collapsible,
        disabled,
        dir,
        size,
      }),
      [type, currentValue, handleValueChange, collapsible, disabled, dir, size]
    );

    return (
      <AccordionContext.Provider value={contextValue}>
        <View ref={ref} style={[styles.root, style]} accessibilityRole="list">
          {children}
        </View>
      </AccordionContext.Provider>
    );
  }
);

AccordionRoot.displayName = 'Accordion.Root';

const AccordionItem = React.forwardRef<ComponentRef<typeof View>, AccordionItemProps>(
  ({ value, children, disabled = false, style }, ref) => {
    const context = useAccordionContext();
    const theme = useTheme();
    const mode = useThemeMode();
    const isDark = mode === 'dark';
    const grayAlpha = getGrayAlpha(theme, mode);

    const isOpen =
      context.type === 'single'
        ? context.value === value
        : Array.isArray(context.value) && context.value.includes(value);

    const isDisabled = context.disabled || disabled;

    const itemContextValue = useMemo<AccordionItemContextValue>(
      () => ({ value, open: isOpen, disabled: isDisabled }),
      [value, isOpen, isDisabled]
    );

    const itemStyle: ViewStyle = {
      borderBottomWidth: 1,
      borderBottomColor: isDark ? grayAlpha['6'] : grayAlpha['7'],
      opacity: isDisabled ? 0.5 : 1,
    };

    return (
      <AccordionItemContext.Provider value={itemContextValue}>
        <View ref={ref} style={[styles.item, itemStyle, style]}>
          {children}
        </View>
      </AccordionItemContext.Provider>
    );
  }
);

AccordionItem.displayName = 'Accordion.Item';

const AccordionHeader = React.forwardRef<ComponentRef<typeof View>, AccordionHeaderProps>(
  ({ children, style }, ref) => (
    <View ref={ref} style={[styles.header, style]}>
      {children}
    </View>
  )
);

AccordionHeader.displayName = 'Accordion.Header';

const AccordionTrigger = React.forwardRef<
  ComponentRef<typeof AnimatedPressable>,
  AccordionTriggerProps
>(({ children, style, icon, hapticFeedback = true }, ref) => {
  const accordionContext = useAccordionContext();
  const itemContext = useAccordionItemContext();
  const theme = useTheme();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const reducedMotion = useReducedMotion();

  const { value, open, disabled } = itemContext;
  const { size, dir, collapsible, type, onValueChange } = accordionContext;
  const grayAlpha = getGrayAlpha(theme, mode);

  const rotation = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    const duration = getMotionDuration(theme.motion.timings.accordion.duration, reducedMotion);
    const target = open ? 1 : 0;
    if (duration === 0) {
      rotation.value = target;
    } else {
      rotation.value = withTiming(target, {
        duration,
        easing: Easing.bezier(0.23, 1, 0.32, 1),
      });
    }
  }, [open, reducedMotion, rotation, theme.motion.timings.accordion.duration]);

  const isRtl = dir === 'rtl';
  const chevronAnimatedStyle = useAnimatedStyle(() => {
    const deg = rotation.value * (isRtl ? -180 : 180);
    return {
      transform: [{ rotate: `${deg}deg` }],
    };
  }, [isRtl]);

  const sizeStyles = useMemo(() => {
    switch (Number(size)) {
      case 1:
        return {
          paddingVertical: theme.space[2],
          paddingHorizontal: theme.space[3],
          fontSize: theme.typography.fontSizes[1].fontSize,
          lineHeight: theme.typography.fontSizes[1].lineHeight,
          iconSize: 14,
        };
      case 3:
        return {
          paddingVertical: theme.space[4],
          paddingHorizontal: theme.space[5],
          fontSize: theme.typography.fontSizes[4].fontSize,
          lineHeight: theme.typography.fontSizes[4].lineHeight,
          iconSize: 20,
        };
      case 2:
      default:
        return {
          paddingVertical: theme.space[3],
          paddingHorizontal: theme.space[4],
          fontSize: theme.typography.fontSizes[2].fontSize,
          lineHeight: theme.typography.fontSizes[2].lineHeight,
          iconSize: 16,
        };
    }
  }, [size, theme.space, theme.typography.fontSizes]);

  const handlePress = useCallback(() => {
    if (disabled) return;
    if (type === 'single') {
      if (open && collapsible) {
        onValueChange('');
      } else if (!open) {
        onValueChange(value);
      }
    } else {
      const currentValue = Array.isArray(accordionContext.value) ? accordionContext.value : [];
      if (open) {
        onValueChange(currentValue.filter((v) => v !== value));
      } else {
        onValueChange([...currentValue, value]);
      }
    }
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('selection');
    }
  }, [
    disabled,
    type,
    open,
    collapsible,
    onValueChange,
    value,
    accordionContext.value,
    globalHaptics,
    hapticFeedback,
  ]);

  const triggerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: sizeStyles.paddingVertical,
    paddingHorizontal: sizeStyles.paddingHorizontal,
    width: '100%',
  };

  return (
    <AnimatedPressable
      ref={ref}
      style={[triggerStyle, style]}
      onPress={handlePress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ expanded: open, disabled }}
      accessibilityLabel={`Toggle ${typeof children === 'string' ? children : 'accordion item'}`}
      pressedScale={0.98}
      pressedOpacity={0.95}
      hapticFeedback={false}
    >
      {typeof children === 'string' ? (
        <Text
          style={{
            flex: 1,
            fontSize: sizeStyles.fontSize,
            lineHeight: sizeStyles.lineHeight,
            color: grayAlpha['12'],
            fontWeight: open ? '600' : '500',
          }}
        >
          {children}
        </Text>
      ) : (
        <View style={{ flex: 1 }}>{children}</View>
      )}
      <Animated.View style={[chevronAnimatedStyle, { marginLeft: theme.space[2] }]}>
        {icon || (
          <ChevronDownIcon
            width={sizeStyles.iconSize}
            height={sizeStyles.iconSize}
            color={grayAlpha['11']}
          />
        )}
      </Animated.View>
    </AnimatedPressable>
  );
});

AccordionTrigger.displayName = 'Accordion.Trigger';

const AccordionContent = React.forwardRef<ComponentRef<typeof View>, AccordionContentProps>(
  ({ children, style }, ref) => {
    const { open } = useAccordionItemContext();
    const { size } = useAccordionContext();
    const theme = useTheme();
    const mode = useThemeMode();
    const reducedMotion = useReducedMotion();
    const grayAlpha = getGrayAlpha(theme, mode);

    const [contentHeight, setContentHeight] = useState(0);
    const heightProgress = useSharedValue(open ? 1 : 0);
    const measuredHeight = useSharedValue(0);

    const handleLayout = useCallback(
      (event: LayoutChangeEvent) => {
        const h = event.nativeEvent.layout.height;
        if (h > 0 && h !== contentHeight) {
          setContentHeight(h);
          measuredHeight.value = h;
        }
      },
      [contentHeight, measuredHeight]
    );

    useEffect(() => {
      const duration = getMotionDuration(theme.motion.timings.accordion.duration, reducedMotion);
      const target = open ? 1 : 0;
      if (duration === 0) {
        heightProgress.value = target;
      } else {
        heightProgress.value = withTiming(target, {
          duration,
          easing: Easing.bezier(0.23, 1, 0.32, 1),
        });
      }
    }, [open, reducedMotion, heightProgress, theme.motion.timings.accordion.duration]);

    const wrapperAnimatedStyle = useAnimatedStyle(() => {
      return {
        height: measuredHeight.value > 0 ? measuredHeight.value * heightProgress.value : 0,
        opacity: heightProgress.value,
      };
    });

    const contentPadding =
      Number(size) === 1 ? theme.space[2] : Number(size) === 3 ? theme.space[5] : theme.space[4];

    return (
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        style={[styles.contentWrapper, wrapperAnimatedStyle]}
      >
        <View
          ref={ref}
          style={[
            styles.content,
            { paddingVertical: contentPadding, paddingHorizontal: contentPadding },
            style,
          ]}
          onLayout={handleLayout}
          accessibilityState={{ expanded: open }}
        >
          {typeof children === 'string' ? (
            <Text
              style={{
                color: grayAlpha['11'],
                fontSize: theme.typography.fontSizes[2].fontSize,
                lineHeight: theme.typography.fontSizes[2].lineHeight,
              }}
            >
              {children}
            </Text>
          ) : (
            children
          )}
        </View>
      </Animated.View>
    );
  }
);

AccordionContent.displayName = 'Accordion.Content';

const styles = StyleSheet.create({
  root: {
    width: '100%',
  },
  item: {
    width: '100%',
  },
  header: {
    width: '100%',
  },
  contentWrapper: {
    width: '100%',
    overflow: 'hidden',
  },
  content: {
    width: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});

interface AccordionCompoundComponent {
  Root: typeof AccordionRoot;
  Item: typeof AccordionItem;
  Header: typeof AccordionHeader;
  Trigger: typeof AccordionTrigger;
  Content: typeof AccordionContent;
}

const Accordion = {
  Root: AccordionRoot,
  Item: AccordionItem,
  Header: AccordionHeader,
  Trigger: AccordionTrigger,
  Content: AccordionContent,
} as AccordionCompoundComponent;

export {
  Accordion,
  AccordionRoot,
  AccordionItem,
  AccordionHeader,
  AccordionTrigger,
  AccordionContent,
};

export type {
  AccordionRootProps,
  AccordionItemProps,
  AccordionHeaderProps,
  AccordionTriggerProps,
  AccordionContentProps,
  AccordionType,
  AccordionSize,
};
