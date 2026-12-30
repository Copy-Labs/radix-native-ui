import React, { createContext, useContext, useState, useCallback, useEffect, useMemo, useRef, useId, type ReactNode } from 'react';
import { Animated, View, StyleSheet, type StyleProp, ViewStyle, Modal, Dimensions, TouchableWithoutFeedback,
  TextStyle, Vibration
} from 'react-native';
import AnimatedPressable from '../primitives/AnimatedPressable';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useWebOverlayKeybindings } from '../../hooks/useWebOverlayKeybindings';
import { useOverlayPopInAnimation } from '../../hooks/useOverlayPopInAnimation';
import { OverlayPortal } from './ModalOverlayHost';
import { Text } from '../typography';
import { BaseColorScale, type Color, ColorScale, getVariantColors, RadiusScale } from '../../theme';
import {
  useAnchorPosition,
  calculatePopoverPosition,
  type AnchorPosition,
  type PopoverSide,
  type PopoverAlign,
} from '../../hooks/useAnchorPosition';

import { IconButton } from '../forms/IconButton';
import { triggerHaptic } from '../../utils';
import { ChevronDownIcon } from '../utilities/icons';

// ============================================================================
// DropdownMenu Context
// ============================================================================

/**
 * Size variant for DropdownMenu content
 * - 1: Small - compact padding, smaller fonts
 * - 2: Medium - default padding and font sizes
 * - 3: Large - generous padding, large fonts
 * - 4: Larger - generous padding, larger fonts
 */
export type DropdownMenuSize = 1 | 2 | 3 | 4;

interface DropdownMenuContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  colors: ColorScale | BaseColorScale;
  radii: RadiusScale;
  openSubmenu: string | null;
  onOpenSubmenu: (id: string | null) => void;
  anchorRef: React.RefObject<View | null>;
  anchorPosition: AnchorPosition;
  measureAnchor: () => void;
  size: DropdownMenuSize;
}

const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(null);

const useDropdownMenu = () => {
  const context = useContext(DropdownMenuContext);
  if (!context) {
    throw new Error('DropdownMenu components must be used within a DropdownMenu.Root');
  }
  return context;
};

// Per-`Sub` identity context. Each DropdownMenu.Sub mints a unique id (React
// useId) so several submenus in one menu stay independent — SubTrigger opens
// its own id and SubContent only renders while that id is the open submenu.
interface DropdownMenuSubContextValue {
  submenuId: string;
}

const DropdownMenuSubContext = createContext<DropdownMenuSubContextValue | null>(null);

const useDropdownMenuSub = () => {
  const context = useContext(DropdownMenuSubContext);
  if (!context) {
    throw new Error('DropdownMenu.SubTrigger/SubContent must be used within a DropdownMenu.Sub');
  }
  return context;
};

// ============================================================================
// DropdownMenu.Root - Main component
// ============================================================================

interface DropdownMenuRootProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
}

export const DropdownMenuRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
}: DropdownMenuRootProps) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const handleOpenChange = useCallback((newOpen: boolean) => {
    if (controlledOpen === undefined) {
      setInternalOpen(newOpen);
    }
    onOpenChange?.(newOpen);
  }, [controlledOpen, onOpenChange]);

  const theme = useTheme();
  const colors = useThemeMode() === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const radii = theme.radii;
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);

  // Closing the menu must also collapse any open submenu flyout, so the next
  // open starts clean.
  useEffect(() => {
    if (!open) setOpenSubmenu(null);
  }, [open]);
  const { anchorRef, anchorPosition, measureAnchor } = useAnchorPosition();

  // Default size is 2, will be overridden by DropdownMenuContent
  const [size, setSize] = useState<DropdownMenuSize>(2);

  useWebOverlayKeybindings(open, () => handleOpenChange(false));

  const contextValue = useMemo(
    () => ({
      open,
      onOpenChange: handleOpenChange,
      colors,
      radii,
      openSubmenu,
      onOpenSubmenu: setOpenSubmenu,
      anchorRef,
      anchorPosition,
      measureAnchor,
      size,
    }),
    [open, handleOpenChange, colors, radii, openSubmenu, anchorRef, anchorPosition, measureAnchor, size]
  );

  return (
    <DropdownMenuContext.Provider value={contextValue}>
      {children}
    </DropdownMenuContext.Provider>
  );
};

