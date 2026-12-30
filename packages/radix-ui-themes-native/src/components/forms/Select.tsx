import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import {
  Animated,
  View,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  TouchableWithoutFeedback,
  type TextStyle,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { AnimatedPressable } from '../primitives/AnimatedPressable';
import { PrimitiveText } from '../primitives';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../primitives/SurfaceBackdrop';
import type { SurfaceMaterial } from '../../theme/surfaces';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useWebOverlayKeybindings } from '../../hooks/useWebOverlayKeybindings';
import { useOverlayPopInAnimation, useOverlayPresence } from '../../hooks/useOverlayPopInAnimation';
import { OverlayPortal } from '../overlays/ModalOverlayHost';
import { Text } from '../typography';
import {
  type BaseColorScale,
  type Color,
  type ColorScale,
  getColorAlpha,
  getColorScale,
  getGrayAlpha,
  getVariantColors,
  type RadiusScale,
} from '../../theme';
import { getShadow } from '../../theme/shadows';
import { resolveFontForWeight } from '../../theme/typography';
import { getMotionDuration } from '../../theme/motion';
import {
  useAnchorPosition,
  calculatePopoverPosition,
  type AnchorPosition,
  type PopoverSide,
  type PopoverAlign,
} from '../../hooks/useAnchorPosition';
import { ChevronDownIcon } from '../../components/utilities/icons';
import { triggerHaptic } from '../../utils';

// ============================================================================
// Select Context
// ============================================================================

/**
 * Size variant for Select trigger and menu content.
 * - 1: Small - compact padding, smaller fonts
 * - 2: Medium - default field height (44px) and menu spacing
 * - 3: Large - generous padding and larger fonts
 * - 4: Extra large - spacious field and menu rows
 */
export type SelectSize = 1 | 2 | 3 | 4;

export type SelectVariant = 'solid' | 'soft' | 'outline' | 'surface' | 'ghost';

export type SelectItemVariant = 'soft' | 'solid';

interface SelectContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  onValueChange: (value: string) => void;
  disabled: boolean;
  colors: ColorScale | BaseColorScale;
  radii: RadiusScale;
  anchorRef: React.RefObject<View | null>;
  anchorPosition: AnchorPosition;
  measureAnchor: () => void;
  size: SelectSize;
  selectedItemText: string;
  setSelectedItemText: (text: string) => void;
  itemTexts: Map<string, string>;
  registerItem: (value: string, text: string) => void;
  unregisterItem: (value: string) => void;
  color: Color;
  hasExplicitColor: boolean;
  variant: SelectVariant;
  hasExplicitVariant: boolean;
  itemVariant: SelectItemVariant;
}

const SelectContext = createContext<SelectContextValue | null>(null);

const useSelect = () => {
  const context = useContext(SelectContext);
  if (!context) {
    throw new Error('Select components must be used within a Select.Root');
  }
  return context;
};

// ============================================================================
// Helpers
// ============================================================================

function extractNodeText(node: ReactNode): string {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (!node) return '';
  if (Array.isArray(node)) return node.map(extractNodeText).join('');
  if (React.isValidElement<{ children?: ReactNode }>(node)) {
    if (node.type === React.Fragment) {
      const childNodes = Array.isArray(node.props.children)
        ? node.props.children
        : [node.props.children];
      return childNodes.map(extractNodeText).join('');
    }
    if (node.props.children) {
      return extractNodeText(node.props.children);
    }
  }
  return '';
}

/**
 * Crisp zero-dependency geometric checkmark using a single rotated L-border.
 */
const CrispCheckmark = ({ color, size = 14 }: { color: string; size?: number }) => {
  const stroke = Math.max(1.75, Math.round(size * 0.14 * 2) / 2);
  const w = Math.round(size * 0.42);
  const h = Math.round(size * 0.72);

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: w,
          height: h,
          borderRightWidth: stroke,
          borderBottomWidth: stroke,
          borderColor: color,
          borderRadius: 1,
          transform: [{ translateY: -1.5 }, { rotate: '45deg' }],
        }}
      />
    </View>
  );
};

// ============================================================================
// Select.Root - Main component
// ============================================================================

