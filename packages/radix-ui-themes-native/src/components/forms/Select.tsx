import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  type ReactNode,
  useMemo,
} from 'react';
import {
  View,
  StyleSheet,
  type StyleProp,
  ViewStyle,
  Modal,
  Dimensions,
  TouchableWithoutFeedback,
  TextStyle,
  ScrollView,
} from 'react-native';
import { AnimatedPressable } from '../primitives/AnimatedPressable';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useWebOverlayKeybindings } from '../../hooks/useWebOverlayKeybindings';
import { OverlayPortal } from '../overlays/ModalOverlayHost';
import { Text } from '../typography';
import {
  BaseColorScale,
  type Color,
  ColorScale,
  getGrayAlpha,
  getVariantColors,
  RadiusScale,
} from '../../theme';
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
 * Size variant for Select content
 * - 1: Small - compact padding, smaller fonts
 * - 2: Medium - default padding and font sizes
 * - 3: Large - generous padding, large fonts
 * - 4: Larger - generous padding, larger fonts
 */
export type SelectSize = 1 | 2 | 3 | 4;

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
  // For Select.Value to know the selected item text
  selectedItemText: string;
  setSelectedItemText: (text: string) => void;
  // Track all items for Select.Value
  itemTexts: Map<string, string>;
  registerItem: (value: string, text: string) => void;
  unregisterItem: (value: string) => void;
  // Accent color for selected items
  color: Color;
  // Variant of the trigger surface, so Select.Value can contrast its text with it
  variant: 'solid' | 'soft' | 'outline' | 'surface' | 'ghost';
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
   * Accent color for selected items
   * @default theme.accentColor
   */
  color?: Color;
  /**
   * Variant of the trigger surface. `Select.Value` paints its text (and
   * chevron) with a color that contrasts with this surface. The trigger's
   * background itself comes from the `Button` you render inside
   * `Select.Trigger` — keep this in sync with that Button's `variant` (a solid
   * Button needs `variant="solid"` here, or the value text stays too dark), or
   * set it per-value on `Select.Value`.
   * @default 'soft'
   */
  variant?: 'solid' | 'soft' | 'outline' | 'surface' | 'ghost';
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
  color,
  variant = 'soft',
  children,
}: SelectRootProps) => {
  // Uncontrolled vs controlled state for open
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlledOpen = controlledOpen !== undefined;
  const open = isControlledOpen ? controlledOpen : internalOpen;

  // Uncontrolled vs controlled state for value
  const [internalValue, setInternalValue] = useState(defaultValue || '');
  const isControlledValue = controlledValue !== undefined;
  const value = isControlledValue ? controlledValue! : internalValue;

  const handleOpenChange = useCallback((newOpen: boolean) => {
    if (!isControlledOpen) {
      setInternalOpen(newOpen);
    }
    onOpenChange?.(newOpen);
  }, [isControlledOpen, onOpenChange]);

  const handleValueChange = useCallback((newValue: string) => {
    if (!isControlledValue) {
      setInternalValue(newValue);
    }
    onValueChange?.(newValue);
    // Close the select when a value is selected
    handleOpenChange(false);
  }, [isControlledValue, onValueChange, handleOpenChange]);

  const theme = useTheme();
  const colors = useThemeMode() === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const radii = theme.radii;
  const { anchorRef, anchorPosition, measureAnchor } = useAnchorPosition();

  // Default size is 2, will be overridden by SelectContent
  const [size, setSize] = useState<SelectSize>(2);

  // Track selected item text for Select.Value
  const [selectedItemText, setSelectedItemText] = useState<string>('');

  // Track all registered items - use state so changes trigger re-renders
  const [itemTexts, setItemTexts] = useState<Map<string, string>>(new Map());

  const registerItem = useCallback((itemValue: string, text: string) => {
    setItemTexts(prev => {
      const newMap = new Map(prev);
      newMap.set(itemValue, text);
      return newMap;
    });
  }, []);

  const unregisterItem = useCallback((itemValue: string) => {
    setItemTexts(prev => {
      const newMap = new Map(prev);
      newMap.delete(itemValue);
      return newMap;
    });
  }, []);

  // Pre-register items from children on mount so Select.Value can display defaultValue text
  React.useEffect(() => {
    // Helper to extract text from children (same as in SelectItem)
    const extractText = (node: ReactNode): string => {
      if (typeof node === 'string') return node;
      if (typeof node === 'number') return String(node);
      if (!node) return '';
      if (Array.isArray(node)) return node.map(extractText).join('');
      if (React.isValidElement<{ children?: ReactNode }>(node)) {
        // Handle React.Fragment
        if (node.type === React.Fragment) {
          const childNodes = Array.isArray(node.props.children)
            ? node.props.children
            : [node.props.children];
          return childNodes.map(extractText).join('');
        }
        if (node.props.children) {
          return extractText(node.props.children);
        }
      }
      return '';
    };

    // Walk through children and register SelectItem components
    const walkChildren = (node: ReactNode) => {
      if (!node) return;
      if (Array.isArray(node)) {
        node.forEach(walkChildren);
        return;
      }
      if (React.isValidElement<{ children?: ReactNode; value?: unknown }>(node)) {
        // Handle React.Fragment — walk its children without trying to register it
        if (node.type === React.Fragment && node.props.children) {
          walkChildren(node.props.children);
          return;
        }
        // Check if this is a SelectItem (has value prop and children)
        if (node.props && 'value' in node.props && node.props.children) {
          const itemValue = node.props.value;
          const itemText = extractText(node.props.children);
          if (itemValue && itemText) {
            registerItem(String(itemValue), itemText);
          }
        }
        // Recursively walk children
        if (node.props.children) {
          walkChildren(node.props.children);
        }
      }
    };

    walkChildren(children);
  }, [children, registerItem]);

  // Initialize selectedItemText from defaultValue when items are registered
  React.useEffect(() => {
    if (defaultValue && itemTexts.size > 0 && !selectedItemText) {
      const text = itemTexts.get(defaultValue);
      if (text) {
        setSelectedItemText(text);
      }
    }
  }, [defaultValue, itemTexts, selectedItemText, setSelectedItemText]);

  // Determine the accent color used to tint the selected item. Like every other
  // component in the library, it falls back to the theme accent.
  const accentColor = color ?? theme.accentColor;

  useWebOverlayKeybindings(open, () => handleOpenChange(false));

  const contextValue = React.useMemo(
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
      variant,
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
      variant,
    ]
  );

  return (
    <SelectContext.Provider value={contextValue}>
      {children}
    </SelectContext.Provider>
  );
};

