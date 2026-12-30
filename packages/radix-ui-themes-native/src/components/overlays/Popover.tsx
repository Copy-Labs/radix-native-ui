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
  type StyleProp,
  type ViewStyle,
  TouchableWithoutFeedback,
  type TextStyle,
  useWindowDimensions,
} from 'react-native';
import AnimatedPressable from '../primitives/AnimatedPressable';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../primitives/SurfaceBackdrop';
import type { SurfaceMaterial } from '../../theme/surfaces';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { useWebOverlayKeybindings } from '../../hooks/useWebOverlayKeybindings';
import { useOverlayPopInAnimation, useOverlayPresence } from '../../hooks/useOverlayPopInAnimation';
import { OverlayPortal } from './ModalOverlayHost';
import { Text } from '../typography';
import { getGrayAlpha, getAccentColor } from '../../theme/color-helpers';
import { getShadow } from '../../theme/shadows';
import type { BaseColorScale, ColorScale, RadiusScale } from '../../theme';
import {
  useAnchorPosition,
  calculatePopoverPosition,
  type AnchorPosition,
  type PopoverSide,
  type PopoverAlign,
} from '../../hooks/useAnchorPosition';
import { XIcon } from '../utilities/icons';

// ============================================================================
// Popover Context
// ============================================================================

interface PopoverContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  colors: ColorScale | BaseColorScale;
  grayAlpha: ReturnType<typeof getGrayAlpha>;
  accentColor: string;
  radii: RadiusScale;
  anchorRef: React.RefObject<View | null>;
  anchorPosition: AnchorPosition;
  measureAnchor: () => void;
}

const PopoverContext = createContext<PopoverContextValue | null>(null);

const usePopover = () => {
  const context = useContext(PopoverContext);
  if (!context) {
    throw new Error('Popover components must be used within a Popover.Root');
  }
  return context;
};

// ============================================================================
// Popover.Root - Main component that manages state
// ============================================================================

interface PopoverRootProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
}

export const PopoverRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
}: PopoverRootProps) => {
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
  const mode = useThemeMode();
  const colors = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);
  const accentColor = getAccentColor(theme, mode)[9];
  const radii = theme.radii;
  const { anchorRef, anchorPosition, measureAnchor } = useAnchorPosition();

  useWebOverlayKeybindings(open, () => handleOpenChange(false));

  const contextValue = useMemo(
    () => ({
      open,
      onOpenChange: handleOpenChange,
      colors,
      grayAlpha,
      accentColor,
      radii,
      anchorRef,
      anchorPosition,
      measureAnchor,
    }),
    [open, handleOpenChange, colors, grayAlpha, accentColor, radii, anchorRef, anchorPosition, measureAnchor]
  );

  return <PopoverContext.Provider value={contextValue}>{children}</PopoverContext.Provider>;
};

// ============================================================================
// Popover.Trigger - The anchor element that opens the popover
// ============================================================================

interface PopoverTriggerProps {
  children: ReactNode;
  asChild?: boolean;
}

