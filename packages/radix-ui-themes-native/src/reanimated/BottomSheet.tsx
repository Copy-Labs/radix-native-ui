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
  Modal,
  TouchableWithoutFeedback,
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
  StatusBar,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
  type ScrollViewProps,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import AnimatedPressable from '../components/primitives/AnimatedPressable';
import { useTheme, useThemeMode, useHaptics } from '../hooks/useTheme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useWebOverlayKeybindings } from '../hooks/useWebOverlayKeybindings';
import { Text } from '../components/typography/Text';
import { Heading } from '../components/typography/Heading';
import { Button } from '../components/forms/Button';
import { getGrayAlpha } from '../theme/color-helpers';
import type { BaseColorScale, ColorScale, RadiusScale, SpaceScale } from '../theme';
import { getShadow } from '../theme/shadows';
import { triggerHaptic } from '../utils/haptics';
import { ModalOverlayHost } from '../components/overlays/ModalOverlayHost';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../components/primitives/SurfaceBackdrop';
import {
  parseSnapPoint,
  sheetTopPadding,
  useKeyboardHeight,
  type SnapPoint,
  type BottomSheetRootProps,
  type BottomSheetSafeAreaInsets,
  type BottomSheetTriggerProps,
  type BottomSheetPortalProps,
  type BottomSheetOverlayProps,
  type BottomSheetContentProps,
  type BottomSheetHandleProps,
  type BottomSheetTitleProps,
  type BottomSheetDescriptionProps,
  type BottomSheetFooterProps,
  type BottomSheetCloseProps,
  type BottomSheetActionProps,
} from '../components/overlays/BottomSheet';

const ANIMATION_DURATION = 260;

const getSizeStyles = (size: 1 | 2 | 3 | 4, space: SpaceScale, radii: RadiusScale) => {
  const sizeConfig = {
    1: { paddingHorizontal: space[3], paddingVertical: space[3], radius: radii.small },
    2: { paddingHorizontal: space[4], paddingVertical: space[4], radius: radii.medium },
    3: { paddingHorizontal: space[5], paddingVertical: space[5], radius: radii.medium },
    4: { paddingHorizontal: space[6], paddingVertical: space[6], radius: radii.large },
  };
  return sizeConfig[size];
};

interface ReanimatedBottomSheetContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  colors: ColorScale | BaseColorScale;
  grayAlpha: ReturnType<typeof getGrayAlpha>;
  radii: RadiusScale;
  snapPoints: SnapPoint[];
  currentSnapIndex: number;
  onSnapChange: (index: number) => void;
  translateY: SharedValue<number>;
  snapOffsets: number[];
  maxSnapHeight: number;
  screenHeight: number;
  panGesture: ReturnType<typeof Gesture.Pan>;
  scrollAtTop: SharedValue<boolean>;
  requestClose: () => void;
  safeAreaInsets?: BottomSheetSafeAreaInsets;
  isDynamic: boolean;
  maxDynamicHeightPx: number;
  reportContentHeight: (height: number) => void;
  keyboardHeight: number;
}

const BottomSheetContext = createContext<ReanimatedBottomSheetContextValue | null>(null);

const useBottomSheet = () => {
  const context = useContext(BottomSheetContext);
  if (!context) {
    throw new Error('BottomSheet components must be used within a BottomSheet.Root');
  }
  return context;
};

/**
 * UI-thread Reanimated + Gesture Handler BottomSheet.Root.
 * Drop-in replacement for `BottomSheet` from `radix-native-ui` with 120Hz
 * finger-tracking, release velocity handoff, rubber-banding, and live
 * backdrop opacity interpolation.
 */
