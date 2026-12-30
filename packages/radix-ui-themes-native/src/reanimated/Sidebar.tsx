import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import {
  Modal,
  TouchableWithoutFeedback,
  View,
  StyleSheet,
  Platform,
  StatusBar,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import AnimatedPressable from '../components/primitives/AnimatedPressable';
import { PrimitiveText } from '../components/primitives';
import { ModalOverlayHost } from '../components/overlays/ModalOverlayHost';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../components/primitives/SurfaceBackdrop';
import { useTheme, useThemeMode, useHaptics } from '../hooks/useTheme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useWebOverlayKeybindings } from '../hooks/useWebOverlayKeybindings';
import { getAccentAlpha, getAccentColor, getGrayAlpha } from '../theme/color-helpers';
import { resolveFontForWeight } from '../theme/typography';
import type { BaseColorScale, ColorScale, RadiusScale } from '../theme';
import { getShadow } from '../theme/shadows';
import { triggerHaptic } from '../utils/haptics';
import {
  mainShiftFor,
  pageScaleFor,
  contentScaleFor,
  sidebarBaseLeft,
  type SidePosition,
  type SidebarVariant,
  type SidebarRootProps,
  type SidebarSafeAreaInsets,
  type SidebarTriggerProps,
  type SidebarPortalProps,
  type SidebarOverlayProps,
  type SidebarContentProps,
  type SidebarHeaderProps,
  type SidebarLabelProps,
  type SidebarItemProps,
  type SidebarSeparatorProps,
  type SidebarFooterProps,
  type SidebarBackdropProps,
  type SidebarContainerProps,
  type SidebarMainProps,
} from '../components/overlays/Sidebar';

const DEFAULT_ANIMATION_DURATION = 280;
const SWIPE_OPEN_FRACTION = 0.25;
const REVEAL_DIM_OPACITY = 0.32;

interface ReanimatedSidebarContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: SidePosition;
  variant: SidebarVariant;
  width: number;
  screenWidth: number;
  colors: ColorScale | BaseColorScale;
  grayAlpha: ReturnType<typeof getGrayAlpha>;
  radii: RadiusScale;
  globalHaptics: boolean;
  /** 0 = closed, 1 = fully open */
  progress: SharedValue<number>;
  modalVisible: boolean;
  safeAreaInsets?: SidebarSafeAreaInsets;
  panGesture: ReturnType<typeof Gesture.Pan>;
}

const SidebarContext = createContext<ReanimatedSidebarContextValue | null>(null);

const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('Sidebar components must be used within a Sidebar.Root');
  }
  return context;
};

/**
 * UI-thread Reanimated + Gesture Handler Sidebar.Root.
 * Drop-in replacement for `Sidebar` from `radix-native-ui` with 120Hz
 * UI-thread swipe-to-open/close and lockstep drawer/page/dim transforms across
 * all 4 variants (`overlay`, `push`, `under`, `reveal`).
 */