// ============================================================================
// DropdownMenu.Trigger - The button that opens the menu
// ============================================================================

interface DropdownMenuTriggerProps {
  children: ReactNode;
  asChild?: boolean;
  /** Enable haptic feedback on press */
  hapticFeedback?: boolean;
}

export const DropdownMenuTrigger = ({ children, asChild = false, hapticFeedback = true }: DropdownMenuTriggerProps) => {
  const { onOpenChange, open, anchorRef, measureAnchor } = useDropdownMenu();
  const globalHaptics = useHaptics();

  const handlePress = () => {
    // Measure the anchor position before opening
    measureAnchor();
    onOpenChange(!open);
    // Trigger haptic feedback
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('press');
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
        handlePress();
      },
    });
  }

  return (
    <AnimatedPressable
      ref={anchorRef}
      onPress={handlePress}
      pressedScale={0.98}
      pressedOpacity={0.95}
      animationDuration={100}
      hapticFeedback={false}
    >
      {children}
    </AnimatedPressable>
  );
};

// ============================================================================
// DropdownMenu.TriggerIcon - Icon button trigger
// ============================================================================

interface DropdownMenuTriggerIconProps {
  /**
   * Custom icon to render (defaults to down chevron ▾)
   */
  icon?: React.ReactNode;
  /**
   * Button variant
   * @default 'ghost'
   */
  variant?: 'surface' | 'solid' | 'soft' | 'outline' | 'ghost';
  /**
   * Color scheme for the button
   * @default undefined (uses theme's accentColor)
   */
  color?: Color;
  /**
   * Button size
   * @default 2
   */
  size?: 1 | 2 | 3;
  /**
   * Whether the button is disabled
   */
  disabled?: boolean;
  /**
   * Accessibility label (required for accessibility)
   * @default 'Open menu'
   */
  accessibilityLabel?: string;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Additional style for the button
   */
  style?: ViewStyle;
}

export const DropdownMenuTriggerIcon = ({
  icon,
  variant = 'ghost',
  color,
  size = 2,
  disabled,
  accessibilityLabel = 'Open menu',
  highContrast,
  style,
}: DropdownMenuTriggerIconProps) => {
  const { onOpenChange, open, anchorRef, measureAnchor } = useDropdownMenu();

  const handlePress = () => {
    measureAnchor();
    onOpenChange(!open);
  };

  const defaultIcon = <ChevronDownIcon />;

  return (
    <IconButton
      ref={anchorRef as React.RefObject<React.ElementRef<typeof IconButton>>}
      variant={variant}
      color={color}
      size={size}
      disabled={disabled}
      onPress={handlePress}
      accessibilityLabel={accessibilityLabel}
      highContrast={highContrast}
      style={style}
    >
      {icon || defaultIcon}
    </IconButton>
  );
};

// ============================================================================
// DropdownMenu.Portal - Renders menu in modal
// ============================================================================

interface DropdownMenuPortalProps {
  children: ReactNode;
}

export const DropdownMenuPortal = ({ children }: DropdownMenuPortalProps) => {
  const menuContext = useDropdownMenu();

  return (
    <OverlayPortal
      open={menuContext.open}
      animationType="fade"
      onRequestClose={() => menuContext.onOpenChange(false)}
      hardwareAccelerated={false}
    >
      <DropdownMenuContext.Provider value={menuContext}>{children}</DropdownMenuContext.Provider>
    </OverlayPortal>
  );
};

// ============================================================================
// DropdownMenu.Overlay - Backdrop
// ============================================================================

