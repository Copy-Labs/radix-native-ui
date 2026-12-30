import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useId,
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
  useWindowDimensions,
} from 'react-native';
import AnimatedPressable from '../primitives/AnimatedPressable';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../primitives/SurfaceBackdrop';
import type { SurfaceMaterial } from '../../theme/surfaces';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useWebOverlayKeybindings } from '../../hooks/useWebOverlayKeybindings';
import { useOverlayPopInAnimation, useOverlayPresence } from '../../hooks/useOverlayPopInAnimation';
import { OverlayPortal } from './ModalOverlayHost';
import { Text } from '../typography';
import {
  type BaseColorScale,
  type Color,
  type ColorScale,
  getAccentColor,
  getColorScale,
  getGrayAlpha,
  type RadiusScale,
} from '../../theme';
import { getShadow } from '../../theme/shadows';
import {
  useAnchorPosition,
  calculatePopoverPosition,
  type AnchorPosition,
  type PopoverSide,
  type PopoverAlign,
} from '../../hooks/useAnchorPosition';
import { IconButton } from '../forms/IconButton';
import { triggerHaptic } from '../../utils';
import { ChevronDownIcon, ThickChevronRightIcon } from '../utilities/icons';

// ============================================================================
// Helpers
// ============================================================================

const CrispCheckmark = ({ color, size = 12 }: { color: string; size?: number }) => {
  const stroke = Math.max(1.75, Math.round(size * 0.16 * 2) / 2);
  const w = Math.round(size * 0.42);
  const h = Math.round(size * 0.72);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: w,
          height: h,
          borderRightWidth: stroke,
          borderBottomWidth: stroke,
          borderColor: color,
          borderRadius: 1,
          transform: [{ translateY: -1 }, { rotate: '45deg' }],
        }}
      />
    </View>
  );
};

// ============================================================================
// DropdownMenu Context
// ============================================================================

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
  material?: SurfaceMaterial;
  submenuDirection?: 'right' | 'left' | 'inline';
}

const DropdownMenuContext = createContext<DropdownMenuContextValue | null>(null);

const useDropdownMenu = () => {
  const context = useContext(DropdownMenuContext);
  if (!context) {
    throw new Error('DropdownMenu components must be used within a DropdownMenu.Root');
  }
  return context;
};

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
  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(newOpen);
      }
      onOpenChange?.(newOpen);
    },
    [controlledOpen, onOpenChange]
  );

  const theme = useTheme();
  const colors = useThemeMode() === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const radii = theme.radii;
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);

  useEffect(() => {
    if (!open) setOpenSubmenu(null);
  }, [open]);

  const { anchorRef, anchorPosition, measureAnchor } = useAnchorPosition();
  const [size] = useState<DropdownMenuSize>(2);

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
    <DropdownMenuContext.Provider value={contextValue}>{children}</DropdownMenuContext.Provider>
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

