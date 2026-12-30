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
  Pressable,
  type StyleProp,
  type ViewStyle,
  TouchableWithoutFeedback,
  useWindowDimensions,
} from 'react-native';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useWebOverlayKeybindings } from '../../hooks/useWebOverlayKeybindings';
import { useOverlayPopInAnimation, useOverlayPresence } from '../../hooks/useOverlayPopInAnimation';
import { OverlayPortal } from './ModalOverlayHost';
import { Text } from '../typography';
import { getGrayAlpha } from '../../theme/color-helpers';
import { getShadow } from '../../theme/shadows';
import { triggerHaptic } from '../../utils/haptics';
import type { BaseColorScale, ColorScale, RadiusScale, RadiusSize } from '../../theme';
import {
  useAnchorPosition,
  calculatePopoverPosition,
  type AnchorPosition,
  type PopoverSide,
  type PopoverAlign,
} from '../../hooks/useAnchorPosition';

// ============================================================================
// Tooltip Context
// ============================================================================

interface TooltipContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  colors: ColorScale | BaseColorScale;
  grayAlpha: ReturnType<typeof getGrayAlpha>;
  radii: RadiusScale;
  delayDuration: number;
  longPressDuration: number;
  anchorRef: React.RefObject<View | null>;
  anchorPosition: AnchorPosition;
  measureAnchor: () => void;
}

const TooltipContext = createContext<TooltipContextValue | null>(null);

const useTooltip = () => {
  const context = useContext(TooltipContext);
  if (!context) {
    throw new Error('Tooltip components must be used within a Tooltip.Root');
  }
  return context;
};

// ============================================================================
// Tooltip.Root - Manages tooltip state and provides context
// ============================================================================

interface TooltipRootProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  delayDuration?: number;
  longPressDuration?: number;
}

const TooltipRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
  defaultOpen = false,
  delayDuration = 300,
  longPressDuration = 320,
}: TooltipRootProps) => {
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
  const isDark = mode === 'dark';
  const colors = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);
  const radii = theme.radii;
  const { anchorRef, anchorPosition, measureAnchor } = useAnchorPosition();

  useWebOverlayKeybindings(open, () => handleOpenChange(false));

  const contextValue = useMemo<TooltipContextValue>(
    () => ({
      open,
      onOpenChange: handleOpenChange,
      colors,
      grayAlpha,
      radii,
      delayDuration,
      longPressDuration,
      anchorRef,
      anchorPosition,
      measureAnchor,
    }),
    [open, handleOpenChange, colors, grayAlpha, radii, delayDuration, longPressDuration, anchorRef, anchorPosition, measureAnchor]
  );

  return <TooltipContext.Provider value={contextValue}>{children}</TooltipContext.Provider>;
};

// ============================================================================
// Tooltip.Trigger - Wraps the trigger element
// ============================================================================

interface TooltipTriggerProps {
  children: ReactNode;
  asChild?: boolean;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  onPress?: () => void;
}