export const SidebarRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
  side = 'left',
  variant = 'overlay',
  width = 280,
  animationDuration = DEFAULT_ANIMATION_DURATION,
  safeAreaInsets,
}: SidebarRootProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const [modalVisible, setModalVisible] = useState(open);

  const { width: screenWidth } = useWindowDimensions();
  const theme = useTheme();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const reducedMotion = useReducedMotion();
  const colors = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);
  const radii = theme.radii;

  const progress = useSharedValue(open ? 1 : 0);
  const dragStartProgress = useSharedValue(open ? 1 : 0);

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(newOpen);
      }
      onOpenChange?.(newOpen);
    },
    [controlledOpen, onOpenChange]
  );

  const triggerSelectionHaptic = useCallback(() => {
    if (globalHaptics) {
      triggerHaptic('selection');
    }
  }, [globalHaptics]);

  const unmountModal = useCallback(() => {
    setModalVisible(false);
  }, []);

  const mountModal = useCallback(() => {
    if (variant === 'overlay') {
      setModalVisible(true);
    }
  }, [variant]);

  useEffect(() => {
    if (open) {
      if (variant === 'overlay') {
        setModalVisible(true);
      }
      if (reducedMotion) {
        progress.value = 1;
      } else {
        const frame = requestAnimationFrame(() => {
          progress.value = withSpring(1, { damping: 28, stiffness: 280, mass: 0.9 });
        });
        return () => cancelAnimationFrame(frame);
      }
      return;
    }

    if (reducedMotion) {
      progress.value = 0;
      if (variant === 'overlay') setModalVisible(false);
    } else {
      progress.value = withTiming(0, { duration: Math.min(animationDuration, 240) }, (finished) => {
        if (finished && variant === 'overlay') {
          runOnJS(unmountModal)();
        }
      });
    }
  }, [open, variant, animationDuration, reducedMotion, progress, unmountModal]);

  useWebOverlayKeybindings(open, () => handleOpenChange(false));

  const isLeft = side === 'left';

  const panGesture = useMemo(() => {
    return Gesture.Pan()
      .activeOffsetX([-12, 12])
      .failOffsetY([-12, 12])
      .onStart(() => {
        dragStartProgress.value = progress.value;
        if (variant === 'overlay') {
          runOnJS(mountModal)();
        }
      })
      .onUpdate((e) => {
        if (width <= 0) return;
        const delta = isLeft ? e.translationX / width : -e.translationX / width;
        progress.value = Math.min(1, Math.max(0, dragStartProgress.value + delta));
      })
      .onEnd((e) => {
        if (width <= 0) return;
        const vxNorm = isLeft ? e.velocityX / width : -e.velocityX / width;
        const projected = progress.value + vxNorm * 0.12;
        const targetOpen = projected >= SWIPE_OPEN_FRACTION;
        const target = targetOpen ? 1 : 0;

        if (targetOpen !== open) {
          runOnJS(triggerSelectionHaptic)();
        }

        if (reducedMotion) {
          progress.value = target;
          if (!targetOpen && variant === 'overlay') {
            runOnJS(unmountModal)();
          }
        } else {
          progress.value = withSpring(
            target,
            { damping: 24, stiffness: 260, mass: 0.9, velocity: vxNorm },
            (finished) => {
              if (finished && !targetOpen && variant === 'overlay') {
                runOnJS(unmountModal)();
              }
            }
          );
        }

        runOnJS(handleOpenChange)(targetOpen);
      });
  }, [
    isLeft,
    width,
    variant,
    open,
    reducedMotion,
    progress,
    dragStartProgress,
    mountModal,
    unmountModal,
    handleOpenChange,
    triggerSelectionHaptic,
  ]);

  const contextValue = useMemo<ReanimatedSidebarContextValue>(
    () => ({
      open,
      onOpenChange: handleOpenChange,
      side,
      variant,
      width,
      screenWidth,
      colors,
      grayAlpha,
      radii,
      globalHaptics,
      progress,
      modalVisible,
      safeAreaInsets,
      panGesture,
    }),
    [
      open,
      handleOpenChange,
      side,
      variant,
      width,
      screenWidth,
      colors,
      grayAlpha,
      radii,
      globalHaptics,
      progress,
      modalVisible,
      safeAreaInsets,
      panGesture,
    ]
  );

  const body =
    variant === 'overlay' ? (
      <GestureDetector gesture={panGesture}>
        <View style={styles.gestureRoot}>{children}</View>
      </GestureDetector>
    ) : (
      children
    );

  return <SidebarContext.Provider value={contextValue}>{body}</SidebarContext.Provider>;
};

export const SidebarTrigger = ({
  children,
  asChild = true,
  hapticFeedback = true,
}: SidebarTriggerProps) => {
  const { open, onOpenChange, globalHaptics } = useSidebar();

  const handlePress = () => {
    onOpenChange(!open);
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('press');
    }
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onPress: (e: any) => {
        (children as any).props?.onPress?.(e);
        handlePress();
      },
    });
  }

  return (
    <AnimatedPressable
      onPress={handlePress}
      pressedScale={0.98}
      pressedOpacity={0.95}
      hapticFeedback={false}
    >
      {children}
    </AnimatedPressable>
  );
};

export const SidebarPortal = ({ children }: SidebarPortalProps) => {
  const { modalVisible, variant, onOpenChange } = useSidebar();

  if (variant !== 'overlay') {
    return <>{children}</>;
  }

  return (
    <Modal
      transparent
      visible={modalVisible}
      animationType="none"
      statusBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={() => onOpenChange(false)}
    >
      <GestureHandlerRootView style={styles.modalRoot}>
        <ModalOverlayHost active={modalVisible}>{children}</ModalOverlayHost>
      </GestureHandlerRootView>
    </Modal>
  );
};