// ============================================================================
// Select.Trigger - The button that opens the select
// ============================================================================

interface SelectTriggerProps {
  children: ReactNode;
  asChild?: boolean;
}

export const SelectTrigger = ({ children, asChild = false }: SelectTriggerProps) => {
  const { onOpenChange, open, anchorRef, measureAnchor, disabled } = useSelect();
  const globalHaptics = useHaptics();

  const handlePress = () => {
    // Measure the anchor position before opening
    measureAnchor();
    onOpenChange(!open);
    // Trigger haptic feedback (check global setting)
    if (globalHaptics) {
      triggerHaptic('press')
    }
  };

  if (asChild && React.isValidElement(children)) {
    // Clone the child element and inject our ref and onPress handler
    const child = children as React.ReactElement<any>;
    return React.cloneElement(child, {
      ref: anchorRef,
      onPress: (e: any) => {
        // Call the original onPress if it exists
        child.props?.onPress?.(e);
        if (!disabled) {
          handlePress();
        }
      },
    });
  }

  return (
    <AnimatedPressable
      ref={anchorRef}
      onPress={handlePress}
      disabled={disabled}
      hapticFeedback={false}
    >
      {children}
    </AnimatedPressable>
  );
};

// ============================================================================
// Select.Value - Displays the selected value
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
   * `variant`. Set it when the trigger `Button` uses a different variant, so the
   * text stays legible on the surface it actually sits on.
   */
  variant?: 'solid' | 'soft' | 'outline' | 'surface' | 'ghost';
}