interface SelectRootProps {
  /**
   * Default value (uncontrolled mode)
   */
  defaultValue?: string;
  /**
   * Current value (controlled mode)
   */
  value?: string;
  /**
   * Callback when value changes
   */
  onValueChange?: (value: string) => void;
  /**
   * Whether the select is open (controlled mode)
   */
  open?: boolean;
  /**
   * Callback when open state changes
   */
  onOpenChange?: (open: boolean) => void;
  /**
   * Whether the select is open by default (uncontrolled mode)
   * @default false
   */
  defaultOpen?: boolean;
  /**
   * Whether the select is disabled
   * @default false
   */
  disabled?: boolean;
  /**
   * Size scale shared by Select.Trigger, Select.Value, and Select.Content.
   * @default 2
   */
  size?: SelectSize;
  /**
   * Accent color for focus ring and selected items.
   * @default theme.accentColor
   */
  color?: Color;
  /**
   * Surface variant of the trigger. Defaults to `'surface'` for standalone
   * `Select.Trigger` field chrome; keep in sync when wrapping a custom
   * `<Button variant="...">` via `Select.Trigger asChild`.
   */
  variant?: SelectVariant;
  /**
   * Visual style of the selected row inside `Select.Content`.
   * - `'soft'` (default): refined accent-tinted pill + accent label & check
   * - `'solid'`: filled accent chip with high-contrast label & check
   * @default 'soft'
   */
  itemVariant?: SelectItemVariant;
  /**
   * Child components
   */
  children: ReactNode;
}

export const SelectRoot = ({
  defaultValue,
  value: controlledValue,
  onValueChange,
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
  disabled = false,
  size = 2,
  color,
  variant,
  itemVariant = 'soft',
  children,
}: SelectRootProps) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlledOpen = controlledOpen !== undefined;
  const open = isControlledOpen ? controlledOpen : internalOpen;

  const [internalValue, setInternalValue] = useState(defaultValue || '');
  const isControlledValue = controlledValue !== undefined;
  const value = isControlledValue ? controlledValue! : internalValue;

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      if (!isControlledOpen) {
        setInternalOpen(newOpen);
      }
      onOpenChange?.(newOpen);
    },
    [isControlledOpen, onOpenChange]
  );

  const handleValueChange = useCallback(
    (newValue: string) => {
      if (!isControlledValue) {
        setInternalValue(newValue);
      }
      onValueChange?.(newValue);
      handleOpenChange(false);
    },
    [isControlledValue, onValueChange, handleOpenChange]
  );

  const theme = useTheme();
  const colors = useThemeMode() === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const radii = theme.radii;
  const { anchorRef, anchorPosition, measureAnchor } = useAnchorPosition();

  const [selectedItemText, setSelectedItemText] = useState<string>('');
  const [itemTexts, setItemTexts] = useState<Map<string, string>>(new Map());

  const registerItem = useCallback((itemValue: string, text: string) => {
    setItemTexts((prev) => {
      if (prev.get(itemValue) === text) return prev;
      const newMap = new Map(prev);
      newMap.set(itemValue, text);
      return newMap;
    });
  }, []);

  const unregisterItem = useCallback((itemValue: string) => {
    setItemTexts((prev) => {
      if (!prev.has(itemValue)) return prev;
      const newMap = new Map(prev);
      newMap.delete(itemValue);
      return newMap;
    });
  }, []);

  // Pre-register items from children so Select.Value resolves initial/controlled labels immediately
  useEffect(() => {
    const walkChildren = (node: ReactNode) => {
      if (!node) return;
      if (Array.isArray(node)) {
        node.forEach(walkChildren);
        return;
      }
      if (React.isValidElement<{ children?: ReactNode; value?: unknown }>(node)) {
        if (node.type === React.Fragment && node.props.children) {
          walkChildren(node.props.children);
          return;
        }
        if (node.props && 'value' in node.props && node.props.children) {
          const itemValue = node.props.value;
          const itemText = extractNodeText(node.props.children);
          if (itemValue && itemText) {
            registerItem(String(itemValue), itemText);
          }
        }
        if (node.props.children) {
          walkChildren(node.props.children);
        }
      }
    };

    walkChildren(children);
  }, [children, registerItem]);

  useEffect(() => {
    if (!value) {
      setSelectedItemText('');
      return;
    }
    const text = itemTexts.get(value);
    if (text) {
      setSelectedItemText(text);
    }
  }, [value, itemTexts]);

  const accentColor = color ?? theme.accentColor;
  const resolvedVariant: SelectVariant = variant ?? 'surface';

  useWebOverlayKeybindings(open, () => handleOpenChange(false));

  const contextValue = useMemo<SelectContextValue>(
    () => ({
      open,
      onOpenChange: handleOpenChange,
      value,
      onValueChange: handleValueChange,
      disabled,
      colors,
      radii,
      anchorRef,
      anchorPosition,
      measureAnchor,
      size,
      selectedItemText,
      setSelectedItemText,
      itemTexts,
      registerItem,
      unregisterItem,
      color: accentColor,
      hasExplicitColor: color !== undefined,
      variant: resolvedVariant,
      hasExplicitVariant: variant !== undefined,
      itemVariant,
    }),
    [
      open,
      handleOpenChange,
      value,
      handleValueChange,
      disabled,
      colors,
      radii,
      anchorRef,
      anchorPosition,
      measureAnchor,
      size,
      selectedItemText,
      itemTexts,
      registerItem,
      unregisterItem,
      accentColor,
      color,
      resolvedVariant,
      variant,
      itemVariant,
    ]
  );

  return <SelectContext.Provider value={contextValue}>{children}</SelectContext.Provider>;
};