export const BottomSheetRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
  snapPoints = ['50%', '90%'],
  defaultSnapPoint = 0,
  dynamicSizing = false,
  maxDynamicHeight = '85%',
  keyboardBehavior = 'extend',
  onSnapPointChange,
  safeAreaInsets,
}: BottomSheetRootProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const [currentSnapIndex, setCurrentSnapIndex] = useState(defaultSnapPoint);
  const [measuredContentHeight, setMeasuredContentHeight] = useState(0);

  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const { height: screenHeight } = useWindowDimensions();
  const keyboardHeight = useKeyboardHeight(open && keyboardBehavior !== 'none');

  const theme = useTheme();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const reducedMotion = useReducedMotion();
  const isDark = mode === 'dark';
  const colors = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);
  const radii = theme.radii;

  const isDynamic = dynamicSizing || snapPoints.includes('auto');
  const effectiveSnapPoints = useMemo<SnapPoint[]>(
    () => (dynamicSizing && !snapPoints.includes('auto') ? ['auto'] : snapPoints),
    [dynamicSizing, snapPoints]
  );

  const maxDynamicHeightPx = useMemo(
    () => parseSnapPoint(maxDynamicHeight === 'auto' ? '85%' : maxDynamicHeight, screenHeight),
    [maxDynamicHeight, screenHeight]
  );

  const reportContentHeight = useCallback((height: number) => {
    if (height > 0) {
      setMeasuredContentHeight((prev) => (Math.abs(prev - height) < 1 ? prev : Math.ceil(height)));
    }
  }, []);

  const snapHeights = useMemo(
    () =>
      effectiveSnapPoints.map((sp) =>
        parseSnapPoint(sp, screenHeight, measuredContentHeight, maxDynamicHeightPx)
      ),
    [effectiveSnapPoints, screenHeight, measuredContentHeight, maxDynamicHeightPx]
  );

  const maxSnapHeight = useMemo(
    () => (snapHeights.length ? Math.max(...snapHeights) : 0),
    [snapHeights]
  );

  // Resting translateY for each snap point (0 = fully extended, maxSnapHeight = hidden)
  const snapOffsets = useMemo(
    () => snapHeights.map((h) => Math.max(0, maxSnapHeight - h)),
    [snapHeights, maxSnapHeight]
  );

  const translateY = useSharedValue(maxSnapHeight);
  const dragStartY = useSharedValue(0);
  const scrollAtTop = useSharedValue(true);

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(newOpen);
      }
      onOpenChange?.(newOpen);
    },
    [controlledOpen, onOpenChange]
  );

  const handleSnapChange = useCallback(
    (index: number) => {
      setCurrentSnapIndex(index);
      onSnapPointChange?.(index);
    },
    [onSnapPointChange]
  );

  const triggerSelectionHaptic = useCallback(() => {
    if (globalHaptics) {
      triggerHaptic('selection');
    }
  }, [globalHaptics]);

  const animateToSnapPoint = useCallback(
    (index: number, velocity: number = 0) => {
      const target = snapOffsets[index] ?? 0;
      handleSnapChange(index);
      if (reducedMotion) {
        translateY.value = target;
      } else {
        translateY.value = withSpring(target, {
          damping: 24,
          stiffness: 260,
          mass: 0.9,
          velocity,
        });
      }
    },
    [snapOffsets, handleSnapChange, reducedMotion, translateY]
  );

  const finishClose = useCallback(() => {
    handleOpenChange(false);
  }, [handleOpenChange]);

  const animateClose = useCallback(() => {
    if (reducedMotion) {
      translateY.value = maxSnapHeight;
      finishClose();
      return;
    }
    translateY.value = withTiming(
      maxSnapHeight,
      { duration: ANIMATION_DURATION },
      (finished) => {
        if (finished) {
          runOnJS(finishClose)();
        }
      }
    );
  }, [reducedMotion, translateY, maxSnapHeight, finishClose]);

  const hasAnimatedOpenRef = useRef(false);

  useEffect(() => {
    if (!open) {
      hasAnimatedOpenRef.current = false;
      translateY.value = maxSnapHeight || screenHeight;
      return;
    }

    if (isDynamic && measuredContentHeight === 0) {
      // Hold off-screen until the Modal content's first onLayout reports its height
      translateY.value = screenHeight;
      return;
    }

    if (!hasAnimatedOpenRef.current) {
      hasAnimatedOpenRef.current = true;
      const initialSnap = Math.min(defaultSnapPoint, Math.max(0, snapOffsets.length - 1));
      translateY.value = maxSnapHeight;
      const frame = requestAnimationFrame(() => {
        animateToSnapPoint(initialSnap);
      });
      return () => cancelAnimationFrame(frame);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isDynamic, measuredContentHeight]);

  useWebOverlayKeybindings(open, animateClose);

  const panGesture = useMemo(() => {
    const offsets = snapOffsets;
    const dismissThreshold = maxSnapHeight * 0.72;

    return Gesture.Pan()
      .onStart(() => {
        dragStartY.value = translateY.value;
      })
      .onUpdate((e) => {
        // Inside a scrollable region, only steal downward drags while scrolled to top
        if (!scrollAtTop.value && e.translationY > 0) return;
        const raw = dragStartY.value + e.translationY;
        if (raw < 0) {
          // Subtle iOS-style rubber-band resistance above tallest snap
          translateY.value = raw * 0.22;
        } else {
          translateY.value = Math.min(maxSnapHeight, raw);
        }
      })
      .onEnd((e) => {
        const projected = translateY.value + e.velocityY * 0.12;
        if (projected > dismissThreshold || e.velocityY > 1100) {
          runOnJS(triggerSelectionHaptic)();
          if (reducedMotion) {
            translateY.value = maxSnapHeight;
            runOnJS(finishClose)();
          } else {
            translateY.value = withTiming(
              maxSnapHeight,
              { duration: 220 },
              (finished) => {
                if (finished) {
                  runOnJS(finishClose)();
                }
              }
            );
          }
          return;
        }

        // Snap to nearest offset with velocity handoff
        let nearestIdx = 0;
        let minDist = Math.abs(projected - (offsets[0] ?? 0));
        for (let i = 1; i < offsets.length; i++) {
          const dist = Math.abs(projected - offsets[i]);
          if (dist < minDist) {
            minDist = dist;
            nearestIdx = i;
          }
        }
        const target = offsets[nearestIdx] ?? 0;
        if (reducedMotion) {
          translateY.value = target;
        } else {
          translateY.value = withSpring(target, {
            damping: 24,
            stiffness: 260,
            mass: 0.9,
            velocity: e.velocityY,
          });
        }
        runOnJS(handleSnapChange)(nearestIdx);
      });
  }, [
    snapOffsets,
    maxSnapHeight,
    dragStartY,
    translateY,
    scrollAtTop,
    reducedMotion,
    finishClose,
    handleSnapChange,
    triggerSelectionHaptic,
  ]);

  const contextValue = useMemo<ReanimatedBottomSheetContextValue>(
    () => ({
      open,
      onOpenChange: handleOpenChange,
      colors,
      grayAlpha,
      radii,
      snapPoints,
      currentSnapIndex,
      onSnapChange: handleSnapChange,
      translateY,
      snapOffsets,
      maxSnapHeight,
      screenHeight,
      panGesture,
      scrollAtTop,
      requestClose: animateClose,
      safeAreaInsets,
      isDynamic,
      maxDynamicHeightPx,
      reportContentHeight,
      keyboardHeight,
    }),
    [
      open,
      handleOpenChange,
      colors,
      grayAlpha,
      radii,
      snapPoints,
      currentSnapIndex,
      handleSnapChange,
      translateY,
      snapOffsets,
      maxSnapHeight,
      screenHeight,
      panGesture,
      scrollAtTop,
      animateClose,
      safeAreaInsets,
      isDynamic,
      maxDynamicHeightPx,
      reportContentHeight,
      keyboardHeight,
    ]
  );

  return <BottomSheetContext.Provider value={contextValue}>{children}</BottomSheetContext.Provider>;
};