export const DropdownMenuTrigger = ({
  children,
  asChild = false,
  hapticFeedback = true,
}: DropdownMenuTriggerProps) => {
  const { onOpenChange, open, anchorRef, measureAnchor } = useDropdownMenu();
  const globalHaptics = useHaptics();

  const handlePress = () => {
    measureAnchor();
    onOpenChange(!open);
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('press');
    }
  };

  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<any>;
    return React.cloneElement(child, {
      ref: anchorRef,
      onPress: (e: any) => {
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
      pressedOpacity={0.92}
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
  icon?: React.ReactNode;
  variant?: 'surface' | 'solid' | 'soft' | 'outline' | 'ghost';
  color?: Color;
  size?: 1 | 2 | 3;
  disabled?: boolean;
  accessibilityLabel?: string;
  highContrast?: boolean;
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
      {icon || <ChevronDownIcon />}
    </IconButton>
  );
};

// ============================================================================
// DropdownMenu.Portal - Renders menu in OverlayPortal
// ============================================================================

interface DropdownMenuPortalProps {
  children: ReactNode;
}

export const DropdownMenuPortal = ({ children }: DropdownMenuPortalProps) => {
  const menuContext = useDropdownMenu();
  const present = useOverlayPresence(menuContext.open);

  return (
    <OverlayPortal
      open={present}
      animationType="none"
      onRequestClose={() => menuContext.onOpenChange(false)}
      hardwareAccelerated={false}
    >
      <DropdownMenuContext.Provider value={menuContext}>{children}</DropdownMenuContext.Provider>
    </OverlayPortal>
  );
};

// ============================================================================
// DropdownMenu.Overlay - Transparent tap-outside backdrop
// ============================================================================

interface DropdownMenuOverlayProps {
  style?: StyleProp<ViewStyle>;
  /** Adds a subtle dim scrim behind the menu. Defaults to `false`. */
  dimmed?: boolean;
}

export const DropdownMenuOverlay = ({ style, dimmed = false }: DropdownMenuOverlayProps) => {
  const { onOpenChange } = useDropdownMenu();
  const isDark = useThemeMode() === 'dark';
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
  size?: DropdownMenuSize;
  /** Optional surface material override (`'solid' | 'blur' | 'glass'`). Inherits from `ThemeProvider`. */
  material?: SurfaceMaterial;
  style?: StyleProp<ViewStyle>;
}

export const DropdownMenuContent = ({
  children,
  side = 'bottom',
  sideOffset = 6,
  align = 'start',
  alignOffset = 0,
  avoidCollisions = true,
  size = 2,
  material,
  style,
}: DropdownMenuContentProps) => {
  const contextValue = useDropdownMenu();
  const { open, colors, radii, anchorPosition } = contextValue;
  const theme = useTheme();
  const isDark = useThemeMode() === 'dark';
  const contentRef = useRef<View>(null);
  const [contentSize, setContentSize] = useState({ width: 0, height: 0 });
  const [position, setPosition] = useState<{ top?: number; left?: number; actualSide?: PopoverSide }>({});
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const sizeStyles = useMemo(() => {
    switch (size) {
      case 1:
        return {
          padding: 4,
          minWidth: 160,
          maxWidth: Math.min(240, screenWidth - 24),
        };
      case 3:
      case 4:
        return {
          padding: 6,
          minWidth: 230,
          maxWidth: Math.min(360, screenWidth - 24),
        };
      case 2:
      default:
        return {
          padding: 6,
          minWidth: 200,
          maxWidth: Math.min(300, screenWidth - 24),
        };
    }
  }, [size, screenWidth]);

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
  }, [anchorPosition, contentSize, screenWidth, screenHeight, side, align, sideOffset, alignOffset, avoidCollisions]);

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
  const resolvedMaterial = useResolvedSurfaceMaterial(material);
  const isTranslucent = resolvedMaterial !== 'solid';
  const surfaceBg = isTranslucent ? 'transparent' : isDark ? colors[2] : '#ffffff';
  const borderColor = isTranslucent
    ? isDark
      ? 'rgba(255, 255, 255, 0.16)'
      : 'rgba(255, 255, 255, 0.55)'
    : isDark
      ? colors[5]
      : colors[4];
  const cardRadius = Math.max(20, radii.large);

  const submenuDirection: 'right' | 'left' | 'inline' =
    (position.left ?? 0) + contentSize.width + 186 <= screenWidth - 12
      ? 'right'
      : (position.left ?? 0) >= 198
        ? 'left'
        : 'inline';

  const contextWithSize = useMemo(
    () => ({ ...contextValue, size, material, submenuDirection }),
    [contextValue, size, material, submenuDirection]
  );

  return (
    <TouchableWithoutFeedback>
      <DropdownMenuContext.Provider value={contextWithSize}>
        <Animated.View
          ref={contentRef as any}
          pointerEvents={open ? 'auto' : 'none'}
          onLayout={handleLayout}
          style={[
            styles.content,
            {
              backgroundColor: surfaceBg,
              borderRadius: cardRadius,
              borderCurve: 'continuous',
              borderWidth: 1,
              borderColor,
              padding: sizeStyles.padding,
              minWidth: sizeStyles.minWidth,
              maxWidth: sizeStyles.maxWidth,
              gap: 2,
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
            isPositioned ? popInStyle : undefined,
            style,
          ]}
        >
          <SurfaceBackdrop material={material} borderRadius={cardRadius} />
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
  return <View style={styles.group}>{children}</View>;
};

// ============================================================================
// DropdownMenu.Item - Individual menu item
// ============================================================================

interface DropdownMenuItemProps {
  children: ReactNode;
  color?: Color;
  onSelect?: () => void;
  disabled?: boolean;
  /** Destructive action styling (mode-aware ruby/red label & icon). */
  destructive?: boolean;
  /** Optional leading icon (auto-tinted to match item color/destructive state). */
  icon?: ReactNode;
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
  destructive = false,
  icon,
  shortcut,
  style,
  hapticFeedback = true,
}: DropdownMenuItemProps) => {
  const { colors, radii, onOpenChange, size } = useDropdownMenu();
  const globalHaptics = useHaptics();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const itemMetrics = useMemo(() => {
    switch (size) {
      case 1:
        return { fontSize: theme.typography.fontSizes[2].fontSize, minHeight: 34, paddingHorizontal: 10, paddingVertical: 6 };
      case 3:
        return { fontSize: theme.typography.fontSizes[4].fontSize, minHeight: 44, paddingHorizontal: 14, paddingVertical: 10 };
      case 4:
        return { fontSize: theme.typography.fontSizes[5].fontSize, minHeight: 48, paddingHorizontal: 16, paddingVertical: 12 };
      case 2:
      default:
        return { fontSize: theme.typography.fontSizes[3].fontSize, minHeight: 40, paddingHorizontal: 12, paddingVertical: 9 };
    }
  }, [size, theme.typography.fontSizes]);

  const handlePress = () => {
    if (!disabled) {
      onSelect?.();
      onOpenChange(false);
      if (globalHaptics && hapticFeedback) {
        triggerHaptic('selection');
      }
    }
  };

  const destructiveColor = isDark ? theme.colors.red.dark[11] : theme.colors.red[11];
  const explicitScale = color ? getColorScale(theme, color, mode) : null;
  const textColor = disabled
    ? colors[8]
    : destructive
      ? destructiveColor
      : explicitScale
        ? explicitScale[11]
        : colors[12];
  const iconTint = disabled
    ? colors[8]
    : destructive
      ? destructiveColor
      : explicitScale
        ? explicitScale[11]
        : colors[10];

  const renderedIcon =
    icon && React.isValidElement(icon)
      ? React.cloneElement(icon as React.ReactElement<any>, {
          color: (icon as React.ReactElement<any>).props?.color ?? iconTint,
          size: (icon as React.ReactElement<any>).props?.size ?? 17,
        })
      : icon;

  const isPrimitiveChild = typeof children === 'string' || typeof children === 'number';
  const itemRadius = Math.max(14, radii.medium);

  return (
    <AnimatedPressable
      onPress={handlePress}
      disabled={disabled}
      style={[
        styles.item,
        disabled && styles.itemDisabled,
        {
          minHeight: itemMetrics.minHeight,
          paddingHorizontal: itemMetrics.paddingHorizontal,
          paddingVertical: itemMetrics.paddingVertical,
          borderRadius: itemRadius,
          borderCurve: 'continuous',
        },
        style,
      ]}
      accessibilityRole="menuitem"
      accessibilityState={{ disabled }}
      pressedScale={0.985}
      pressedOpacity={0.85}
      animationDuration={90}
      hapticFeedback={false}
    >
      {renderedIcon ? <View style={styles.itemIcon}>{renderedIcon}</View> : null}
      <View style={styles.itemContent}>
        {isPrimitiveChild ? (
          <Text numberOfLines={1} style={{ color: textColor, fontSize: itemMetrics.fontSize }}>
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
      {shortcut ? (
        <Text style={{ color: colors[10], fontSize: itemMetrics.fontSize * 0.88, marginLeft: 8 }}>
          {shortcut}
        </Text>
      ) : null}
    </AnimatedPressable>
  );
};

// ============================================================================
// DropdownMenu.Separator - Hairline visual divider
// ============================================================================

interface DropdownMenuSeparatorProps {
  style?: StyleProp<ViewStyle>;
}

export const DropdownMenuSeparator = ({ style }: DropdownMenuSeparatorProps) => {
  const { colors } = useDropdownMenu();
  const isDark = useThemeMode() === 'dark';

  return (
    <View
      style={[
        styles.separator,
        { backgroundColor: isDark ? colors[5] : colors[4] },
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

export const DropdownMenuLabel = ({ children, style }: DropdownMenuLabelProps) => {
  const { colors, size } = useDropdownMenu();
  const paddingHorizontal = size === 1 ? 10 : size === 3 || size === 4 ? 14 : 12;

  return (
    <Text
      weight="semibold"
      style={[
        {
          color: colors[10],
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
  const mode = useThemeMode();
  const accentScale = getAccentColor(theme, mode);

  const fontSize =
    size === 1
      ? theme.typography.fontSizes[2].fontSize
      : size === 3
        ? theme.typography.fontSizes[4].fontSize
        : theme.typography.fontSizes[3].fontSize;
  const checkboxSize = size === 1 ? 16 : size === 3 ? 20 : 18;

  return (
    <DropdownMenuItem
      onSelect={() => onCheckedChange(!checked)}
      disabled={disabled}
      shortcut={shortcut}
    >
      <View style={styles.indicatorRow}>
        <View
          style={[
            styles.checkbox,
            {
              width: checkboxSize,
              height: checkboxSize,
              borderRadius: 5,
              borderCurve: 'continuous',
              borderColor: checked ? accentScale[9] : colors[7],
              backgroundColor: checked ? accentScale[9] : 'transparent',
            },
          ]}
        >
          {checked ? <CrispCheckmark color="#ffffff" size={checkboxSize - 5} /> : null}
        </View>
        <Text
          numberOfLines={1}
          style={{ color: disabled ? colors[8] : colors[12], fontSize, flex: 1 }}
        >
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
  const { colors, radii, size } = useDropdownMenu();
  const globalHaptics = useHaptics();
  const theme = useTheme();
  const mode = useThemeMode();
  const accentScale = getAccentColor(theme, mode);

  const fontSize =
    size === 1
      ? theme.typography.fontSizes[2].fontSize
      : size === 3
        ? theme.typography.fontSizes[4].fontSize
        : theme.typography.fontSizes[3].fontSize;
  const radioSize = size === 1 ? 16 : size === 3 ? 20 : 18;
  const paddingHorizontal = size === 1 ? 10 : size === 3 ? 14 : 12;
  const paddingVertical = size === 1 ? 6 : size === 3 ? 10 : 9;
  const minHeight = size === 1 ? 34 : size === 3 ? 44 : 40;

  const handlePress = () => {
    if (!disabled) {
      onCheckedChange(value);
      if (globalHaptics && hapticFeedback) {
        triggerHaptic('selection');
      }
    }
  };

  return (
    <AnimatedPressable
      onPress={handlePress}
      disabled={disabled}
      style={[
        styles.item,
        disabled && styles.itemDisabled,
        {
          minHeight,
          paddingHorizontal,
          paddingVertical,
          borderRadius: Math.max(8, radii.medium),
          borderCurve: 'continuous',
        },
      ]}
      accessibilityRole="menuitem"
      accessibilityState={{ checked, disabled }}
      pressedScale={0.985}
      pressedOpacity={0.85}
      animationDuration={90}
      hapticFeedback={false}
    >
      <View style={styles.indicatorRow}>
        <View
          style={[
            styles.radio,
            {
              width: radioSize,
              height: radioSize,
              borderRadius: radioSize / 2,
              borderColor: checked ? accentScale[9] : colors[7],
              backgroundColor: checked ? accentScale[9] : 'transparent',
            },
          ]}
        >
          {checked ? (
            <View
              style={{
                width: Math.round(radioSize * 0.38),
                height: Math.round(radioSize * 0.38),
                borderRadius: radioSize,
                backgroundColor: '#ffffff',
              }}
            />
          ) : null}
        </View>
        <Text
          numberOfLines={1}
          style={{ color: disabled ? colors[8] : colors[12], fontSize, flex: 1 }}
        >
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
  hapticFeedback?: boolean;
}

export const DropdownMenuSubTrigger = ({
  children,
  hapticFeedback = true,
}: DropdownMenuSubTriggerProps) => {
  const { colors, radii, openSubmenu, onOpenSubmenu, size } = useDropdownMenu();
  const { submenuId } = useDropdownMenuSub();
  const globalHaptics = useHaptics();
  const theme = useTheme();
  const mode = useThemeMode();
  const grayAlpha = getGrayAlpha(theme, mode);
  const isOpen = openSubmenu === submenuId;

  const fontSize =
    size === 1
      ? theme.typography.fontSizes[2].fontSize
      : size === 3
        ? theme.typography.fontSizes[4].fontSize
        : theme.typography.fontSizes[3].fontSize;
  const paddingHorizontal = size === 1 ? 10 : size === 3 ? 14 : 12;
  const paddingVertical = size === 1 ? 6 : size === 3 ? 10 : 9;
  const minHeight = size === 1 ? 34 : size === 3 ? 44 : 40;

  const handlePress = () => {
    onOpenSubmenu(isOpen ? null : submenuId);
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('selection');
    }
  };

  return (
    <AnimatedPressable
      onPress={handlePress}
      style={[
        styles.item,
        {
          minHeight,
          paddingHorizontal,
          paddingVertical,
          borderRadius: Math.max(8, radii.medium),
          borderCurve: 'continuous',
          backgroundColor: isOpen ? grayAlpha[3] : 'transparent',
        },
      ]}
      pressedScale={0.985}
      pressedOpacity={0.85}
      animationDuration={90}
      hapticFeedback={false}
    >
      <Text style={{ color: colors[12], flex: 1, fontSize }}>{children}</Text>
      <ThickChevronRightIcon color={isOpen ? colors[12] : colors[9]} width={12} height={12} />
    </AnimatedPressable>
  );
};

interface DropdownMenuSubContentProps {
  children: ReactNode;
  /** Optional surface material override (inherits parent DropdownMenu.Content material by default). */
  material?: SurfaceMaterial;
  style?: StyleProp<ViewStyle>;
}

export const DropdownMenuSubContent = ({
  children,
  material: materialProp,
  style,
}: DropdownMenuSubContentProps) => {
  const {
    colors,
    radii,
    size,
    openSubmenu,
    material: parentMaterial,
    submenuDirection = 'right',
  } = useDropdownMenu();
  const { submenuId } = useDropdownMenuSub();
  const isDark = useThemeMode() === 'dark';

  const isSubOpen = openSubmenu === submenuId;
  const present = useOverlayPresence(isSubOpen);
  const popSide: PopoverSide =
    submenuDirection === 'left'
      ? 'left'
      : submenuDirection === 'inline'
        ? 'bottom'
        : 'right';
  const popInStyle = useOverlayPopInAnimation(isSubOpen, {
    side: popSide,
    align: 'start',
    initialScale: 0.84,
  });

  const effectiveMaterial = materialProp ?? parentMaterial;
  const resolvedMaterial = useResolvedSurfaceMaterial(effectiveMaterial);
  const isTranslucent = resolvedMaterial !== 'solid';
  const surfaceBg = isTranslucent ? 'transparent' : isDark ? colors[2] : '#ffffff';
  const borderColor = isTranslucent
    ? isDark
      ? 'rgba(255, 255, 255, 0.16)'
      : 'rgba(255, 255, 255, 0.55)'
    : isDark
      ? colors[5]
      : colors[4];
  const cardRadius = Math.max(20, radii.large);
  const minWidth = size === 1 ? 140 : size === 3 ? 210 : 180;
  const shadow = getShadow(5, isDark);

  if (!present) return null;

  const positionStyle: ViewStyle =
    submenuDirection === 'inline'
      ? {
          position: 'relative',
          width: '100%',
          marginTop: 4,
          marginBottom: 4,
        }
      : submenuDirection === 'left'
        ? {
            position: 'absolute',
            right: '100%',
            top: 0,
            marginRight: 6,
            minWidth,
          }
        : {
            position: 'absolute',
            left: '100%',
            top: 0,
            marginLeft: 6,
            minWidth,
          };

  return (
    <Animated.View
      pointerEvents={isSubOpen ? 'auto' : 'none'}
      style={[
        styles.content,
        {
          backgroundColor: surfaceBg,
          borderRadius: cardRadius,
          borderCurve: 'continuous',
          borderWidth: 1,
          borderColor,
          padding: 6,
          gap: 2,
          ...(shadow || {}),
        },
        positionStyle,
        popInStyle,
        style,
      ]}
    >
      <SurfaceBackdrop material={effectiveMaterial} borderRadius={cardRadius} />
      {children}
    </Animated.View>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  content: {},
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
  itemContent: {
    flex: 1,
    minWidth: 0,
  },
  indicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  itemDisabled: {
    opacity: 0.45,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 4,
    marginHorizontal: 8,
  },
  checkbox: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: {
    borderWidth: 1.5,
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