// ============================================================================
// Select.Trigger - The field/button that opens the select
// ============================================================================

interface SelectTriggerProps {
  children?: ReactNode;
  asChild?: boolean;
  /** Surface variant for the default (non-asChild) field trigger. */
  variant?: SelectVariant;
  /** Corner radius override (defaults to modern field radius). */
  radius?: 'none' | 'small' | 'medium' | 'large' | 'full';
  /** Optional field label displayed above the trigger (matches TextField). */
  label?: string;
  /** Optional placeholder shown when `children` is omitted. */
  placeholder?: string;
  /** Error state or message (tints border + focus ring ruby). */
  error?: string | boolean;
  style?: StyleProp<ViewStyle>;
}

export const SelectTrigger = ({
  children,
  asChild = false,
  variant: variantProp,
  radius,
  label,
  placeholder,
  error,
  style,
}: SelectTriggerProps) => {
  const {
    onOpenChange,
    open,
    anchorRef,
    measureAnchor,
    disabled,
    size,
    color,
    hasExplicitColor,
    variant: rootVariant,
  } = useSelect();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const globalHaptics = useHaptics();

  const handlePress = () => {
    measureAnchor();
    onOpenChange(!open);
    if (globalHaptics) {
      triggerHaptic('press');
    }
  };

  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<any>;
    return React.cloneElement(child, {
      ref: anchorRef,
      onPress: (e: any) => {
        child.props?.onPress?.(e);
        if (!disabled) {
          handlePress();
        }
      },
    });
  }

  const effectiveVariant = variantProp ?? rootVariant;
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);
  const accentScale = getColorScale(theme, color, mode);
  const accentAlpha = getColorAlpha(theme, color, mode);
  const solidColors = getVariantColors(theme, color, mode, 'solid', Boolean(theme.highContrast));
  const softColors = getVariantColors(theme, color, mode, 'soft', false);

  const hasError = Boolean(error);
  const accentLine = hasError ? theme.colors.ruby[9] : accentScale[9];
  const ringColor = hasError
    ? getColorAlpha(theme, 'ruby', mode)[4]
    : accentAlpha[isDark ? 5 : 4];

  const triggerMetrics =
    size === 1
      ? { minHeight: 36, paddingHorizontal: 12, radius: 10 }
      : size === 3
        ? { minHeight: 50, paddingHorizontal: 16, radius: 14 }
        : size === 4
          ? { minHeight: 54, paddingHorizontal: 16, radius: 14 }
          : { minHeight: 44, paddingHorizontal: 14, radius: 12 };

  const resolvedRadius =
    radius !== undefined ? theme.radii[radius] : triggerMetrics.radius;
  const useContinuousCurve = radius !== 'full' && radius !== 'none' && resolvedRadius > 0;

  const surfaceFill = isDark ? grayScale[1] : '#ffffff';
  const backgroundColor =
    effectiveVariant === 'solid'
      ? solidColors.backgroundColor
      : effectiveVariant === 'soft'
        ? hasExplicitColor
          ? softColors.backgroundColor
          : grayAlpha[3]
        : effectiveVariant === 'ghost'
          ? 'transparent'
          : surfaceFill;

  const showBorder = effectiveVariant !== 'ghost' && effectiveVariant !== 'solid';
  const borderColor = open || hasError ? accentLine : grayAlpha[6];

  const resolvedLabelFont = resolveFontForWeight(
    theme.typography.fonts.body,
    'semibold',
    theme.typography.fontWeights
  );
  const resolvedErrorFont = resolveFontForWeight(
    theme.typography.fonts.body,
    'regular',
    theme.typography.fontWeights
  );

  return (
    <View style={styles.triggerFieldContainer}>
      {label ? (
        <PrimitiveText
          style={{
            color: grayScale[11],
            fontSize: 13,
            marginBottom: theme.space[2],
            ...resolvedLabelFont,
          }}
        >
          {label}
        </PrimitiveText>
      ) : null}

      <View style={styles.triggerWrap}>
        {effectiveVariant !== 'ghost' && (
          <View
            pointerEvents="none"
            style={[
              styles.triggerRing,
              {
                borderColor: ringColor,
                borderRadius: resolvedRadius + 3,
                ...(useContinuousCurve ? { borderCurve: 'continuous' as const } : null),
                opacity: open || hasError ? 1 : 0,
              },
            ]}
          />
        )}
        <AnimatedPressable
          ref={anchorRef}
          onPress={handlePress}
          disabled={disabled}
          pressedScale={0.99}
          pressedOpacity={0.92}
          animationDuration={100}
          hapticFeedback={false}
          accessibilityRole="combobox"
          accessibilityState={{ expanded: open, disabled }}
          style={[
            styles.triggerBox,
            {
              minHeight: triggerMetrics.minHeight,
              paddingHorizontal: triggerMetrics.paddingHorizontal,
              backgroundColor,
              borderWidth: showBorder ? 1 : 0,
              borderColor: showBorder ? borderColor : 'transparent',
              borderRadius: resolvedRadius,
              ...(useContinuousCurve ? { borderCurve: 'continuous' as const } : null),
              opacity: disabled ? 0.55 : 1,
            },
            style,
          ]}
        >
          {children ?? <SelectValue placeholder={placeholder} />}
        </AnimatedPressable>
      </View>

      {typeof error === 'string' && error.length > 0 ? (
        <PrimitiveText
          accessibilityRole="alert"
          style={{
            color: theme.colors.ruby[9],
            fontSize: 12,
            marginTop: theme.space[1],
            ...resolvedErrorFont,
          }}
        >
          {error}
        </PrimitiveText>
      ) : null}
    </View>
  );
};