export const SelectValue = ({ placeholder = 'Select an option', style, color: colorProp, variant: variantProp }: SelectValueProps) => {
  const { value, itemTexts, selectedItemText, size, color, variant } = useSelect();
  const theme = useTheme();
  const mode = useThemeMode();
  const selectedColor = colorProp ?? color;
  const effectiveVariant = variantProp ?? variant;

  const grayAlpha = getGrayAlpha(theme, mode);
  const variantColors = useMemo(
    () => getVariantColors(theme, selectedColor ?? theme.accentColor, mode, effectiveVariant, false),
    [theme, selectedColor, mode, effectiveVariant]
  );

  // Priority: selectedItemText > itemTexts lookup > placeholder
  // selectedItemText persists even when the dropdown closes (itemTexts gets cleared)
  const selectedText = selectedItemText || (value ? itemTexts.get(value) : undefined);

  const sizeStyles = () => {
    switch (size) {
      case 1: return 14;
      case 2: return 16;
      case 3: return 20;
      case 4: return 24;
    }
  }

  // Selected text takes the surface's foreground; a placeholder stays muted.
  const valueColor = selectedText ? variantColors.textColor : grayAlpha[9];

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
      <Text style={[
        {
          color: valueColor,
          flex: 1,
          flexShrink: 1
        },
        style || {}
      ]}>
        {selectedText || placeholder}
      </Text>
      <ChevronDownIcon
        color={valueColor}
        width={sizeStyles()}
        height={sizeStyles()}
        style={{ justifyContent: 'center' }}
      />
    </View>
  );
};

// ============================================================================
// Select.Portal - Renders content in modal
// ============================================================================

interface SelectPortalProps {
  children: ReactNode;
}

export const SelectPortal = ({ children }: SelectPortalProps) => {
  const selectContext = useSelect();

  return (
    <OverlayPortal
      open={selectContext.open}
      animationType="fade"
      onRequestClose={() => selectContext.onOpenChange(false)}
      hardwareAccelerated={false}
    >
      <SelectContext.Provider value={selectContext}>{children}</SelectContext.Provider>
    </OverlayPortal>
  );
};

// ============================================================================
// Select.Overlay - Backdrop
// ============================================================================

interface SelectOverlayProps {
  style?: StyleProp<ViewStyle>;
}

export const SelectOverlay = ({ style }: SelectOverlayProps) => {
  const { onOpenChange } = useSelect();

  return (
    <TouchableWithoutFeedback onPress={() => onOpenChange(false)}>
      <View style={[styles.overlay, style]} />
    </TouchableWithoutFeedback>
  );
};

// ============================================================================
// Select.Content - The dropdown content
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
  style?: StyleProp<ViewStyle>;
}

export const SelectContent = ({
  children,
  side = 'bottom',
  sideOffset = 4,
  align = 'start',
  alignOffset = 0,
  avoidCollisions = true,
  size = 2,
  style,
}: SelectContentProps) => {
  const { colors, radii, anchorPosition } = useSelect();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const contentRef = useRef<View>(null);
  const [contentSize, setContentSize] = useState({ width: 0, height: 0 });
  const [position, setPosition] = useState<{ top?: number; left?: number }>({});
  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

  // Get size-based styles
  const getSizeStyles = useCallback(() => {
    switch (size) {
      case 1:
        return {
          paddingVertical: theme.space[1],
          paddingHorizontal: theme.space[1],
          minWidth: 140,
          maxWidth: 220,
        };
      case 3:
        return {
          paddingVertical: theme.space[3],
          paddingHorizontal: theme.space[2],
          minWidth: 240,
          maxWidth: 360,
        };
      case 4:
        return {
          paddingVertical: theme.space[3],
          paddingHorizontal: theme.space[2],
          minWidth: 240,
          maxWidth: 360,
        };
      case 2:
      default:
        return {
          paddingVertical: theme.space[2],
          paddingHorizontal: theme.space[2],
          minWidth: 180,
          maxWidth: 280,
        };
    }
  }, [size, theme.space]);

  const sizeStyles = getSizeStyles();

  // Calculate position when content size or anchor position changes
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
    });
  }, [anchorPosition, contentSize, screenWidth, screenHeight, side, align, sideOffset, alignOffset, avoidCollisions]);

  // Update position when dependencies change
  React.useEffect(() => {
    updatePosition();
  }, [updatePosition]);

  // Handle content layout to get size
  const handleLayout = useCallback((event: { nativeEvent: { layout: { width: number; height: number } } }) => {
    const { width, height } = event.nativeEvent.layout;
    setContentSize({ width, height });
  }, []);

  // Don't render until we have valid anchor position
  const hasValidPosition = anchorPosition.x !== 0 || anchorPosition.y !== 0;
  const hasContentSize = contentSize.width > 0 && contentSize.height > 0;

  // Create a new context with the size value for children
  const contextValue = useSelect();
  const contextWithSize = { ...contextValue, size };

  return (
    <TouchableWithoutFeedback>
      <SelectContext.Provider value={contextWithSize}>
          <View
            ref={contentRef}
            onLayout={handleLayout}
            style={[
              styles.content,
              {
                backgroundColor: isDark ? colors[3] : colors[1],
                borderRadius: radii.medium,
                borderWidth: 1,
                borderColor: isDark ? colors[3] : colors[6],
                // Apply size-based styles
                paddingVertical: sizeStyles.paddingVertical,
                paddingHorizontal: sizeStyles.paddingHorizontal,
                minWidth: sizeStyles.minWidth,
                maxWidth: sizeStyles.maxWidth,
                maxHeight: 400,
                // Only apply position styles when we have valid measurements
                ...(hasValidPosition && hasContentSize ? {
                  position: 'absolute',
                  top: position.top ?? 0,
                  left: position.left ?? 0,
                } : {
                  position: 'absolute',
                  left: -9999, // Off-screen until positioned
                  opacity: 0,
                }),
              },
              style,
            ]}
          >
        <ScrollView style={{ flex: 1 }}>
            {children}
        </ScrollView>
          </View>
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
  return <View>{children}</View>;
};

