import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
  type ComponentRef,
} from 'react';
import { StyleSheet, type ViewStyle, type StyleProp } from 'react-native';
import type { SizeInput } from '../../utils/size';
import { View } from '../primitives';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { getGrayAlpha, getVariantColors } from '../../theme/color-helpers';
import { getShadow } from '../../theme/shadows';
import type { Color, RadiusSize } from '../../theme';
import { Radio } from './Radio';
import AnimatedPressable from '../../components/primitives/AnimatedPressable';
import { triggerHaptic } from '../../utils';

// Context for RadioCards
interface RadioCardsContextValue {
  value: string;
  onValueChange: (value: string) => void;
  variant: 'solid' | 'soft' | 'surface' | 'outline';
  size: SizeInput<1 | 2 | 3>;
  color?: Color;
  highContrast?: boolean;
  radius?: RadiusSize;
  direction: 'row' | 'column';
  side: 'left' | 'right';
  disabled: boolean;
}

const RadioCardsContext = createContext<RadioCardsContextValue | null>(null);

const useRadioCardsContext = () => {
  const context = useContext(RadioCardsContext);
  if (!context) {
    throw new Error('RadioCards.Item must be used within a RadioCards.Root');
  }
  return context;
};

// Root Props
interface RadioCardsRootProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  variant?: 'solid' | 'soft' | 'surface' | 'outline';
  size?: SizeInput<1 | 2 | 3>;
  color?: Color;
  highContrast?: boolean;
  radius?: RadiusSize;
  direction?: 'row' | 'column';
  gap?: number;
  side?: 'left' | 'right';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