export const SidebarOverlay = ({ style, hapticFeedback = true }: SidebarOverlayProps) => {
  const { onOpenChange, variant, globalHaptics, progress } = useSidebar();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const overlayAnimatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  if (variant !== 'overlay') {
    return null;
  }

  const overlayColor = isDark ? 'rgba(0, 0, 0, 0.62)' : 'rgba(0, 0, 0, 0.42)';

  const handlePress = () => {
    onOpenChange(false);
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('selection');
    }
  };

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <Animated.View
        style={[styles.overlay, { backgroundColor: overlayColor }, overlayAnimatedStyle, style]}
      />
    </TouchableWithoutFeedback>
  );
};

export const SidebarContent = ({ children, style, material }: SidebarContentProps) => {
  const {
    side,
    variant,
    width,
    screenWidth,
    radii,
    progress,
    panGesture,
    safeAreaInsets,
  } = useSidebar();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const shadow = getShadow(6, isDark);
  const resolvedMaterial = useResolvedSurfaceMaterial(material);
  const isTranslucent = resolvedMaterial !== 'solid';
  const backgroundColor = isTranslucent
    ? 'transparent'
    : isDark
      ? theme.colors.gray.dark[2]
      : '#ffffff';
  const hairlineBorderColor = isDark ? theme.colors.gray.dark[5] : theme.colors.gray[4];

  const drawerRadius = Math.max(20, radii.large);
  const edgeGeometry: ViewStyle =
    side === 'left'
      ? {
          borderTopRightRadius: drawerRadius,
          borderBottomRightRadius: drawerRadius,
          borderCurve: 'continuous',
          borderRightWidth: StyleSheet.hairlineWidth,
          borderRightColor: hairlineBorderColor,
        }
      : {
          borderTopLeftRadius: drawerRadius,
          borderBottomLeftRadius: drawerRadius,
          borderCurve: 'continuous',
          borderLeftWidth: StyleSheet.hairlineWidth,
          borderLeftColor: hairlineBorderColor,
        };

  const defaultTopInset =
    Platform.OS === 'ios' ? 54 : Platform.OS === 'android' ? (StatusBar.currentHeight ?? 24) : 0;
  const defaultBottomInset = Platform.OS === 'ios' ? 34 : Platform.OS === 'android' ? 16 : 0;
  const overlayInsets: ViewStyle | undefined =
    variant === 'overlay'
      ? {
          paddingTop: safeAreaInsets?.top ?? defaultTopInset,
          paddingBottom: safeAreaInsets?.bottom ?? defaultBottomInset,
        }
      : undefined;

  const isInline = variant !== 'overlay';
  const isStaticDrawer = variant === 'under' || variant === 'reveal';
  const closedScale = contentScaleFor(variant);
  const isLeft = side === 'left';

  const drawerAnimatedStyle = useAnimatedStyle(() => {
    const tx = isStaticDrawer
      ? 0
      : isLeft
        ? (progress.value - 1) * width
        : (1 - progress.value) * width;
    const sc = closedScale + (1 - closedScale) * progress.value;
    return {
      transform: [{ translateX: tx }, { scale: sc }],
    };
  }, [isStaticDrawer, isLeft, width, closedScale]);

  const drawer = (
    <Animated.View
      style={[
        styles.content,
        {
          backgroundColor,
          width,
          left: sidebarBaseLeft(variant, side, width, screenWidth),
          zIndex: isStaticDrawer ? 1 : 3,
          ...(isInline ? { elevation: isStaticDrawer ? 1 : 3 } : null),
          ...edgeGeometry,
          ...(overlayInsets || {}),
          ...(shadow || {}),
        },
        drawerAnimatedStyle,
        style,
      ]}
    >
      <SurfaceBackdrop
        material={material}
        borderTopRightRadius={side === 'left' ? drawerRadius : 0}
        borderBottomRightRadius={side === 'left' ? drawerRadius : 0}
        borderTopLeftRadius={side === 'right' ? drawerRadius : 0}
        borderBottomLeftRadius={side === 'right' ? drawerRadius : 0}
      />
      {children}
    </Animated.View>
  );

  if (variant === 'overlay') {
    return <GestureDetector gesture={panGesture}>{drawer}</GestureDetector>;
  }

  return drawer;
};

