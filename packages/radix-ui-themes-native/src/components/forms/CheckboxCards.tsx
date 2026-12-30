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
import { Checkbox } from './Checkbox';
import AnimatedPressable from '../../components/primitives/AnimatedPressable';
import { triggerHaptic } from '../../utils';

// Context for CheckboxCards
interface CheckboxCardsContextValue {
  value: string[];
  onValueChange: (value: string[]) => void;
  variant: 'solid' | 'soft' | 'surface' | 'outline';
  size: SizeInput<1 | 2 | 3>;
  color?: Color;
  highContrast?: boolean;
  radius?: RadiusSize;
  direction: 'row' | 'column';
  side: 'left' | 'right';
  disabled: boolean;
}

const CheckboxCardsContext = createContext<CheckboxCardsContextValue | null>(null);

const useCheckboxCardsContext = () => {
  const context = useContext(CheckboxCardsContext);
  if (!context) {
    throw new Error('CheckboxCards.Item must be used within a CheckboxCards.Root');
  }
  return context;
};

// Root Props
interface CheckboxCardsRootProps {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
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
interface CheckboxCardsItemProps {
  value: string;
  side?: 'left' | 'right';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

// Root Component
const CheckboxCardsRoot = React.forwardRef<ComponentRef<typeof View>, CheckboxCardsRootProps>(
  (
    {
      value: controlledValue,
      defaultValue = [],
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
    const [internalValue, setInternalValue] = useState<string[]>(defaultValue);
    const currentValue = isControlled ? controlledValue : internalValue;

    const handleValueChange = useCallback(
      (newValue: string[]) => {
        if (!isControlled) {
          setInternalValue(newValue);
        }
        onValueChange?.(newValue);
      },
      [isControlled, onValueChange]
    );

    const contextValue = useMemo<CheckboxCardsContextValue>(
      () => ({
        value: currentValue,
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
      <CheckboxCardsContext.Provider value={contextValue}>
        <View
          ref={ref}
          style={[styles.rootContainer, containerStyle, style]}
          accessibilityRole="list"
        >
          {children}
        </View>
      </CheckboxCardsContext.Provider>
    );
  }
);

CheckboxCardsRoot.displayName = 'CheckboxCards.Root';

// Item Component
const CheckboxCardsItem = React.forwardRef<
  ComponentRef<typeof AnimatedPressable>,
  CheckboxCardsItemProps
>(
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
    const context = useCheckboxCardsContext();
    const theme = useTheme();
    const mode = useThemeMode();
    const globalHaptics = useHaptics();
    const isDark = mode === 'dark';

    const {
      value: selectedValues,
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

    const isChecked = selectedValues.includes(value);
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
        if (isChecked) {
          onValueChange(selectedValues.filter((v) => v !== value));
        } else {
          onValueChange([...selectedValues, value]);
        }
        if (globalHaptics) {
          triggerHaptic(isChecked ? 'toggleOff' : 'toggleOn');
        }
      }
    };

    const cardStyle: ViewStyle = {
      position: 'relative',
      padding,
      borderRadius: resolvedRadius,
      ...(!isFullRadius && resolvedRadius > 0 ? { borderCurve: 'continuous' as const } : null),
      borderWidth: 1,
      borderColor: isChecked
        ? variantColors.borderColor
        : isDark
          ? grayScale[5]
          : grayAlpha[5],
      backgroundColor: isChecked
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
        accessibilityRole="checkbox"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint || 'Toggle selection'}
        accessibilityState={{ checked: isChecked, disabled: isDisabled }}
        accessibilityActions={[{ name: 'activate', label: 'Toggle' }]}
        pressedScale={0.985}
        pressedOpacity={0.92}
        animationDuration={90}
        hapticFeedback={false}
      >
        <View pointerEvents="none">
          <Checkbox
            checked={isChecked}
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

CheckboxCardsItem.displayName = 'CheckboxCards.Item';

const styles = StyleSheet.create({
  rootContainer: {
    width: '100%',
  },
  itemContainer: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});

interface CheckboxCardsCompoundComponent {
  Root: typeof CheckboxCardsRoot;
  Item: typeof CheckboxCardsItem;
}

const CheckboxCards = {
  Root: CheckboxCardsRoot,
  Item: CheckboxCardsItem,
} as CheckboxCardsCompoundComponent;

export { CheckboxCards, CheckboxCardsRoot, CheckboxCardsItem };
export type { CheckboxCardsRootProps, CheckboxCardsItemProps, CheckboxCardsContextValue };
