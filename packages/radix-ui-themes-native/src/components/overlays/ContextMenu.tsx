import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import {
  Animated,
  View,
  StyleSheet,
  Platform,
  type StyleProp,
  type ViewStyle,
  TouchableWithoutFeedback,
  type GestureResponderEvent,
  type LayoutChangeEvent,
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
  type RadiusScale,
} from '../../theme';
import { getShadow } from '../../theme/shadows';
import {
  calculateContextMenuPosition,
  type ContextMenuSide,
  type ContextMenuAlign,
  type ContextMenuPosition,
} from '../../hooks/useAnchorPosition';
import { triggerHaptic } from '../../utils';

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
// ContextMenu Types
// ============================================================================

type ContextMenuSize = 1 | 2 | 3 | 4;

// ============================================================================
// ContextMenu Context
// ============================================================================

interface ContextMenuContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  position: { x: number; y: number };
  setPosition: (position: { x: number; y: number }) => void;
  colors: ColorScale | BaseColorScale;
  radii: RadiusScale;
  size: ContextMenuSize;
}

const ContextMenuContext = createContext<ContextMenuContextValue | null>(null);

const useContextMenuContext = () => {
  const context = useContext(ContextMenuContext);
  if (!context) {
    throw new Error('ContextMenu components must be used within a ContextMenu.Root');
  }
  return context;
};

// ============================================================================
// ContextMenu.Root - Manages menu state
// ============================================================================

interface ContextMenuRootProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
}

export const ContextMenuRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
}: ContextMenuRootProps) => {
  const theme = useTheme();
  const colors = useThemeMode() === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const radii = theme.radii;
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [position, setPosition] = useState({ x: 0, y: 0 });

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

  const [size] = useState<ContextMenuSize>(2);

  useWebOverlayKeybindings(open, () => handleOpenChange(false));

  const contextValue = useMemo(
    () => ({ open, onOpenChange: handleOpenChange, position, setPosition, colors, radii, size }),
    [open, handleOpenChange, position, colors, radii, size]
  );

  return <ContextMenuContext.Provider value={contextValue}>{children}</ContextMenuContext.Provider>;
};

// ============================================================================
// ContextMenu.Trigger - Wraps content that shows context menu on long press
// ============================================================================

interface ContextMenuTriggerProps {
  children: ReactNode;
  onLongPress?: (event: GestureResponderEvent) => void;
  asChild?: boolean;
  hapticFeedback?: boolean;
}

export const ContextMenuTrigger = ({
  children,
  onLongPress,
  asChild = false,
  hapticFeedback = true,
}: ContextMenuTriggerProps) => {
  const { setPosition, onOpenChange } = useContextMenuContext();
  const globalHaptics = useHaptics();

  const handleLongPress = (event: GestureResponderEvent) => {
    const { pageX, pageY } = event.nativeEvent;
    setPosition({ x: pageX, y: pageY });
    onOpenChange(true);
    onLongPress?.(event);
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('impactMedium');
    }
  };

  const handleWebContextMenu = (event: any) => {
    if (Platform.OS !== 'web') return;
    event?.preventDefault?.();
    const x = event?.nativeEvent?.pageX ?? event?.clientX ?? 0;
    const y = event?.nativeEvent?.pageY ?? event?.clientY ?? 0;
    setPosition({ x, y });
    onOpenChange(true);
  };

  const webContextMenuProps =
    Platform.OS === 'web'
      ? ({ onContextMenu: handleWebContextMenu } as Record<string, unknown>)
      : undefined;

  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<any>;
    return React.cloneElement(child, {
      onLongPress: (e: GestureResponderEvent) => {
        child.props?.onLongPress?.(e);
        handleLongPress(e);
      },
      ...webContextMenuProps,
    });
  }

  return (
    <AnimatedPressable
      onLongPress={handleLongPress}
      pressedScale={0.98}
      pressedOpacity={0.94}
      animationDuration={100}
      hapticFeedback={false}
      {...webContextMenuProps}
    >
      {children}
    </AnimatedPressable>
  );
};