const TooltipTrigger = ({
  children,
  asChild = true,
  onPointerEnter,
  onPointerLeave,
  onPress,
}: TooltipTriggerProps) => {
  const { onOpenChange, delayDuration, longPressDuration, measureAnchor, anchorRef } = useTooltip();
  const hapticsEnabled = useHaptics();
  const openTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePointerEnter = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }

    measureAnchor();

    openTimeoutRef.current = setTimeout(() => {
      onOpenChange(true);
    }, delayDuration);

    onPointerEnter?.();
  }, [delayDuration, onOpenChange, onPointerEnter, measureAnchor]);

  const handlePointerLeave = useCallback(() => {
    if (openTimeoutRef.current) {
      clearTimeout(openTimeoutRef.current);
      openTimeoutRef.current = null;
    }

    closeTimeoutRef.current = setTimeout(() => {
      onOpenChange(false);
    }, 100);

    onPointerLeave?.();
  }, [onOpenChange, onPointerLeave]);

  const handlePress = useCallback(() => {
    if (openTimeoutRef.current) {
      clearTimeout(openTimeoutRef.current);
      openTimeoutRef.current = null;
    }
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    onOpenChange(false);
    onPress?.();
  }, [onOpenChange, onPress]);

  const handleLongPress = useCallback(() => {
    measureAnchor();
    if (hapticsEnabled) {
      triggerHaptic('selection');
    }
    onOpenChange(true);
  }, [measureAnchor, hapticsEnabled, onOpenChange]);

  useEffect(() => {
    return () => {
      if (openTimeoutRef.current) clearTimeout(openTimeoutRef.current);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<any>;
    return React.cloneElement(child, {
      ref: anchorRef,
      onPointerEnter: (e: any) => {
        child.props?.onPointerEnter?.(e);
        handlePointerEnter();
      },
      onPointerLeave: (e: any) => {
        child.props?.onPointerLeave?.(e);
        handlePointerLeave();
      },
      onHoverIn: (e: any) => {
        child.props?.onHoverIn?.(e);
        handlePointerEnter();
      },
      onHoverOut: (e: any) => {
        child.props?.onHoverOut?.(e);
        handlePointerLeave();
      },
      onFocus: (e: any) => {
        child.props?.onFocus?.(e);
        handlePointerEnter();
      },
      onBlur: (e: any) => {
        child.props?.onBlur?.(e);
        handlePointerLeave();
      },
      onPress: (e: any) => {
        child.props?.onPress?.(e);
        handlePress();
      },
      onLongPress: (e: any) => {
        child.props?.onLongPress?.(e);
        handleLongPress();
      },
      delayLongPress: longPressDuration,
    });
  }

  return (
    <Pressable
      ref={anchorRef}
      android_ripple={null}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onHoverIn={handlePointerEnter}
      onHoverOut={handlePointerLeave}
      onFocus={handlePointerEnter}
      onBlur={handlePointerLeave}
      onPress={handlePress}
      onLongPress={handleLongPress}
      delayLongPress={longPressDuration}
    >
      {children}
    </Pressable>
  );
};

// ============================================================================
// Tooltip.Portal - Renders tooltip in OverlayPortal (works inside modals too)
// ============================================================================

interface TooltipPortalProps {
  children: ReactNode;
}

const TooltipPortal = ({ children }: TooltipPortalProps) => {
  const tooltipContext = useTooltip();
  const present = useOverlayPresence(tooltipContext.open);

  return (
    <OverlayPortal
      open={present}
      animationType="none"
      onRequestClose={() => tooltipContext.onOpenChange(false)}
      hardwareAccelerated={false}
    >
      <TooltipContext.Provider value={tooltipContext}>
        <TouchableWithoutFeedback onPress={() => tooltipContext.onOpenChange(false)}>
          <View style={styles.overlay}>{children}</View>
        </TouchableWithoutFeedback>
      </TooltipContext.Provider>
    </OverlayPortal>
  );
};

// ============================================================================
// Tooltip.Content - The tooltip content
// ============================================================================

export type TooltipSide = PopoverSide;
export type TooltipAlign = PopoverAlign;

interface TooltipContentProps {
  children: ReactNode;
  side?: TooltipSide;
  sideOffset?: number;
  align?: TooltipAlign;
  alignOffset?: number;
  style?: StyleProp<ViewStyle>;
  avoidCollisions?: boolean;
  radius?: RadiusSize;
}

const TooltipContent = ({
  children,
  side = 'top',
  sideOffset = 8,
  align = 'center',
  alignOffset = 0,
  style,
  avoidCollisions = true,
  radius,
}: TooltipContentProps) => {
  const { open, radii, anchorPosition } = useTooltip();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const contentRef = useRef<View>(null);
  const [contentSize, setContentSize] = useState({ width: 0, height: 0 });
  const [position, setPosition] = useState<{ top?: number; left?: number }>({});
  const [actualSide, setActualSide] = useState<TooltipSide>(side);

  // High-contrast inverse tooltip matching Radix Web (dark pill in light mode, crisp light pill in dark mode)
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const tooltipBackground = grayScale[12];
  const textColor = grayScale[1];

  const resolvedRadius = radius ? radii[radius] : Math.max(10, radii.medium);
  const useContinuousCurve = radius !== 'full' && radius !== 'none' && resolvedRadius > 0;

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
    setActualSide(calculatedPosition.actualSide);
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
    side: actualSide,
    align,
    initialScale: 0.84,
  });

  const shadow = getShadow(4, isDark);
  const arrowColor = tooltipBackground;
  const isPlainText = typeof children === 'string' || typeof children === 'number';

  return (
    <Animated.View
      ref={contentRef as any}
      pointerEvents={open ? 'auto' : 'none'}
      onLayout={handleLayout}
      style={[
        styles.content,
        {
          backgroundColor: tooltipBackground,
          borderRadius: resolvedRadius,
          ...(useContinuousCurve ? { borderCurve: 'continuous' as const } : null),
          paddingHorizontal: theme.space[3],
          paddingVertical: 7,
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
      {isPlainText ? (
        <Text
          weight="medium"
          style={{
            color: textColor,
            fontSize: theme.typography.fontSizes[1].fontSize,
            textAlign: 'center',
          }}
        >
          {children}
        </Text>
      ) : (
        children
      )}
      <View
        pointerEvents="none"
        style={[
          styles.arrow,
          { backgroundColor: arrowColor },
          actualSide === 'top' && styles.arrowBottom,
          actualSide === 'bottom' && styles.arrowTop,
          actualSide === 'left' && styles.arrowRight,
          actualSide === 'right' && styles.arrowLeft,
        ]}
      />
    </Animated.View>
  );
};

// ============================================================================
// Tooltip.Arrow - Optional standalone rounded arrow (for custom positioning)
// ============================================================================

interface TooltipArrowProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

const TooltipArrow = ({ size = 10, style }: TooltipArrowProps) => {
  const theme = useTheme();
  const isDark = useThemeMode() === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const arrowColor = grayScale[12];

  return (
    <View
      pointerEvents="none"
      style={[
        {
          width: size,
          height: size,
          borderRadius: Math.max(2, Math.round(size * 0.25)),
          borderCurve: 'continuous',
          backgroundColor: arrowColor,
          transform: [{ rotate: '45deg' }],
        },
        style,
      ]}
    />
  );
};

// ============================================================================
// Simple Tooltip - Convenience component
// ============================================================================

interface SimpleTooltipProps {
  children: ReactNode;
  content: ReactNode;
  side?: TooltipSide;
  sideOffset?: number;
  align?: TooltipAlign;
  alignOffset?: number;
  delayDuration?: number;
  longPressDuration?: number;
  avoidCollisions?: boolean;
  radius?: RadiusSize;
}

const Tooltip = ({
  children,
  content,
  side = 'top',
  sideOffset = 8,
  align = 'center',
  alignOffset = 0,
  delayDuration = 300,
  longPressDuration = 320,
  avoidCollisions = true,
  radius,
}: SimpleTooltipProps) => {
  return (
    <TooltipRoot delayDuration={delayDuration} longPressDuration={longPressDuration}>
      <TooltipTrigger>{children}</TooltipTrigger>
      <TooltipPortal>
        <TooltipContent
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          avoidCollisions={avoidCollisions}
          radius={radius}
        >
          {content}
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    minWidth: 72,
    maxWidth: 280,
  },
  arrow: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 2.5,
    borderCurve: 'continuous',
    transform: [{ rotate: '45deg' }],
    zIndex: -1,
  },
  arrowTop: {
    top: -4.5,
    left: '50%',
    marginLeft: -5,
  },
  arrowBottom: {
    bottom: -4.5,
    left: '50%',
    marginLeft: -5,
  },
  arrowLeft: {
    left: -4.5,
    top: '50%',
    marginTop: -5,
  },
  arrowRight: {
    right: -4.5,
    top: '50%',
    marginTop: -5,
  },
});

// ============================================================================
// Export all Tooltip components
// ============================================================================

const TooltipCompound = {
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Portal: TooltipPortal,
  Content: TooltipContent,
  Arrow: TooltipArrow,
};

const TooltipExport = Object.assign(Tooltip, TooltipCompound);

export { TooltipExport as Tooltip };

export type {
  TooltipRootProps,
  TooltipTriggerProps,
  TooltipPortalProps,
  TooltipContentProps,
  TooltipArrowProps,
  SimpleTooltipProps,
};