// ============================================================================
// Select.Item - Individual select item
// ============================================================================

interface SelectItemProps {
  children: ReactNode;
  value: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const SelectItem = ({ children, value: itemValue, disabled = false, style }: SelectItemProps) => {
  const {
    value,
    onValueChange,
    colors,
    onOpenChange,
    size,
    registerItem,
    unregisterItem,
    setSelectedItemText,
    color,
  } = useSelect();
  const theme = useTheme();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const isSelected = value === itemValue;

  // Helper to extract text from children
  const extractText = useCallback((node: ReactNode): string => {
    if (typeof node === 'string') return node;
    if (typeof node === 'number') return String(node);
    if (!node) return '';
    if (Array.isArray(node)) return node.map(extractText).join('');
    if (React.isValidElement<{ children?: ReactNode }>(node) && node.props.children) {
      return extractText(node.props.children);
    }
    return '';
  }, []);

  // Extract text from children for Select.Value
  React.useEffect(() => {
    const text = extractText(children);
    registerItem(itemValue, text);

    return () => unregisterItem(itemValue);
  }, [children, itemValue, registerItem, unregisterItem, extractText]);

  // Get font size based on size prop
  const getFontSize = useCallback(() => {
    switch (size) {
      case 1:
        return theme.typography.fontSizes[2].fontSize;
      case 3:
        return theme.typography.fontSizes[4].fontSize;
      case 4:
        return theme.typography.fontSizes[5].fontSize;
      case 2:
      default:
        return theme.typography.fontSizes[3].fontSize;
    }
  }, [size, theme.typography.fontSizes]);

  // Get padding based on size prop
  const getItemPadding = useCallback(() => {
    switch (size) {
      case 1:
        return { paddingHorizontal: theme.space[2], paddingVertical: theme.space[1] };
      case 3:
        return { paddingHorizontal: theme.space[4], paddingVertical: theme.space[3] };
      case 4:
        return { paddingHorizontal: theme.space[5], paddingVertical: theme.space[4] };
      case 2:
      default:
        return { paddingHorizontal: theme.space[3], paddingVertical: theme.space[2] };
    }
  }, [size, theme.space]);

  const sizeValues = useMemo(
    () => {
      switch (size) {
        case 1:
          return {
            boxSize: 20,
            iconSize: 11,
            fontSize: theme.typography.fontSizes[1].fontSize,
            gap: theme.space[1],
            borderWidth: 1,
            height: 2.5,
          };
        case 3:
          return {
            boxSize: 28,
            iconSize: 16,
            fontSize: theme.typography.fontSizes[3].fontSize,
            gap: theme.space[3],
            borderWidth: 1,
            height: 3,
          };
        case 2:
        default:
          return {
            boxSize: 24,
            iconSize: 12,
            fontSize: theme.typography.fontSizes[2].fontSize,
            gap: theme.space[2],
            borderWidth: 1,
            height: 2.7,
          };
      }
    },
    [size, theme.typography.fontSizes, theme.space]
  );

  const handlePress = () => {
    if (!disabled) {
      // Store the selected item text before closing the dropdown
      // This ensures Select.Value can display the text even after items unmount
      const text = extractText(children);
      setSelectedItemText(text);
      onValueChange(itemValue);
      // Trigger haptic feedback (check global setting)
      if (globalHaptics) {
        triggerHaptic('press')
      }
    }
  };

  const itemPadding = getItemPadding();
  const fontSize = getFontSize();
  // The selected item is always a solid accent chip: `getVariantColors` resolves
  // the mode-correct scale for the background and the contrasting foreground for
  // the label/check. (It used to paint `theme.colors[color]['9']` directly, which
  // is the light-mode ramp, and the memo never re-ran on mode changes.)
  const variantColors = useMemo(
    () => getVariantColors(theme, color, mode, 'solid', false),
    [theme, color, mode]
  );

  return (
    <AnimatedPressable
      onPress={handlePress}
      disabled={disabled}
      hapticFeedback={false}
      style={[
        styles.item,
        disabled && styles.itemDisabled,
        itemPadding,
        style,
        { backgroundColor: isSelected ? variantColors.backgroundColor : 'transparent', borderRadius: 8 },
      ]}
      accessibilityRole="menuitem"
      accessibilityState={{ selected: isSelected, disabled }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          flex: 1,
        }}
      >
        <Text
          style={[
            {
              color: disabled ? colors[8] : isSelected ? variantColors.textColor : colors[12],
              fontSize,
              flex: 1,
            },
          ]}
        >
          {children}
        </Text>
        {isSelected && (
          <View
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              width: sizeValues.iconSize,
              height: sizeValues.iconSize,
            }}
          >
            <View
              style={{
                position: 'absolute',
                width: sizeValues.iconSize * 0.46,
                height: sizeValues.height,
                backgroundColor: variantColors.textColor,
                borderRadius: 1,
                transform: [
                  { translateX: sizeValues.iconSize * -0.36 },
                  { translateY: sizeValues.iconSize * 0.18 },
                  { rotate: '45deg' },
                ],
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: sizeValues.iconSize * 1.1,
                height: sizeValues.height,
                backgroundColor: variantColors.textColor,
                borderRadius: 3,
                transform: [
                  { translateX: sizeValues.iconSize * 0.1 },
                  { translateY: sizeValues.iconSize * 0.0001 },
                  { rotate: '-55deg' },
                ],
              }}
            />
          </View>
        )}
      </View>
    </AnimatedPressable>
  );
};