interface DropdownMenuOverlayProps {
  style?: StyleProp<ViewStyle>;
}

export const DropdownMenuOverlay = ({ style }: DropdownMenuOverlayProps) => {
  const { onOpenChange } = useDropdownMenu();

  return (
    <TouchableWithoutFeedback onPress={() => onOpenChange(false)}>
      <View style={[styles.overlay, style]} />
    </TouchableWithoutFeedback>
  );
};

// ============================================================================
// DropdownMenu.Content - The menu content
// ============================================================================

export type { PopoverSide as DropdownMenuSide, PopoverAlign as DropdownMenuAlign };

interface DropdownMenuContentProps {
  children: ReactNode;
  side?: PopoverSide;
  sideOffset?: number;
  align?: PopoverAlign;
  alignOffset?: number;
  avoidCollisions?: boolean;
  /**
   * Size of the dropdown menu content
   * @default 2
   */
  size?: DropdownMenuSize;
  style?: StyleProp<ViewStyle>;
}

export const DropdownMenuContent = ({
  children,
  side = 'bottom',
  sideOffset = 4,
  align = 'start',
  alignOffset = 0,
  avoidCollisions = true,
  size = 2,
  style,
}: DropdownMenuContentProps) => {
  const { open, colors, radii, anchorPosition } = useDropdownMenu();
  const theme = useTheme();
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
  const isPositioned = hasValidPosition && hasContentSize;
  const popInStyle = useOverlayPopInAnimation(open && isPositioned, {
    initialScale: 0.94,
    initialTranslateY: side === 'top' ? 4 : -4,
  });

  // Create a new context with the size value for children
  const contextValue = useDropdownMenu();
  const contextWithSize = { ...contextValue, size };

  return (
    <TouchableWithoutFeedback>
      <DropdownMenuContext.Provider value={contextWithSize}>
        <Animated.View
          ref={contentRef as any}
          onLayout={handleLayout}
          style={[
            styles.content,
            {
              backgroundColor: colors[2] || colors[1],
              borderRadius: radii.medium,
              ...(radii.medium > 0 ? { borderCurve: 'continuous' as const } : null),
              borderWidth: 1,
              borderColor: colors[5] || colors[6],
              // Apply size-based styles
              paddingVertical: sizeStyles.paddingVertical,
              paddingHorizontal: sizeStyles.paddingHorizontal,
              minWidth: sizeStyles.minWidth,
              maxWidth: sizeStyles.maxWidth,
              // Only apply position styles when we have valid measurements
              ...(isPositioned ? {
                position: 'absolute',
                top: position.top ?? 0,
                left: position.left ?? 0,
              } : {
                position: 'absolute',
                left: -9999, // Off-screen until positioned
                opacity: 0,
              }),
            },
            isPositioned ? popInStyle : undefined,
            style,
          ]}
        >
          {children}
        </Animated.View>
      </DropdownMenuContext.Provider>
    </TouchableWithoutFeedback>
  );
};

// ============================================================================
// DropdownMenu.Group - Groups menu items
// ============================================================================

interface DropdownMenuGroupProps {
  children: ReactNode;
}

export const DropdownMenuGroup = ({ children }: DropdownMenuGroupProps) => {
  return <View>{children}</View>;
};

// ============================================================================
// DropdownMenu.Item - Individual menu item
// ============================================================================

interface DropdownMenuItemProps {
  children: ReactNode;
  color?: Color;
  onSelect?: () => void;
  disabled?: boolean;
  shortcut?: string;
  style?: StyleProp<ViewStyle>;
  /** Enable haptic feedback on select */
  hapticFeedback?: boolean;
}