export const BottomSheetTrigger = ({
  children,
  asChild = true,
  hapticFeedback = true,
}: BottomSheetTriggerProps) => {
  const { onOpenChange } = useBottomSheet();
  const globalHaptics = useHaptics();

  const handlePress = () => {
    onOpenChange(true);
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

export const BottomSheetPortal = ({ children }: BottomSheetPortalProps) => {
  const { open, requestClose } = useBottomSheet();

  return (
    <Modal
      transparent
      visible={open}
      animationType="none"
      statusBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={requestClose}
    >
      <GestureHandlerRootView style={styles.modalRoot}>
        <ModalOverlayHost active={open}>{children}</ModalOverlayHost>
      </GestureHandlerRootView>
    </Modal>
  );
};

export const BottomSheetOverlay = ({
  style,
  hapticFeedback = true,
}: BottomSheetOverlayProps) => {
  const { requestClose, translateY, maxSnapHeight } = useBottomSheet();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const isDark = mode === 'dark';

  const overlayColor = isDark ? 'rgba(0, 0, 0, 0.6)' : 'rgba(10, 10, 10, 0.6)';

  const overlayAnimatedStyle = useAnimatedStyle(() => {
    if (maxSnapHeight <= 0) return { opacity: 1 };
    const opacity = interpolate(
      translateY.value,
      [0, maxSnapHeight],
      [1, 0],
      Extrapolation.CLAMP
    );
    return { opacity };
  }, [maxSnapHeight]);

  const handlePress = () => {
    requestClose();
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

export const BottomSheetHandle = ({ style }: BottomSheetHandleProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  // Alpha step 8 (~0.27-0.34 opacity) matches Apple's UISheetPresentationController grabber
  // contrast over solid, GPU-blurred, and Liquid Glass surfaces in both light and dark mode.
  const handleColor =
    mode === 'dark' ? theme.colors.grayAlpha.dark[8] : theme.colors.grayAlpha[8];

  return (
    <Pressable style={styles.handleContainer}>
      <View style={[styles.handle, { backgroundColor: handleColor }, style]} />
    </Pressable>
  );
};

export const BottomSheetContent = ({
  children,
  style,
  size = 2,
  hideHandle = false,
  material,
}: BottomSheetContentProps) => {
  const {
    radii,
    translateY,
    panGesture,
    maxSnapHeight,
    screenHeight,
    safeAreaInsets,
    isDynamic,
    maxDynamicHeightPx,
    reportContentHeight,
    keyboardHeight,
  } = useBottomSheet();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const sizeStyles = getSizeStyles(size, theme.space, radii);
  const shadow = getShadow(6, isDark);
  const resolvedMaterial = useResolvedSurfaceMaterial(material);
  const isTranslucent = resolvedMaterial !== 'solid';
  const backgroundColor = isTranslucent
    ? 'transparent'
    : isDark
      ? theme.colors.gray.dark[2]
      : '#ffffff';
  const sheetCornerRadius = Math.max(24, radii.large);

  const topInset =
    safeAreaInsets?.top ?? (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0);
  const bottomInset = keyboardHeight > 0 ? 0 : (safeAreaInsets?.bottom ?? 0);
  const paddingTop = sheetTopPadding(topInset, screenHeight, maxSnapHeight);
  const paddingBottom = 16 + bottomInset;
  const availableHeight = Math.max(160, screenHeight - topInset - keyboardHeight - 16);

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        onLayout={isDynamic ? (e) => reportContentHeight(e.nativeEvent.layout.height) : undefined}
        style={[
          styles.content,
          {
            backgroundColor,
            borderTopLeftRadius: sheetCornerRadius,
            borderTopRightRadius: sheetCornerRadius,
            borderCurve: 'continuous',
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: isDark ? theme.colors.gray.dark[5] : theme.colors.gray[4],
            ...(isDynamic
              ? { maxHeight: Math.min(maxDynamicHeightPx, availableHeight) }
              : { height: Math.min(maxSnapHeight, availableHeight) }),
            bottom: keyboardHeight,
            paddingHorizontal: sizeStyles.paddingHorizontal,
            paddingTop,
            paddingBottom,
            ...(shadow
              ? {
                  ...shadow,
                  ...(Platform.OS === 'android' && isDark ? { elevation: 0 } : null),
                }
              : null),
          },
          sheetAnimatedStyle,
          style,
        ]}
      >
        <SurfaceBackdrop
          material={material}
          borderTopLeftRadius={sheetCornerRadius}
          borderTopRightRadius={sheetCornerRadius}
        />
        {!hideHandle && <BottomSheetHandle />}
        {children}
      </Animated.View>
    </GestureDetector>
  );
};

export interface BottomSheetScrollableProps extends ScrollViewProps {
  children: ReactNode;
}

export const BottomSheetScrollable = ({
  children,
  style,
  contentContainerStyle,
  onScroll,
  ...rest
}: BottomSheetScrollableProps) => {
  const { scrollAtTop } = useBottomSheet();

  return (
    <View style={[{ flex: 1 }, style]}>
      <ScrollView
        scrollEventThrottle={16}
        contentContainerStyle={contentContainerStyle}
        onScroll={(e) => {
          scrollAtTop.value = e.nativeEvent.contentOffset.y <= 1;
          onScroll?.(e);
        }}
        {...rest}
      >
        {children}
      </ScrollView>
    </View>
  );
};

export const BottomSheetTitle = ({
  children,
  style = {},
  size = 4,
  weight = 'bold',
  align,
  color,
  truncate,
  numberOfLines,
  fontFamily,
  opacity,
  asChild = false,
  ...rest
}: BottomSheetTitleProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const sheetColors = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;

  return (
    <Heading
      asChild={asChild}
      size={size}
      weight={weight}
      align={align}
      color={color || sheetColors[12]}
      truncate={truncate}
      numberOfLines={numberOfLines}
      fontFamily={fontFamily}
      opacity={opacity}
      style={[style]}
      {...rest}
    >
      {children}
    </Heading>
  );
};

export const BottomSheetDescription = ({
  children,
  style = {},
  size = 2,
  weight,
  align,
  color,
  truncate,
  numberOfLines,
  fontFamily,
  fontStyle,
  lineHeight,
  letterSpacing,
  textDecorationLine,
  opacity,
  asChild = false,
  ...rest
}: BottomSheetDescriptionProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const sheetColors = mode === 'dark' ? theme.colors.gray.dark : theme.colors.gray;

  return (
    <Text
      asChild={asChild}
      size={size}
      weight={weight}
      align={align}
      color={color || sheetColors[11]}
      truncate={truncate}
      numberOfLines={numberOfLines}
      fontFamily={fontFamily}
      fontStyle={fontStyle}
      lineHeight={lineHeight || theme.typography.fontSizes[2].lineHeight}
      letterSpacing={letterSpacing}
      textDecorationLine={textDecorationLine}
      opacity={opacity}
      style={[{ marginVertical: theme.space[2] }, style]}
      {...rest}
    >
      {children}
    </Text>
  );
};

export const BottomSheetFooter = ({
  children,
  style,
  withBorder = true,
  withPadding = true,
}: BottomSheetFooterProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const borderColor = mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

  return (
    <View
      style={[
        styles.footer,
        withBorder && { borderTopWidth: 1, borderTopColor: borderColor },
        withPadding && { paddingHorizontal: theme.space[4], paddingVertical: theme.space[3] },
        style,
      ]}
    >
      <View style={styles.footerContent}>{children}</View>
    </View>
  );
};

export const BottomSheetClose = ({
  children,
  asChild = true,
  hapticFeedback = false,
  ...buttonProps
}: BottomSheetCloseProps) => {
  const { requestClose } = useBottomSheet();
  const globalHaptics = useHaptics();

  const handlePress = () => {
    requestClose();
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('selection');
    }
  };

  if (asChild && children && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onPress: (e: any) => {
        (children as any).props?.onPress?.(e);
        handlePress();
      },
    });
  }

  return (
    <Button variant="soft" {...buttonProps} onPress={handlePress}>
      {children || 'Close'}
    </Button>
  );
};