// Item Props
interface RadioCardsItemProps {
  value: string;
  side?: 'left' | 'right';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

// Root Component
const RadioCardsRoot = React.forwardRef<ComponentRef<typeof View>, RadioCardsRootProps>(
  (
    {
      value: controlledValue,
      defaultValue,
      onValueChange,
      variant = 'surface',
      size = '2',
      color,
      highContrast,
      radius,
      direction = 'column',
      gap = 10,
      side = 'right',
      disabled = false,
      style,
      children,
    },
    ref
  ) => {
    const isControlled = controlledValue !== undefined;
    const [internalValue, setInternalValue] = useState<string | undefined>(defaultValue);
    const currentValue = isControlled ? controlledValue : internalValue;

    const handleValueChange = useCallback(
      (newValue: string) => {
        if (!isControlled) {
          setInternalValue(newValue);
        }
        onValueChange?.(newValue);
      },
      [isControlled, onValueChange]
    );

    const contextValue = useMemo<RadioCardsContextValue>(
      () => ({
        value: currentValue || '',
        onValueChange: handleValueChange,
        variant,
        size,
        color,
        highContrast,
        radius,
        direction,
        side,
        disabled,
      }),
      [
        currentValue,
        handleValueChange,
        variant,
        size,
        color,
        highContrast,
        radius,
        direction,
        side,
        disabled,
      ]
    );

    const containerStyle: ViewStyle = {
      flexDirection: direction,
      gap,
    };

    return (
      <RadioCardsContext.Provider value={contextValue}>
        <View
          ref={ref}
          style={[styles.rootContainer, containerStyle, style]}
          accessibilityRole="radiogroup"
        >
          {children}
        </View>
      </RadioCardsContext.Provider>
    );
  }
);

RadioCardsRoot.displayName = 'RadioCards.Root';

// Item Component
const RadioCardsItem = React.forwardRef<ComponentRef<typeof AnimatedPressable>, RadioCardsItemProps>(
  (
    {
      value,
      side: itemSide,
      disabled: itemDisabled,
      style,
      children,
      accessibilityLabel,
      accessibilityHint,
    },
    ref
  ) => {
    const context = useRadioCardsContext();
    const theme = useTheme();
    const mode = useThemeMode();
    const globalHaptics = useHaptics();
    const isDark = mode === 'dark';

    const {
      value: selectedValue,
      onValueChange,
      variant,
      size,
      color,
      highContrast,
      radius,
      direction,
      side: rootSide,
      disabled: rootDisabled,
    } = context;

    const isSelected = selectedValue === value;
    const isDisabled = Boolean(rootDisabled || itemDisabled);
    const indicatorSide = itemSide || rootSide;

    const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
    const grayAlpha = getGrayAlpha(theme, mode);
    const activeColor = color || theme.accentColor;
    const effectiveHighContrast = highContrast ?? Boolean(theme.highContrast);
    const variantColors = getVariantColors(theme, activeColor, mode, variant, effectiveHighContrast);
    const subtleShadow = variant === 'surface' && !isDark ? getShadow(1, false) : null;

    const padding = useMemo(() => {
      switch (Number(size)) {
        case 1:
          return theme.space[3];
        case 3:
          return theme.space[5];
        case 2:
        default:
          return theme.space[4];
      }
    }, [size, theme.space]);

    const resolvedRadiusKey = radius ?? theme.radius;
    const radii = theme.radii[resolvedRadiusKey] ?? theme.radii.medium;
    const isFullRadius = resolvedRadiusKey === 'full';
    const isNoneRadius = resolvedRadiusKey === 'none';
    const resolvedRadius = isFullRadius
      ? 9999
      : isNoneRadius
        ? 0
        : resolvedRadiusKey === 'small'
          ? Math.max(8, radii)
          : Math.max(14, radii);

    const handlePress = () => {
      if (!isDisabled) {
        onValueChange(value);
        if (globalHaptics) {
          triggerHaptic('toggleOn');
        }
      }
    };

    const cardStyle: ViewStyle = {
      position: 'relative',
      padding,
      borderRadius: resolvedRadius,
      ...(!isFullRadius && resolvedRadius > 0 ? { borderCurve: 'continuous' as const } : null),
      borderWidth: 1,
      borderColor: isSelected
        ? variantColors.borderColor
        : ['outline', 'surface'].includes(variant)
          ? isDark
            ? grayScale[5]
            : grayAlpha[5]
          : 'transparent',
      backgroundColor: isSelected
        ? variantColors.backgroundColor
        : isDark
          ? grayScale[2]
          : '#ffffff',
      opacity: isDisabled ? 0.45 : 1,
      flexDirection: indicatorSide === 'left' ? 'row' : 'row-reverse',
      alignItems: 'center',
      gap: theme.space[3],
      ...(direction === 'row' ? { flex: 1 } : { width: '100%' }),
      ...(subtleShadow ?? {}),
    };

    return (
      <AnimatedPressable
        ref={ref}
        style={[cardStyle, style]}
        onPress={handlePress}
        disabled={isDisabled}
        accessibilityRole="radio"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint || 'Select option'}
        accessibilityState={{ checked: isSelected, disabled: isDisabled }}
        accessibilityActions={[{ name: 'activate', label: 'Select' }]}
        pressedScale={0.985}
        pressedOpacity={0.92}
        animationDuration={90}
        hapticFeedback={false}
      >
        <View pointerEvents="none">
          <Radio
            value={value}
            selected={isSelected}
            size={size}
            color={color}
            variant={variant === 'surface' ? 'solid' : variant}
            highContrast={effectiveHighContrast}
            disabled={isDisabled}
            hapticFeedback={false}
          />
        </View>
        <View style={styles.content}>{children}</View>
      </AnimatedPressable>
    );
  }
);

RadioCardsItem.displayName = 'RadioCards.Item';

const styles = StyleSheet.create({
  rootContainer: {
    width: '100%',
  },
  itemContainer: {},
  content: {
    flex: 1,
  },
});

interface RadioCardsCompoundComponent {
  Root: typeof RadioCardsRoot;
  Item: typeof RadioCardsItem;
}

const RadioCards = {
  Root: RadioCardsRoot,
  Item: RadioCardsItem,
} as RadioCardsCompoundComponent;

export { RadioCards, RadioCardsRoot, RadioCardsItem };
export type { RadioCardsRootProps, RadioCardsItemProps, RadioCardsContextValue };