export const PopoverTrigger = ({ children, asChild = true }: PopoverTriggerProps) => {
  const { onOpenChange, open, anchorRef, measureAnchor } = usePopover();

  const handlePress = () => {
    measureAnchor();
    onOpenChange(!open);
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
// Popover.Portal - Renders popover content in OverlayPortal
// ============================================================================

interface PopoverPortalProps {
  children: ReactNode;
}

export const PopoverPortal = ({ children }: PopoverPortalProps) => {
  const popoverContext = usePopover();
  const present = useOverlayPresence(popoverContext.open);

  return (
    <OverlayPortal
      open={present}
      animationType="none"
      onRequestClose={() => popoverContext.onOpenChange(false)}
    >
      <PopoverContext.Provider value={popoverContext}>{children}</PopoverContext.Provider>
    </OverlayPortal>
  );
};

// ============================================================================
// Popover.Overlay - Backdrop for popover (transparent by default)
// ============================================================================

interface PopoverOverlayProps {
  style?: StyleProp<ViewStyle>;
  /** Adds a subtle dim scrim behind the popover. Defaults to `false`. */
  dimmed?: boolean;
}

export const PopoverOverlay = ({ style, dimmed = false }: PopoverOverlayProps) => {
  const { onOpenChange } = usePopover();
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
// Popover.Content - The popover content panel
// ============================================================================

export type { PopoverSide, PopoverAlign };

/**
 * Size variant for Popover content
 * - 1: Small - compact padding, smaller fonts
 * - 2: Medium - default padding and font sizes
 * - 3: Large - generous padding, larger fonts
 */
type PopoverSize = 1 | 2 | 3;

interface PopoverContentProps {
  children: ReactNode;
  side?: PopoverSide;
  sideOffset?: number;
  align?: PopoverAlign;
  alignOffset?: number;
  avoidCollisions?: boolean;
  /**
   * Size of the popover content
   * @default 2
   */
  size?: PopoverSize;
  /** Optional surface material override (`'solid' | 'blur' | 'glass'`). Inherits from `ThemeProvider`. */
  material?: SurfaceMaterial;
  style?: StyleProp<ViewStyle>;
}

export const PopoverContent = ({
  children,
  side = 'bottom',
  sideOffset = 6,
  align = 'center',
  alignOffset = 0,
  avoidCollisions = true,
  size = 2,
  material,
  style,
}: PopoverContentProps) => {
  const { open, colors, radii, anchorPosition } = usePopover();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const contentRef = useRef<View>(null);
  const [contentSize, setContentSize] = useState({ width: 0, height: 0 });
  const [position, setPosition] = useState<{ top?: number; left?: number; actualSide?: PopoverSide }>({});
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const sizeStyles = useMemo(() => {
    switch (size) {
      case 1:
        return {
          padding: theme.space[3],
          minWidth: 160,
          maxWidth: Math.min(240, screenWidth - 24),
        };
      case 3:
        return {
          padding: theme.space[5],
          minWidth: 240,
          maxWidth: Math.min(360, screenWidth - 24),
        };
      case 2:
      default:
        return {
          padding: theme.space[4],
          minWidth: 200,
          maxWidth: Math.min(300, screenWidth - 24),
        };
    }
  }, [size, theme.space, screenWidth]);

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

  return (
    <TouchableWithoutFeedback>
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
    </TouchableWithoutFeedback>
  );
};

// ============================================================================
// Popover.Arrow - The arrow indicator
// ============================================================================

interface PopoverArrowProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export const PopoverArrow = ({ size = 10, style }: PopoverArrowProps) => {
  const { colors } = usePopover();
  const isDark = useThemeMode() === 'dark';

  return (
    <View
      pointerEvents="none"
      style={[
        {
          width: size,
          height: size,
          borderRadius: Math.max(2, Math.round(size * 0.25)),
          borderCurve: 'continuous',
          backgroundColor: isDark ? colors[2] : '#ffffff',
          borderLeftWidth: 1,
          borderTopWidth: 1,
          borderColor: isDark ? colors[5] : colors[4],
          transform: [{ rotate: '45deg' }],
        },
        style,
      ]}
    />
  );
};

// ============================================================================
// Popover.Title - Accessible title
// ============================================================================

interface PopoverTitleProps {
  children: ReactNode;
  style?: TextStyle;
}

export const PopoverTitle = ({ children, style }: PopoverTitleProps) => {
  const { colors } = usePopover();
  const theme = useTheme();

  return (
    <Text
      weight="semibold"
      style={[
        {
          color: colors[12],
          fontSize: theme.typography.fontSizes[3].fontSize,
          marginBottom: theme.space[1],
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
};

// ============================================================================
// Popover.Description - Accessible description
// ============================================================================

interface PopoverDescriptionProps {
  children: ReactNode;
  style?: TextStyle;
}

export const PopoverDescription = ({ children, style }: PopoverDescriptionProps) => {
  const { colors } = usePopover();
  const theme = useTheme();

  return (
    <Text
      style={[
        {
          color: colors[11],
          fontSize: theme.typography.fontSizes[2].fontSize,
          lineHeight: theme.typography.fontSizes[2].lineHeight,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
};

// ============================================================================
// Popover.Close - Close button
// ============================================================================

interface PopoverCloseProps {
  children?: ReactNode;
  ariaLabel?: string;
}

export const PopoverClose = ({
  children,
  ariaLabel = 'Close popover',
}: PopoverCloseProps) => {
  const { onOpenChange, colors, grayAlpha } = usePopover();

  return (
    <AnimatedPressable
      onPress={() => onOpenChange(false)}
      pressedScale={0.92}
      pressedOpacity={0.8}
      animationDuration={90}
      hapticFeedback={false}
      style={[styles.closeButton, { backgroundColor: grayAlpha[3] }]}
      accessibilityLabel={ariaLabel}
      accessibilityRole="button"
    >
      {children || <XIcon color={colors[11]} width={12} height={12} />}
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
  content: {},
  closeButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ============================================================================
// Export all Popover components
// ============================================================================

export const Popover = {
  Root: PopoverRoot,
  Trigger: PopoverTrigger,
  Portal: PopoverPortal,
  Overlay: PopoverOverlay,
  Content: PopoverContent,
  Arrow: PopoverArrow,
  Title: PopoverTitle,
  Description: PopoverDescription,
  Close: PopoverClose,
};

export type {
  PopoverRootProps,
  PopoverTriggerProps,
  PopoverPortalProps,
  PopoverOverlayProps,
  PopoverContentProps,
  PopoverArrowProps,
  PopoverTitleProps,
  PopoverDescriptionProps,
  PopoverCloseProps,
  PopoverSize,
};