// ============================================================================
// Select.Value - Displays the selected value & animated chevron
// ============================================================================

interface SelectValueProps {
  placeholder?: string;
  style?: TextStyle;
  /**
   * Color name used for the value text. Defaults to `Select.Root`'s `color`.
   */
  color?: Color;
  /**
   * Variant of the surface this value is rendered on. Defaults to `Select.Root`'s
   * `variant`. Set it when wrapping a custom `Button` via `asChild`, so the
   * text stays legible on the surface it sits on.
   */
  variant?: SelectVariant;
}

export const SelectValue = ({
  placeholder = 'Select an option',
  style,
  color: colorProp,
  variant: variantProp,
}: SelectValueProps) => {
  const {
    open,
    value,
    itemTexts,
    selectedItemText,
    size,
    color,
    hasExplicitColor,
    variant,
  } = useSelect();
  const theme = useTheme();
  const mode = useThemeMode();
  const reducedMotion = useReducedMotion();
  const isDark = mode === 'dark';

  const selectedColor = colorProp ?? color;
  const effectiveVariant = variantProp ?? variant;
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;

  const variantColors = useMemo(
    () =>
      getVariantColors(
        theme,
        selectedColor ?? theme.accentColor,
        mode,
        effectiveVariant,
        Boolean(theme.highContrast && effectiveVariant === 'solid')
      ),
    [theme, selectedColor, mode, effectiveVariant]
  );

  // Rotate chevron smoothly when open
  const chevronAnim = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => {
    const duration = getMotionDuration(theme.motion.timings.field.duration, reducedMotion);
    const target = open ? 1 : 0;
    if (duration === 0) {
      chevronAnim.setValue(target);
      return;
    }
    const anim = Animated.timing(chevronAnim, {
      toValue: target,
      duration,
      easing: theme.motion.timings.field.easing,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [open, reducedMotion, chevronAnim, theme.motion.timings.field.duration, theme.motion.timings.field.easing]);

  const chevronRotate = chevronAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  // Always prefer live map lookup for the current controlled/uncontrolled value,
  // falling back to cached selectedItemText when items are unmounted (portal closed).
  const selectedText = value ? itemTexts.get(value) || selectedItemText || undefined : undefined;

  const fontSize =
    size === 1
      ? theme.typography.fontSizes[2].fontSize
      : size === 3
        ? theme.typography.fontSizes[4].fontSize
        : size === 4
          ? theme.typography.fontSizes[5].fontSize
          : theme.typography.fontSizes[3].fontSize;

  const chevronSize = size === 1 ? 12 : size === 3 ? 16 : size === 4 ? 18 : 14;

  // On solid or explicitly colored soft triggers, contrast against the colored surface;
  // on neutral field chrome (surface/outline/ghost/default soft), use crisp gray[12] text.
  const useSurfaceAccentText =
    effectiveVariant === 'solid' ||
    (effectiveVariant === 'soft' && (hasExplicitColor || colorProp !== undefined));

  const valueColor = selectedText
    ? useSurfaceAccentText
      ? variantColors.textColor
      : grayScale[12]
    : effectiveVariant === 'solid'
      ? variantColors.textColor
      : grayScale[9];

  const chevronColor = useSurfaceAccentText ? variantColors.textColor : grayScale[10];

  return (
    <View style={styles.valueRow}>
      <Text
        numberOfLines={1}
        style={[
          {
            color: valueColor,
            fontSize,
            flex: 1,
            flexShrink: 1,
          },
          style,
        ]}
      >
        {selectedText || placeholder}
      </Text>
      <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
        <ChevronDownIcon color={chevronColor} width={chevronSize} height={chevronSize} />
      </Animated.View>
    </View>
  );
};

// ============================================================================
// Select.Portal - Renders content in OverlayPortal (Modal or ModalOverlayHost)
// ============================================================================

interface SelectPortalProps {
  children: ReactNode;
}

export const SelectPortal = ({ children }: SelectPortalProps) => {
  const selectContext = useSelect();
  const present = useOverlayPresence(selectContext.open);

  return (
    <OverlayPortal
      open={present}
      animationType="none"
      onRequestClose={() => selectContext.onOpenChange(false)}
      hardwareAccelerated={false}
    >
      <SelectContext.Provider value={selectContext}>{children}</SelectContext.Provider>
    </OverlayPortal>
  );
};

// ============================================================================
// Select.Overlay - Tap-outside backdrop (transparent by default)
// ============================================================================

interface SelectOverlayProps {
  style?: StyleProp<ViewStyle>;
  /**
   * Adds a subtle backdrop scrim behind the dropdown menu.
   * Defaults to `false` (matching iOS UIMenu and Radix Web, and avoiding
   * double-dimming when opened inside a BottomSheet or Dialog).
   * @default false
   */
  dimmed?: boolean;
}

export const SelectOverlay = ({ style, dimmed = false }: SelectOverlayProps) => {
  const { onOpenChange } = useSelect();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const backgroundColor = dimmed
    ? isDark
      ? 'rgba(0, 0, 0, 0.5)'
      : 'rgba(0, 0, 0, 0.22)'
    : 'transparent';

  return (
    <TouchableWithoutFeedback onPress={() => onOpenChange(false)}>
      <View style={[styles.overlay, { backgroundColor }, style]} />
    </TouchableWithoutFeedback>
  );
};

// ============================================================================
// Select.Content - Anchored floating menu with iOS spring pop-in
// ============================================================================

export type { PopoverSide as SelectSide, PopoverAlign as SelectAlign };

interface SelectContentProps {
  children: ReactNode;
  side?: PopoverSide;
  sideOffset?: number;
  align?: PopoverAlign;
  alignOffset?: number;
  avoidCollisions?: boolean;
  size?: SelectSize;
  /**
   * Match the menu's minimum width to the trigger's measured width
   * (clamped to screen margins), matching Radix Web & iOS menus.
   * @default true
   */
  matchTriggerWidth?: boolean;
  /**
   * Maximum height of the scrollable menu before scrolling activates.
   * @default 320
   */
  maxHeight?: number;
  /**
   * Override selected item style (`'soft'` or `'solid'`).
   */
  itemVariant?: SelectItemVariant;
  /** Optional surface material override (`'solid' | 'blur' | 'glass'`). Inherits from `ThemeProvider`. */
  material?: SurfaceMaterial;
  style?: StyleProp<ViewStyle>;
}

export const SelectContent = ({
  children,
  side = 'bottom',
  sideOffset = 6,
  align = 'start',
  alignOffset = 0,
  avoidCollisions = true,
  size: sizeProp,
  matchTriggerWidth = true,
  maxHeight = 320,
  itemVariant: itemVariantProp,
  material,
  style,
}: SelectContentProps) => {
  const contextValue = useSelect();
  const { open, radii, anchorPosition, size: rootSize, itemVariant: rootItemVariant } = contextValue;
  const effectiveSize = sizeProp ?? rootSize;
  const effectiveItemVariant = itemVariantProp ?? rootItemVariant;

  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;

  const contentRef = useRef<View>(null);
  const [contentSize, setContentSize] = useState({ width: 0, height: 0 });
  const [position, setPosition] = useState<{ top?: number; left?: number; actualSide?: PopoverSide }>({});
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const sizeStyles = useMemo(() => {
    switch (effectiveSize) {
      case 1:
        return {
          paddingVertical: 4,
          paddingHorizontal: 4,
          minWidth: 160,
          maxWidth: Math.min(280, screenWidth - 24),
        };
      case 3:
      case 4:
        return {
          paddingVertical: 6,
          paddingHorizontal: 6,
          minWidth: 220,
          maxWidth: Math.min(380, screenWidth - 24),
        };
      case 2:
      default:
        return {
          paddingVertical: 6,
          paddingHorizontal: 6,
          minWidth: 200,
          maxWidth: Math.min(360, screenWidth - 24),
        };
    }
  }, [effectiveSize, screenWidth]);

  const maxAllowedWidth = Math.max(160, screenWidth - 24);
  const computedMinWidth =
    matchTriggerWidth && anchorPosition.width > 0
      ? Math.min(maxAllowedWidth, Math.max(sizeStyles.minWidth, anchorPosition.width))
      : sizeStyles.minWidth;
  const computedMaxWidth = Math.max(computedMinWidth, Math.min(maxAllowedWidth, sizeStyles.maxWidth));

  const updatePosition = useCallback(() => {
    if (contentSize.width === 0 || contentSize.height === 0) {
      return;
    }

    const calculatedPosition = calculatePopoverPosition(
      anchorPosition,
      contentSize,
      { width: screenWidth, height: screenHeight },
      side,
      align,
      sideOffset,
      alignOffset,
      avoidCollisions
    );

    setPosition({
      top: calculatedPosition.top,
      left: calculatedPosition.left,
      actualSide: calculatedPosition.actualSide,
    });
  }, [
    anchorPosition,
    contentSize,
    screenWidth,
    screenHeight,
    side,
    align,
    sideOffset,
    alignOffset,
    avoidCollisions,
  ]);

  useEffect(() => {
    updatePosition();
  }, [updatePosition]);

  const handleLayout = useCallback(
    (event: { nativeEvent: { layout: { width: number; height: number } } }) => {
      const { width, height } = event.nativeEvent.layout;
      setContentSize((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height }
      );
    },
    []
  );

  const hasValidPosition = anchorPosition.x !== 0 || anchorPosition.y !== 0;
  const hasContentSize = contentSize.width > 0 && contentSize.height > 0;
  const isPositioned = hasValidPosition && hasContentSize;

  const popInStyle = useOverlayPopInAnimation(open && isPositioned, {
    side: position.actualSide ?? side,
    align,
  });

  const shadow = getShadow(5, isDark);
  const menuRadius = Math.max(20, radii.large);
  const resolvedMaterial = useResolvedSurfaceMaterial(material);
  const isTranslucent = resolvedMaterial !== 'solid';
  const surfaceBg = isTranslucent ? 'transparent' : isDark ? grayScale[2] : '#ffffff';
  const borderColor = isTranslucent
    ? isDark
      ? 'rgba(255, 255, 255, 0.16)'
      : 'rgba(255, 255, 255, 0.55)'
    : isDark
      ? grayScale[5]
      : grayScale[4];

  const contextWithOverrides = useMemo(
    () => ({
      ...contextValue,
      size: effectiveSize,
      itemVariant: effectiveItemVariant,
    }),
    [contextValue, effectiveSize, effectiveItemVariant]
  );

  return (
    <TouchableWithoutFeedback>
      <SelectContext.Provider value={contextWithOverrides}>
        <Animated.View
          ref={contentRef}
          pointerEvents={open ? 'auto' : 'none'}
          onLayout={handleLayout}
          style={[
            styles.content,
            {
              backgroundColor: surfaceBg,
              borderRadius: menuRadius,
              borderCurve: 'continuous',
              borderWidth: 1,
              borderColor,
              minWidth: computedMinWidth,
              maxWidth: computedMaxWidth,
              maxHeight,
              ...(shadow || {}),
              ...(isPositioned
                ? {
                    position: 'absolute',
                    top: position.top ?? 0,
                    left: position.left ?? 0,
                  }
                : {
                    position: 'absolute',
                    left: -9999,
                    opacity: 0,
                  }),
            },
            isPositioned ? popInStyle : null,
            style,
          ]}
        >
          <SurfaceBackdrop material={material} borderRadius={menuRadius} />
          <View
            style={[
              styles.contentClip,
              {
                borderRadius: Math.max(0, menuRadius - 1),
                borderCurve: 'continuous',
                maxHeight: maxHeight - 2,
              },
            ]}
          >
            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                paddingVertical: sizeStyles.paddingVertical,
                paddingHorizontal: sizeStyles.paddingHorizontal,
                gap: 2,
              }}
            >
              {children}
            </ScrollView>
          </View>
        </Animated.View>
      </SelectContext.Provider>
    </TouchableWithoutFeedback>
  );
};