export const SidebarHeader = ({ children, style }: SidebarHeaderProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const borderColor = isDark ? theme.colors.gray.dark[5] : theme.colors.gray[4];

  return (
    <View
      style={[
        styles.header,
        {
          paddingHorizontal: theme.space[4],
          paddingTop: theme.space[3],
          paddingBottom: theme.space[3],
          marginBottom: theme.space[2],
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: borderColor,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export const SidebarLabel = ({ children, style }: SidebarLabelProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const grayScale = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const resolvedFont = resolveFontForWeight(
    theme.typography.fonts.body,
    'semibold',
    theme.typography.fontWeights
  );

  return (
    <View
      style={[
        {
          paddingHorizontal: theme.space[4],
          paddingTop: theme.space[3],
          paddingBottom: theme.space[1],
        },
        style,
      ]}
    >
      {typeof children === 'string' || typeof children === 'number' ? (
        <PrimitiveText
          style={{
            fontSize: 11,
            letterSpacing: 0.6,
            textTransform: 'uppercase',
            color: grayScale[10],
            ...resolvedFont,
          }}
        >
          {children}
        </PrimitiveText>
      ) : (
        children
      )}
    </View>
  );
};

export const SidebarItem = ({
  children,
  onPress,
  style,
  hapticFeedback = true,
  active = false,
  icon,
  trailing,
  disabled = false,
  closeOnPress = true,
}: SidebarItemProps) => {
  const { onOpenChange, globalHaptics, radii } = useSidebar();
  const theme = useTheme();
  const mode = useThemeMode();
  const grayScale = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;
  const accentScale = getAccentColor(theme, mode);
  const accentAlpha = getAccentAlpha(theme, mode);

  const handlePress = () => {
    if (disabled) return;
    onPress?.();
    if (closeOnPress) {
      onOpenChange(false);
    }
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('selection');
    }
  };

  const iconTint = active ? accentScale[11] : grayScale[10];
  const renderedIcon =
    icon && React.isValidElement(icon)
      ? React.cloneElement(icon as React.ReactElement<any>, {
          color: (icon as React.ReactElement<any>).props?.color ?? iconTint,
          size: (icon as React.ReactElement<any>).props?.size ?? 18,
        })
      : icon;

  const resolvedFont = resolveFontForWeight(
    theme.typography.fonts.body,
    active ? 'semibold' : 'medium',
    theme.typography.fontWeights
  );

  return (
    <AnimatedPressable
      onPress={handlePress}
      disabled={disabled}
      pressedScale={0.98}
      pressedOpacity={0.85}
      animationDuration={100}
      hapticFeedback={false}
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      style={[
        styles.item,
        {
          marginHorizontal: theme.space[2],
          marginVertical: 2,
          paddingHorizontal: theme.space[3],
          paddingVertical: 10,
          minHeight: 42,
          borderRadius: radii.medium,
          borderCurve: 'continuous',
          backgroundColor: active ? accentAlpha[3] : 'transparent',
          gap: theme.space[3],
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      {renderedIcon ? <View style={styles.itemIcon}>{renderedIcon}</View> : null}
      <View style={styles.itemContent}>
        {typeof children === 'string' || typeof children === 'number' ? (
          <PrimitiveText
            numberOfLines={1}
            style={{
              fontSize: 15,
              color: active ? accentScale[11] : grayScale[12],
              ...resolvedFont,
            }}
          >
            {children}
          </PrimitiveText>
        ) : (
          children
        )}
      </View>
      {trailing ? <View style={styles.itemTrailing}>{trailing}</View> : null}
    </AnimatedPressable>
  );
};

export const SidebarSeparator = ({ style }: SidebarSeparatorProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const borderColor = isDark ? theme.colors.gray.dark[5] : theme.colors.gray[4];

  return (
    <View
      style={[
        styles.separator,
        {
          marginHorizontal: theme.space[3],
          marginVertical: theme.space[2],
          backgroundColor: borderColor,
        },
        style,
      ]}
    />
  );
};

export const SidebarFooter = ({ children, style }: SidebarFooterProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const borderColor = isDark ? theme.colors.gray.dark[5] : theme.colors.gray[4];

  return (
    <View
      style={[
        styles.footer,
        {
          paddingHorizontal: theme.space[4],
          paddingTop: theme.space[3],
          paddingBottom: theme.space[2],
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: borderColor,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export const SidebarBackdrop = ({ style, hapticFeedback = true }: SidebarBackdropProps) => {
  const { open, onOpenChange, variant, globalHaptics, progress } = useSidebar();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  if (variant !== 'push') {
    return null;
  }

  const overlayColor = isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.2)';

  const handlePress = () => {
    onOpenChange(false);
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('selection');
    }
  };

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        style={[
          styles.backdrop,
          { backgroundColor: overlayColor, zIndex: 2 },
          backdropAnimatedStyle,
          style,
        ]}
      />
    </TouchableWithoutFeedback>
  );
};

export const SidebarContainer = ({ children }: SidebarContainerProps) => {
  const { variant, panGesture } = useSidebar();

  if (variant === 'overlay') {
    return <>{children}</>;
  }

  const childArray = React.Children.toArray(children);
  let contentChild: React.ReactNode | null = null;
  let mainChild: React.ReactNode | null = null;
  let backdropChild: React.ReactNode | null = null;
  const others: React.ReactNode[] = [];

  childArray.forEach((child) => {
    if (React.isValidElement(child) && child.type === SidebarContent) {
      contentChild = child;
    } else if (React.isValidElement(child) && child.type === SidebarMain) {
      mainChild = child;
    } else if (React.isValidElement(child) && child.type === SidebarBackdrop) {
      backdropChild = child;
    } else {
      others.push(child);
    }
  });

  const drawerBeneath = variant === 'under' || variant === 'reveal';

  return (
    <GestureDetector gesture={panGesture}>
      <View style={styles.container}>
        {others}
        {drawerBeneath && contentChild}
        {mainChild}
        {backdropChild}
        {!drawerBeneath && contentChild}
      </View>
    </GestureDetector>
  );
};

export const SidebarMain = ({ children, style }: SidebarMainProps) => {
  const { variant, side, width, open, onOpenChange, progress, globalHaptics } = useSidebar();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const shiftTarget = mainShiftFor(variant, side, width);
  const scaleTarget = pageScaleFor(variant);

  const mainAnimatedStyle = useAnimatedStyle(() => {
    const tx = shiftTarget * progress.value;
    const sc = 1 + (scaleTarget - 1) * progress.value;
    return {
      transform: [{ translateX: tx }, { scale: sc }],
    };
  }, [shiftTarget, scaleTarget]);

  const scrimAnimatedStyle = useAnimatedStyle(() => ({
    opacity: REVEAL_DIM_OPACITY * progress.value,
  }));

  if (variant === 'overlay') {
    return <>{children}</>;
  }

  const backgroundColor = isDark ? theme.colors.gray.dark[1] : theme.colors.gray[1];

  const handleDimPress = () => {
    onOpenChange(false);
    if (globalHaptics) {
      triggerHaptic('press');
    }
  };

  return (
    <Animated.View
      style={[
        styles.mainInline,
        {
          backgroundColor,
          zIndex: variant === 'under' || variant === 'reveal' ? 2 : 0,
          elevation: variant === 'under' || variant === 'reveal' ? 2 : 0,
        },
        mainAnimatedStyle,
        style,
      ]}
    >
      {children}
      {variant === 'reveal' && (
        <TouchableWithoutFeedback onPress={handleDimPress}>
          <Animated.View
            pointerEvents={open ? 'auto' : 'none'}
            style={[
              StyleSheet.absoluteFillObject as ViewStyle,
              { backgroundColor: '#000000' },
              scrimAnimatedStyle,
            ]}
          />
        </TouchableWithoutFeedback>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
  },
  container: {
    position: 'relative',
    flex: 1,
    overflow: 'hidden',
  },
  gestureRoot: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    zIndex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
  },
  content: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    zIndex: 2,
    flexDirection: 'column',
  },
  header: {},
  item: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemIcon: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
    minWidth: 0,
  },
  itemTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
  },
  footer: {
    marginTop: 'auto',
  },
  mainInline: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});

export const Sidebar = {
  Root: SidebarRoot,
  Trigger: SidebarTrigger,
  Portal: SidebarPortal,
  Overlay: SidebarOverlay,
  Content: SidebarContent,
  Header: SidebarHeader,
  Label: SidebarLabel,
  Item: SidebarItem,
  Separator: SidebarSeparator,
  Footer: SidebarFooter,
  Main: SidebarMain,
  Backdrop: SidebarBackdrop,
  Container: SidebarContainer,
};

export type {
  SidePosition,
  SidebarVariant,
  SidebarRootProps,
  SidebarSafeAreaInsets,
  SidebarTriggerProps,
  SidebarPortalProps,
  SidebarOverlayProps,
  SidebarContentProps,
  SidebarHeaderProps,
  SidebarLabelProps,
  SidebarItemProps,
  SidebarSeparatorProps,
  SidebarFooterProps,
  SidebarMainProps,
  SidebarBackdropProps,
  SidebarContainerProps,
};