export const BottomSheetAction = ({
  children,
  onPress,
  hapticFeedback = true,
  ...buttonProps
}: BottomSheetActionProps) => {
  const { requestClose } = useBottomSheet();
  const globalHaptics = useHaptics();

  const handlePress = () => {
    onPress?.();
    requestClose();
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('selection');
    }
  };

  return (
    <Button {...buttonProps} onPress={handlePress}>
      {children}
    </Button>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  content: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    elevation: 4,
    paddingBottom: 16,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  footerContent: {
    flexDirection: 'row',
    gap: 8,
  },
});

export const BottomSheet = {
  Root: BottomSheetRoot,
  Trigger: BottomSheetTrigger,
  Portal: BottomSheetPortal,
  Overlay: BottomSheetOverlay,
  Content: BottomSheetContent,
  Handle: BottomSheetHandle,
  Scrollable: BottomSheetScrollable,
  Title: BottomSheetTitle,
  Description: BottomSheetDescription,
  Footer: BottomSheetFooter,
  Close: BottomSheetClose,
  Action: BottomSheetAction,
};

export type {
  SnapPoint,
  BottomSheetRootProps,
  BottomSheetSafeAreaInsets,
  BottomSheetTriggerProps,
  BottomSheetPortalProps,
  BottomSheetOverlayProps,
  BottomSheetContentProps,
  BottomSheetHandleProps,
  BottomSheetTitleProps,
  BottomSheetDescriptionProps,
  BottomSheetFooterProps,
  BottomSheetCloseProps,
  BottomSheetActionProps,
};