// ============================================================================
// Select.Group - Groups select items
// ============================================================================

interface SelectGroupProps {
  children: ReactNode;
}

export const SelectGroup = ({ children }: SelectGroupProps) => {
  return <View style={styles.group}>{children}</View>;
};

// ============================================================================
// Select.Item - Individual select item (soft inset pill by default)
// ============================================================================

interface SelectItemProps {
  children: ReactNode;
  value: string;
  disabled?: boolean;
  /** Optional leading icon element (auto-tinted to match selected/inactive state). */
  icon?: ReactNode;
  /** Optional secondary subtitle rendered below the item label. */
  description?: string;
  style?: StyleProp<ViewStyle>;
}

export const SelectItem = ({
  children,
  value: itemValue,
  disabled = false,
  icon,
  description,
  style,
}: SelectItemProps) => {
  const {
    value,
    onValueChange,
    size,
    radii,
    registerItem,
    unregisterItem,
    setSelectedItemText,
    color,
    itemVariant,
  } = useSelect();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const globalHaptics = useHaptics();
  const isSelected = value === itemValue;

  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const accentScale = getColorScale(theme, color, mode);
  const accentAlpha = getColorAlpha(theme, color, mode);

  useEffect(() => {
    const text = extractNodeText(children);
    registerItem(itemValue, text);
    return () => unregisterItem(itemValue);
  }, [children, itemValue, registerItem, unregisterItem]);

  const itemMetrics = useMemo(() => {
    switch (size) {
      case 1:
        return {
          fontSize: theme.typography.fontSizes[2].fontSize,
          minHeight: 36,
          paddingHorizontal: 10,
          paddingVertical: 7,
          checkSize: 13,
        };
      case 3:
        return {
          fontSize: theme.typography.fontSizes[4].fontSize,
          minHeight: 46,
          paddingHorizontal: 14,
          paddingVertical: 11,
          checkSize: 16,
        };
      case 4:
        return {
          fontSize: theme.typography.fontSizes[5].fontSize,
          minHeight: 50,
          paddingHorizontal: 16,
          paddingVertical: 12,
          checkSize: 17,
        };
      case 2:
      default:
        return {
          fontSize: theme.typography.fontSizes[3].fontSize,
          minHeight: 42,
          paddingHorizontal: 12,
          paddingVertical: 9,
          checkSize: 15,
        };
    }
  }, [size, theme.typography.fontSizes]);

  const solidColors = useMemo(
    () => getVariantColors(theme, color, mode, 'solid', Boolean(theme.highContrast)),
    [theme, color, mode]
  );

  const selectedBg =
    itemVariant === 'solid' ? solidColors.backgroundColor : accentAlpha[3];
  const selectedFg =
    itemVariant === 'solid' ? solidColors.textColor : accentScale[11];
  const textColor = disabled ? grayScale[8] : isSelected ? selectedFg : grayScale[12];
  const descriptionColor = disabled
    ? grayScale[8]
    : isSelected && itemVariant === 'solid'
      ? solidColors.textColor
      : grayScale[10];
  const iconTint = disabled ? grayScale[8] : isSelected ? selectedFg : grayScale[10];

  const renderedIcon =
    icon && React.isValidElement(icon)
      ? React.cloneElement(icon as React.ReactElement<any>, {
          color: (icon as React.ReactElement<any>).props?.color ?? iconTint,
          size: (icon as React.ReactElement<any>).props?.size ?? 18,
        })
      : icon;

  const handlePress = () => {
    if (!disabled) {
      const text = extractNodeText(children);
      setSelectedItemText(text);
      onValueChange(itemValue);
      if (globalHaptics) {
        triggerHaptic('selection');
      }
    }
  };

  const itemRadius = Math.max(14, radii.medium);

  return (
    <AnimatedPressable
      onPress={handlePress}
      disabled={disabled}
      pressedScale={0.985}
      pressedOpacity={0.85}
      animationDuration={90}
      hapticFeedback={false}
      style={[
        styles.item,
        disabled && styles.itemDisabled,
        {
          minHeight: itemMetrics.minHeight,
          paddingHorizontal: itemMetrics.paddingHorizontal,
          paddingVertical: itemMetrics.paddingVertical,
          borderRadius: itemRadius,
          borderCurve: 'continuous',
          backgroundColor: isSelected ? selectedBg : 'transparent',
        },
        style,
      ]}
      accessibilityRole="menuitem"
      accessibilityState={{ selected: isSelected, disabled }}
    >
      {renderedIcon ? <View style={styles.itemIcon}>{renderedIcon}</View> : null}
      <View style={styles.itemTextColumn}>
        <Text
          weight={isSelected ? 'semibold' : 'regular'}
          style={{
            color: textColor,
            fontSize: itemMetrics.fontSize,
          }}
        >
          {children}
        </Text>
        {description ? (
          <Text
            size={1}
            style={{
              color: descriptionColor,
              opacity: isSelected && itemVariant === 'solid' ? 0.85 : 1,
              marginTop: 1,
            }}
          >
            {description}
          </Text>
        ) : null}
      </View>
      {isSelected ? (
        <View style={styles.itemCheck}>
          <CrispCheckmark color={selectedFg} size={itemMetrics.checkSize} />
        </View>
      ) : null}
    </AnimatedPressable>
  );
};