// ============================================================================
// Select.Separator - Visual divider
// ============================================================================

interface SelectSeparatorProps {
  style?: StyleProp<ViewStyle>;
}

export const SelectSeparator = ({ style }: SelectSeparatorProps) => {
  const { colors } = useSelect();

  return (
    <View
      style={[
        styles.separator,
        { backgroundColor: colors[6] },
        style,
      ]}
    />
  );
};

// ============================================================================
// Select.Label - Section label
// ============================================================================

interface SelectLabelProps {
  children: ReactNode;
  style?: TextStyle;
}

export const SelectLabel = ({ children, style = {} }: SelectLabelProps) => {
  const { colors, size } = useSelect();
  const theme = useTheme();

  // Get font size based on size prop
  const getFontSize = useCallback(() => {
    switch (size) {
      case 1:
        return theme.typography.fontSizes[1].fontSize;
      case 3:
        return theme.typography.fontSizes[3].fontSize;
      case 2:
      default:
        return theme.typography.fontSizes[2].fontSize;
    }
  }, [size, theme.typography.fontSizes]);

  // Get padding based on size prop
  const getPadding = useCallback(() => {
    switch (size) {
      case 1:
        return { paddingHorizontal: theme.space[2], paddingVertical: theme.space[1] };
      case 3:
        return { paddingHorizontal: theme.space[4], paddingVertical: theme.space[2] };
      case 2:
      default:
        return { paddingHorizontal: theme.space[3], paddingVertical: theme.space[1] };
    }
  }, [size, theme.space]);

  const padding = getPadding();

  return (
    <Text
      style={[
        {
          color: colors[10],
          fontSize: getFontSize(),
          fontWeight: '600',
          paddingHorizontal: padding.paddingHorizontal,
          paddingVertical: padding.paddingVertical,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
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
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  content: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  itemDisabled: {
    opacity: 0.5,
  },
  separator: {
    height: 1,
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