// ============================================================================
// ContextMenu.Portal - Renders menu in OverlayPortal
// ============================================================================

interface ContextMenuPortalProps {
  children: ReactNode;
}

export const ContextMenuPortal = ({ children }: ContextMenuPortalProps) => {
  const contextMenu = useContextMenuContext();
  const present = useOverlayPresence(contextMenu.open);

  return (
    <OverlayPortal
      open={present}
      animationType="none"
      onRequestClose={() => contextMenu.onOpenChange(false)}
      hardwareAccelerated={false}
    >
      <ContextMenuContext.Provider value={contextMenu}>{children}</ContextMenuContext.Provider>
    </OverlayPortal>
  );
};

// ============================================================================
// ContextMenu.Overlay - Transparent tap-outside backdrop
// ============================================================================

interface ContextMenuOverlayProps {
  style?: StyleProp<ViewStyle>;
  /** Adds a subtle dim scrim behind the context menu. Defaults to `false`. */
  dimmed?: boolean;
}

export const ContextMenuOverlay = ({ style, dimmed = false }: ContextMenuOverlayProps) => {
  const { onOpenChange } = useContextMenuContext();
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
// ContextMenu.Content - The context menu content
// ============================================================================

export type { ContextMenuSide, ContextMenuAlign };

interface ContextMenuContentProps {
  children: ReactNode;
  side?: ContextMenuSide;
  sideOffset?: number;
  align?: ContextMenuAlign;
  alignOffset?: number;
  avoidCollisions?: boolean;
  size?: ContextMenuSize;
  /** Optional surface material override (`'solid' | 'blur' | 'glass'`). Inherits from `ThemeProvider`. */
  material?: SurfaceMaterial;
  style?: StyleProp<ViewStyle>;
}

export const ContextMenuContent = ({
  children,
  side = 'bottom',
  sideOffset = 6,
  align = 'start',
  alignOffset = 0,
  avoidCollisions = true,
  size = 2,
  material,
  style,
}: ContextMenuContentProps) => {
  const contextValue = useContextMenuContext();
  const { open, colors, radii, position } = contextValue;
  const isDark = useThemeMode() === 'dark';
  const contentRef = useRef<View>(null);
  const [contentSize, setContentSize] = useState({ width: 0, height: 0 });
  const [calculatedPosition, setCalculatedPosition] = useState<ContextMenuPosition | null>(null);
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
    if (contentSize.width === 0 || contentSize.height === 0) return;

    const pos = calculateContextMenuPosition(
      position,
      contentSize,
      { width: screenWidth, height: screenHeight },
      side,
      align,
      sideOffset,
      alignOffset,
      avoidCollisions
    );
    setCalculatedPosition(pos);
  }, [position, contentSize, screenWidth, screenHeight, side, align, sideOffset, alignOffset, avoidCollisions]);

  useEffect(() => {
    updatePosition();
  }, [updatePosition]);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setContentSize((prev) =>
      prev.width === width && prev.height === height ? prev : { width, height }
    );
  }, []);

  const contextWithSize = useMemo(() => ({ ...contextValue, size }), [contextValue, size]);
  const isPositioned = Boolean(calculatedPosition);
  const popInStyle = useOverlayPopInAnimation(open && isPositioned, {
    side: calculatedPosition?.actualSide ?? side,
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

  return (
    <TouchableWithoutFeedback>
      <ContextMenuContext.Provider value={contextWithSize}>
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
              ...(calculatedPosition
                ? {
                    position: 'absolute',
                    top: calculatedPosition.top,
                    left: calculatedPosition.left,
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
      </ContextMenuContext.Provider>
    </TouchableWithoutFeedback>
  );
};

// ============================================================================
// ContextMenu.Group - Groups menu items
// ============================================================================

interface ContextMenuGroupProps {
  children: ReactNode;
}

export const ContextMenuGroup = ({ children }: ContextMenuGroupProps) => {
  return <View style={styles.group}>{children}</View>;
};

// ============================================================================
// ContextMenu.Item - Individual menu item
// ============================================================================

interface ContextMenuItemProps {
  children: ReactNode;
  color?: Color;
  onSelect?: () => void;
  disabled?: boolean;
  destructive?: boolean;
  icon?: ReactNode;
  shortcut?: string;
  style?: StyleProp<ViewStyle>;
  hapticFeedback?: boolean;
}

export const ContextMenuItem = ({
  children,
  color,
  onSelect,
  disabled = false,
  destructive = false,
  icon,
  shortcut,
  style,
  hapticFeedback = true,
}: ContextMenuItemProps) => {
  const { colors, radii, onOpenChange, size } = useContextMenuContext();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const globalHaptics = useHaptics();

  const handlePress = () => {
    if (!disabled) {
      onSelect?.();
      onOpenChange(false);
      if (globalHaptics && hapticFeedback) {
        triggerHaptic('selection');
      }
    }
  };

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
// ContextMenu.Separator - Hairline visual divider
// ============================================================================

interface ContextMenuSeparatorProps {
  style?: StyleProp<ViewStyle>;
}

export const ContextMenuSeparator = ({ style }: ContextMenuSeparatorProps) => {
  const { colors } = useContextMenuContext();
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
// ContextMenu.Label - Section label
// ============================================================================

interface ContextMenuLabelProps {
  children: ReactNode;
  style?: TextStyle;
}

export const ContextMenuLabel = ({ children, style }: ContextMenuLabelProps) => {
  const { colors, size } = useContextMenuContext();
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
// ContextMenu.CheckboxItem - Checkable menu item
// ============================================================================

interface ContextMenuCheckboxItemProps {
  children: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  shortcut?: string;
}

export const ContextMenuCheckboxItem = ({
  children,
  checked,
  onCheckedChange,
  disabled = false,
  shortcut,
}: ContextMenuCheckboxItemProps) => {
  const { colors, size } = useContextMenuContext();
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
    <ContextMenuItem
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
    </ContextMenuItem>
  );
};

// ============================================================================
// ContextMenu.RadioItem - Radio menu item
// ============================================================================

interface ContextMenuRadioItemProps {
  children: ReactNode;
  value: string;
  checked: boolean;
  onCheckedChange: (value: string) => void;
  disabled?: boolean;
  hapticFeedback?: boolean;
}

export const ContextMenuRadioItem = ({
  children,
  value,
  checked,
  onCheckedChange,
  disabled = false,
  hapticFeedback = true,
}: ContextMenuRadioItemProps) => {
  const { colors, radii, size } = useContextMenuContext();
  const theme = useTheme();
  const mode = useThemeMode();
  const accentScale = getAccentColor(theme, mode);
  const globalHaptics = useHaptics();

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
// Styles
// ============================================================================

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  content: {
    zIndex: 10000,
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
// Export all ContextMenu components
// ============================================================================

export const ContextMenu = {
  Root: ContextMenuRoot,
  Trigger: ContextMenuTrigger,
  Portal: ContextMenuPortal,
  Overlay: ContextMenuOverlay,
  Content: ContextMenuContent,
  Group: ContextMenuGroup,
  Item: ContextMenuItem,
  Separator: ContextMenuSeparator,
  Label: ContextMenuLabel,
  CheckboxItem: ContextMenuCheckboxItem,
  RadioItem: ContextMenuRadioItem,
};

export type {
  ContextMenuRootProps,
  ContextMenuTriggerProps,
  ContextMenuPortalProps,
  ContextMenuOverlayProps,
  ContextMenuContentProps,
  ContextMenuGroupProps,
  ContextMenuItemProps,
  ContextMenuSeparatorProps,
  ContextMenuLabelProps,
  ContextMenuCheckboxItemProps,
  ContextMenuRadioItemProps,
  ContextMenuSize,
};