// ============================================================================
// Select.Separator - Hairline visual divider
// ============================================================================

interface SelectSeparatorProps {
  style?: StyleProp<ViewStyle>;
}

export const SelectSeparator = ({ style }: SelectSeparatorProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const borderColor = isDark ? theme.colors.gray.dark[5] : theme.colors.gray[4];

  return <View style={[styles.separator, { backgroundColor: borderColor }, style]} />;
};

// ============================================================================
// Select.Label - Section label
// ============================================================================

interface SelectLabelProps {
  children: ReactNode;
  style?: TextStyle;
}

export const SelectLabel = ({ children, style }: SelectLabelProps) => {
  const { size } = useSelect();
  const theme = useTheme();
  const mode = useThemeMode();
  const grayScale = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;

  const paddingHorizontal = size === 1 ? 10 : size === 3 || size === 4 ? 14 : 12;

  return (
    <Text
      weight="semibold"
      style={[
        {
          color: grayScale[10],
          fontSize: 11,
          paddingHorizontal,
          paddingTop: 6,
          paddingBottom: 4,
          textTransform: 'uppercase',
          letterSpacing: 0.6,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  triggerFieldContainer: {
    width: '100%',
  },
  triggerWrap: {
    position: 'relative',
    width: '100%',
  },
  triggerRing: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderWidth: 3,
  },
  triggerBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  valueRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  overlay: {
    flex: 1,
  },
  content: {
    // Keep overflow visible on the outer card so iOS drop shadows are never clipped;
    // inner contentClip clips scrolled rows to the squircle corner radius.
  },
  contentClip: {
    overflow: 'hidden',
  },
  group: {
    gap: 2,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemIcon: {
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTextColumn: {
    flex: 1,
    minWidth: 0,
  },
  itemCheck: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  itemDisabled: {
    opacity: 0.45,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 4,
    marginHorizontal: 8,
  },
});

// ============================================================================
// Export all Select components
// ============================================================================

export const Select = {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Portal: SelectPortal,
  Overlay: SelectOverlay,
  Content: SelectContent,
  Item: SelectItem,
  Group: SelectGroup,
  Label: SelectLabel,
  Separator: SelectSeparator,
  Value: SelectValue,
};

export type {
  SelectRootProps,
  SelectTriggerProps,
  SelectPortalProps,
  SelectOverlayProps,
  SelectContentProps,
  SelectItemProps,
  SelectGroupProps,
  SelectLabelProps,
  SelectSeparatorProps,
  SelectValueProps,
};