export const DropdownMenuItem = ({
  children,
  color,
  onSelect,
  disabled = false,
  shortcut,
  style,
  hapticFeedback = true,
}: DropdownMenuItemProps) => {
  const { colors, onOpenChange, size } = useDropdownMenu();
  const globalHaptics = useHaptics();
  const theme = useTheme();
  const mode = useThemeMode();
  const activeColor = color || theme.accentColor;
  const itemVariant = 'solid';
  const itemHighContrast = false;
  const variantColors = getVariantColors(
    theme,
    activeColor,
    mode,
    itemVariant,
    itemHighContrast
  );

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
  }, [size, theme.typography.fontSizes, activeColor]);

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
  }, [size, theme.space, activeColor]);

  const handlePress = () => {
    if (!disabled) {
      onSelect?.();
      onOpenChange(false);
      // Trigger haptic feedback on selection
      if (globalHaptics && hapticFeedback) {
        triggerHaptic('press');
      }
    }
  };

  const itemPadding = getItemPadding();
  const fontSize = getFontSize();

  return (
    <AnimatedPressable
      onPress={handlePress}
      disabled={disabled}
      style={[
        styles.item,
        disabled && styles.itemDisabled,
        { backgroundColor: disabled ? 'transparent' : 'transparent' },
        itemPadding,
        style,
      ]}
      accessibilityRole="menuitem"
      accessibilityState={{ disabled }}
      pressedScale={0.98}
      pressedOpacity={0.95}
      animationDuration={100}
      hapticFeedback={false}
    >
      <Text
        color={color}
        style={[
          {
            // color: disabled ? colors[8] : '',
            fontSize,
            flex: 1,
          },
        ]}
      >
        {children}
      </Text>
      {shortcut && (
        <Text style={{ color: theme.colors.gray['11'], fontSize: fontSize * 0.95 }}>
          {shortcut}
        </Text>
      )}
    </AnimatedPressable>
  );
};

// ============================================================================
// DropdownMenu.Separator - Visual divider
// ============================================================================

interface DropdownMenuSeparatorProps {
  style?: StyleProp<ViewStyle>;
}

export const DropdownMenuSeparator = ({ style }: DropdownMenuSeparatorProps) => {
  const { colors } = useDropdownMenu();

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
// DropdownMenu.Label - Section label
// ============================================================================

interface DropdownMenuLabelProps {
  children: ReactNode;
  style?: TextStyle;
}

export const DropdownMenuLabel = ({ children, style = {} }: DropdownMenuLabelProps) => {
  const { colors, size } = useDropdownMenu();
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
// DropdownMenu.CheckboxItem - Checkable menu item
// ============================================================================

interface DropdownMenuCheckboxItemProps {
  children: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  shortcut?: string;
}

export const DropdownMenuCheckboxItem = ({
  children,
  checked,
  onCheckedChange,
  disabled = false,
  shortcut,
}: DropdownMenuCheckboxItemProps) => {
  const { colors, size } = useDropdownMenu();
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

  // Get checkbox size based on size prop
  const getCheckboxSize = useCallback(() => {
    switch (size) {
      case 1:
        return 14;
      case 3:
        return 22;
      case 2:
      default:
        return 18;
    }
  }, [size]);

  const fontSize = getFontSize();
  const checkboxSize = getCheckboxSize();

  return (
    <DropdownMenuItem
      onSelect={() => onCheckedChange(!checked)}
      disabled={disabled}
      shortcut={shortcut}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View
          style={[
            styles.checkbox,
            {
              width: checkboxSize,
              height: checkboxSize,
              borderColor: colors[9],
              backgroundColor: checked ? colors[9] : 'transparent',
            },
          ]}
        >
          {checked && (
            <Text style={{ color: colors[1], fontSize: checkboxSize * 0.6, fontWeight: 'bold' }}>✓</Text>
          )}
        </View>
        <Text style={{ color: disabled ? colors[8] : colors[12], marginLeft: theme.space[2], fontSize }}>
          {children}
        </Text>
      </View>
    </DropdownMenuItem>
  );
};

// ============================================================================
// DropdownMenu.RadioItem - Radio menu item
// ============================================================================

interface DropdownMenuRadioItemProps {
  children: ReactNode;
  value: string;
  checked: boolean;
  onCheckedChange: (value: string) => void;
  disabled?: boolean;
  /** Enable haptic feedback on select */
  hapticFeedback?: boolean;
}

export const DropdownMenuRadioItem = ({
  children,
  value,
  checked,
  onCheckedChange,
  disabled = false,
  hapticFeedback = true,
}: DropdownMenuRadioItemProps) => {
  const { colors, size } = useDropdownMenu();
  const globalHaptics = useHaptics();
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

  // Get radio size based on size prop
  const getRadioSize = useCallback(() => {
    switch (size) {
      case 1:
        return 14;
      case 3:
        return 22;
      case 2:
      default:
        return 18;
    }
  }, [size]);

  const fontSize = getFontSize();
  const radioSize = getRadioSize();

  const handlePress = () => {
    if (!disabled) {
      onCheckedChange(value);
      // Trigger haptic feedback on selection
      if (globalHaptics && hapticFeedback) {
        triggerHaptic('press');
      }
    }
  };

  // Get padding based on size prop
  const getItemPadding = useCallback(() => {
    switch (size) {
      case 1:
        return { paddingHorizontal: theme.space[2], paddingVertical: theme.space[1] };
      case 3:
        return { paddingHorizontal: theme.space[4], paddingVertical: theme.space[3] };
      case 2:
      default:
        return { paddingHorizontal: theme.space[3], paddingVertical: theme.space[2] };
    }
  }, [size, theme.space]);

  const itemPadding = getItemPadding();

  return (
    <AnimatedPressable
      onPress={handlePress}
      disabled={disabled}
      style={[
        styles.item,
        disabled && styles.itemDisabled,
        itemPadding,
      ]}
      accessibilityRole="menuitem"
      accessibilityState={{ checked, disabled }}
      pressedScale={0.98}
      pressedOpacity={0.95}
      animationDuration={100}
      hapticFeedback={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
        <View
          style={[
            styles.radio,
            {
              width: radioSize,
              height: radioSize,
              borderRadius: radioSize / 2,
              borderColor: colors[9],
              backgroundColor: checked ? colors[9] : 'transparent',
            },
          ]}
        >
          {checked && (
            <View
              style={{
                width: radioSize * 0.4,
                height: radioSize * 0.4,
                borderRadius: radioSize * 0.2,
                backgroundColor: colors[1],
              }}
            />
          )}
        </View>
        <Text style={{ color: disabled ? colors[8] : colors[12], marginLeft: theme.space[2], fontSize }}>
          {children}
        </Text>
      </View>
    </AnimatedPressable>
  );
};

// ============================================================================
// Submenu components
// ============================================================================

interface DropdownMenuSubProps {
  children: ReactNode;
}

export const DropdownMenuSub = ({ children }: DropdownMenuSubProps) => {
  // Stable unique identity for this submenu instance, shared with its
  // trigger/content via context.
  const submenuId = useId();
  const subContextValue = useMemo(() => ({ submenuId }), [submenuId]);
  return (
    <DropdownMenuSubContext.Provider value={subContextValue}>
      <View>{children}</View>
    </DropdownMenuSubContext.Provider>
  );
};

interface DropdownMenuSubTriggerProps {
  children: ReactNode;
  /** Enable haptic feedback on press */
  hapticFeedback?: boolean;
}

export const DropdownMenuSubTrigger = ({ children, hapticFeedback = true }: DropdownMenuSubTriggerProps) => {
  const { colors, openSubmenu, onOpenSubmenu, size } = useDropdownMenu();
  const { submenuId } = useDropdownMenuSub();
  const globalHaptics = useHaptics();
  const theme = useTheme();
  const isOpen = openSubmenu === submenuId;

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
  const getItemPadding = useCallback(() => {
    switch (size) {
      case 1:
        return { paddingHorizontal: theme.space[2], paddingVertical: theme.space[1] };
      case 3:
        return { paddingHorizontal: theme.space[4], paddingVertical: theme.space[3] };
      case 2:
      default:
        return { paddingHorizontal: theme.space[3], paddingVertical: theme.space[2] };
    }
  }, [size, theme.space]);

  const handlePress = () => {
    onOpenSubmenu(isOpen ? null : submenuId);
    // Trigger haptic feedback on press
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('press');
    }
  };

  const itemPadding = getItemPadding();
  const fontSize = getFontSize();

  return (
    <AnimatedPressable
      onPress={handlePress}
      style={[
        styles.item,
        itemPadding,
        // Highlight while this submenu's flyout is open.
        isOpen && { backgroundColor: colors[4] },
      ]}
      pressedScale={0.98}
      pressedOpacity={0.95}
      animationDuration={100}
      hapticFeedback={false}
    >
      <Text style={{ color: colors[12], flex: 1, fontSize }}>{children}</Text>
      <Text style={{ color: isOpen ? colors[12] : colors[8], fontSize }}>›</Text>
    </AnimatedPressable>
  );
};

interface DropdownMenuSubContentProps {
  children: ReactNode;
}

export const DropdownMenuSubContent = ({ children }: DropdownMenuSubContentProps) => {
  const { colors, radii, size, openSubmenu } = useDropdownMenu();
  const { submenuId } = useDropdownMenuSub();
  const theme = useTheme();

  // Get size-based styles
  const getSizeStyles = useCallback(() => {
    switch (size) {
      case 1:
        return {
          paddingVertical: theme.space[1],
          minWidth: 120,
        };
      case 3:
        return {
          paddingVertical: theme.space[3],
          minWidth: 200,
        };
      case 2:
      default:
        return {
          paddingVertical: theme.space[2],
          minWidth: 160,
        };
    }
  }, [size, theme.space]);

  const sizeStyles = getSizeStyles();

  // Only the open submenu's flyout is mounted — before this it rendered
  // unconditionally, so every submenu was permanently visible. (Gate lives
  // below the hooks to keep hook order stable across open/close renders.)
  if (openSubmenu !== submenuId) return null;

  return (
    <View
      style={[
        styles.content,
        {
          backgroundColor: colors[1],
          borderRadius: radii.medium,
          borderWidth: 1,
          borderColor: colors[6],
          paddingVertical: sizeStyles.paddingVertical,
          minWidth: sizeStyles.minWidth,
          position: 'absolute',
          left: '100%',
          top: 0,
          marginLeft: 4,
        },
      ]}
    >
      {children}
    </View>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.01)',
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
  checkbox: {
    borderRadius: 3,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ============================================================================
// Export all DropdownMenu components
// ============================================================================

export const DropdownMenu = {
  Root: DropdownMenuRoot,
  Trigger: DropdownMenuTrigger,
  TriggerIcon: DropdownMenuTriggerIcon,
  Portal: DropdownMenuPortal,
  Overlay: DropdownMenuOverlay,
  Content: DropdownMenuContent,
  Group: DropdownMenuGroup,
  Item: DropdownMenuItem,
  Separator: DropdownMenuSeparator,
  Label: DropdownMenuLabel,
  CheckboxItem: DropdownMenuCheckboxItem,
  RadioItem: DropdownMenuRadioItem,
  Sub: DropdownMenuSub,
  SubTrigger: DropdownMenuSubTrigger,
  SubContent: DropdownMenuSubContent,
};

export type {
  DropdownMenuRootProps,
  DropdownMenuTriggerProps,
  DropdownMenuTriggerIconProps,
  DropdownMenuPortalProps,
  DropdownMenuOverlayProps,
  DropdownMenuContentProps,
  DropdownMenuGroupProps,
  DropdownMenuItemProps,
  DropdownMenuSeparatorProps,
  DropdownMenuLabelProps,
  DropdownMenuCheckboxItemProps,
  DropdownMenuRadioItemProps,
  DropdownMenuSubProps,
  DropdownMenuSubTriggerProps,
  DropdownMenuSubContentProps,
};
