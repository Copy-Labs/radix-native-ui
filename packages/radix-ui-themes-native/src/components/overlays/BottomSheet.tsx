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
  Animated,
  Dimensions,
  Keyboard,
  useWindowDimensions,
  PanResponder,
  type StyleProp,
  ViewStyle,
  Pressable,
  ScrollView,
  Platform,
  StatusBar,
  type GestureResponderHandlers,
  TouchableOpacity,
  Vibration,
  type ScrollViewProps,
} from 'react-native';
import AnimatedPressable from '../primitives/AnimatedPressable';
import { useTheme, useThemeMode, useHaptics } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useWebOverlayKeybindings } from '../../hooks/useWebOverlayKeybindings';
import { ModalOverlayHost } from './ModalOverlayHost';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../primitives/SurfaceBackdrop';
import type { SurfaceMaterial } from '../../theme/surfaces';
import { Text } from '../typography';
import { Heading } from '../typography/Heading';
import { Button, type ButtonProps } from '../forms/Button';
import { getGrayAlpha } from '../../theme/color-helpers';
import type { BaseColorScale, ColorScale, RadiusScale, SpaceScale } from '../../theme';
import { getShadow } from '../../theme/shadows';
import type { HeadingProps } from '../typography/Heading';
import type { TextProps } from '../typography/Text';
import { triggerHaptic } from '../../utils';

// ============================================================================
// Types
// ============================================================================

export type SnapPoint = 'auto' | string | number;

/**
 * Lightweight zero-dep keyboard height observer for modal sheets.
 */
export function useKeyboardHeight(enabled: boolean): number {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') {
      setKeyboardHeight(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const h = e?.endCoordinates?.height ?? 0;
      setKeyboardHeight(h > 0 ? h : 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [enabled]);

  return keyboardHeight;
}

// ============================================================================
// BottomSheet Context
// ============================================================================

/**
 * Optional safe-area padding for the sheet. Because the sheet renders inside a
 * full-screen `Modal` (its own native surface), it can't read the app's
 * safe-area context, so apps pass `useSafeAreaInsets()` values explicitly.
 * Omitted → Android top falls back to `StatusBar.currentHeight`, iOS/bottom to
 * 0, keeping the library dependency-free.
 */
interface BottomSheetSafeAreaInsets {
  top?: number;
  bottom?: number;
}

/**
 * The sheet is laid out at `sheetHeight` and anchored to the bottom, so its
 * top edge sits at `screenHeight - sheetHeight` when fully open. Padding is
 * only needed at the top when that edge rises above the status bar / notch
 * (i.e. a near-full-height snap) — a half-height sheet must not get a gap
 * above its handle.
 */
export function sheetTopPadding(
  topInset: number,
  screenHeight: number,
  sheetHeight: number
): number {
  const topEdge = screenHeight - sheetHeight;
  // The overlap between the inset band and the sheet top, clamped so it never
  // exceeds the inset (a sheet taller than the screen still only needs topInset).
  return Math.max(0, Math.min(topInset, topInset - topEdge));
}

interface BottomSheetContextValue {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  colors: ColorScale | BaseColorScale;
  grayAlpha: ReturnType<typeof getGrayAlpha>;
  radii: RadiusScale;
  snapPoints: SnapPoint[];
  currentSnapIndex: number;
  onSnapChange: (index: number) => void;
  // Animation and gesture state (shared between Handle and Content)
  translateY: Animated.Value;
  snapHeights: number[];
  targetSnapHeight: number;
  maxSnapHeight: number;
  screenHeight: number;
  panHandlers: GestureResponderHandlers;
  requestClose: () => void;
  /** Safe-area insets forwarded from Root for the Modal-hosted sheet. */
  safeAreaInsets?: BottomSheetSafeAreaInsets;
  /** Whether dynamic content-height sizing is active. */
  isDynamic: boolean;
  /** Max sheet height when dynamic sizing is enabled. */
  maxDynamicHeightPx: number;
  /** Report measured inner content height for dynamic sizing. */
  reportContentHeight: (height: number) => void;
  /** Current software keyboard height in px when keyboard avoidance is active. */
  keyboardHeight: number;
  /** Called by BottomSheet.Scrollable wrappers at touch-start with an atTop
   * getter: the sheet's gesture steal stands down inside the zone, except for
   * downward drags once the content is already at the top. */
  onScrollTouchStart: (atTop: () => boolean) => void;
}

const BottomSheetContext = createContext<BottomSheetContextValue | null>(null);

const useBottomSheet = () => {
  const context = useContext(BottomSheetContext);
  if (!context) {
    throw new Error('BottomSheet components must be used within a BottomSheet.Root');
  }
  return context;
};

// ============================================================================
// Helpers
// ============================================================================

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const ANIMATION_DURATION = 300;

export const parseSnapPoint = (
  snapPoint: SnapPoint,
  screenHeight: number,
  dynamicHeight?: number,
  maxDynamicHeight?: number
): number => {
  if (snapPoint === 'auto') {
    const cap = maxDynamicHeight ?? screenHeight * 0.85;
    const measured = dynamicHeight && dynamicHeight > 0 ? dynamicHeight : Math.min(cap, screenHeight * 0.45);
    return Math.min(cap, Math.max(120, measured));
  }
  if (typeof snapPoint === 'number') {
    return snapPoint;
  }
  if (typeof snapPoint === 'string' && snapPoint.endsWith('%')) {
    const percentage = parseFloat(snapPoint) / 100;
    return screenHeight * percentage;
  }
  return parseFloat(snapPoint);
};

const getSizeStyles = (
  size: 1 | 2 | 3 | 4,
  space: SpaceScale,
  radii: RadiusScale
) => {
  const sizeConfig = {
    1: {
      paddingHorizontal: space[3],
      paddingVertical: space[3],
      radius: radii.small,
    },
    2: {
      paddingHorizontal: space[4],
      paddingVertical: space[4],
      radius: radii.medium,
    },
    3: {
      paddingHorizontal: space[5],
      paddingVertical: space[5],
      radius: radii.medium,
    },
    4: {
      paddingHorizontal: space[6],
      paddingVertical: space[6],
      radius: radii.large,
    },
  };
  return sizeConfig[size];
};

// ============================================================================
// BottomSheet.Root - Main component that manages state
// ============================================================================

interface BottomSheetRootProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  snapPoints?: SnapPoint[];
  defaultSnapPoint?: number;
  /**
   * Automatically size the sheet to fit its content height (up to `maxDynamicHeight`),
   * equivalent to passing `snapPoints={['auto']}`.
   * @default false
   */
  dynamicSizing?: boolean;
  /**
   * Maximum height cap when `dynamicSizing` or `snapPoints={['auto']}` is used.
   * @default '85%'
   */
  maxDynamicHeight?: SnapPoint;
  /**
   * Shift the sheet smoothly above the software keyboard when an input inside
   * the sheet is focused. Set `'none'` to opt out.
   * @default 'extend'
   */
  keyboardBehavior?: 'extend' | 'none';
  /** Fires whenever the sheet settles on a snap point (index into snapPoints). */
  onSnapPointChange?: (index: number) => void;
  /**
   * Pad the sheet away from the status bar / home indicator. The sheet lives
   * in a full-screen `Modal` (its own native surface), so it can't read the
   * app's safe-area context automatically — pass `useSafeAreaInsets()` from
   * `react-native-safe-area-context` for exact notch/Dynamic Island/gesture
   * insets. Defaults: Android top = `StatusBar.currentHeight`, else 0.
   */
  safeAreaInsets?: BottomSheetSafeAreaInsets;
}

export const BottomSheetRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
  snapPoints = ['50%'],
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
  const reducedMotion = useReducedMotion();
  const keyboardHeight = useKeyboardHeight(open && keyboardBehavior !== 'none');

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

  // Calculate snap heights
  const snapHeights = useMemo(
    () =>
      effectiveSnapPoints.map((sp) =>
        parseSnapPoint(sp, screenHeight, measuredContentHeight, maxDynamicHeightPx)
      ),
    [effectiveSnapPoints, screenHeight, measuredContentHeight, maxDynamicHeightPx]
  );

  // Get the target height for the current snap point
  const targetSnapHeight = snapHeights[currentSnapIndex] || snapHeights[0];

  // Fully-extended height. The sheet is always laid out at this height and
  // positioned purely through translateY: resting offset for snap i is
  // maxSnapHeight - snapHeights[i]; maxSnapHeight itself means fully hidden.
  const maxSnapHeight = useMemo(
    () => (snapHeights.length ? Math.max(...snapHeights) : 0),
    [snapHeights]
  );

  // Animation value - shared across components
  const translateY = useRef(new Animated.Value(maxSnapHeight)).current;

  // Animated.Value with useNativeDriver does not reliably sync __getValue back
  // to JS, so gesture math tracks the authoritative offset ourselves.
  const offsetRef = useRef(maxSnapHeight);
  const baseOffsetRef = useRef(maxSnapHeight);
  const dyOriginRef = useRef(0);
  const grantIndexRef = useRef(defaultSnapPoint);

  // Swipe state refs
  const isSwiping = useRef(false);

  // Gesture-origin state: reset at every touch start inside the sheet; a
  // BottomSheet.Scrollable wrapper registers an atTop getter for its zone.
  // Inside a zone the sheet only claims the gesture for downward drags while
  // the content sits at the top (iOS-style dismiss continuity) — everything
  // else belongs to the nested ScrollView.
  const activeScrollZoneRef = useRef<null | (() => boolean)>(null);
  const markScrollTouch = useCallback((atTop: () => boolean) => {
    activeScrollZoneRef.current = atTop;
  }, []);

  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      if (controlledOpen === undefined) {
        setInternalOpen(newOpen);
      }
      onOpenChange?.(newOpen);
    },
    [controlledOpen, onOpenChange]
  );

  const handleSnapChange = useCallback((index: number) => {
    setCurrentSnapIndex(index);
  }, []);

  const theme = useTheme();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const isDark = mode === 'dark';
  const colors = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);
  const radii = theme.radii;

  // Animate to a specific snap point
  const animateToSnapPoint = useCallback(
    (index: number, animated: boolean = true) => {
      const target = maxSnapHeight - snapHeights[index];
      if (target === undefined) return;
      offsetRef.current = target;
      setCurrentSnapIndex(index);
      onSnapPointChange?.(index);
      if (animated && !reducedMotion) {
        Animated.spring(translateY, {
          toValue: target,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }).start();
      } else {
        translateY.setValue(target);
      }
    },
    [translateY, snapHeights, maxSnapHeight, onSnapPointChange, reducedMotion]
  );

  // Close animation
  const animateClose = useCallback(() => {
    offsetRef.current = maxSnapHeight;
    if (reducedMotion) {
      translateY.setValue(maxSnapHeight);
      handleOpenChange(false);
      return;
    }
    Animated.timing(translateY, {
      toValue: maxSnapHeight,
      duration: ANIMATION_DURATION,
      useNativeDriver: true,
    }).start(() => {
      handleOpenChange(false);
    });
  }, [translateY, maxSnapHeight, handleOpenChange, reducedMotion]);

  // Find the nearest snap point based on the current translateY offset
  const findNearestSnapIndex = useCallback(
    (offset: number) => {
      let closestIndex = 0;
      let closestDistance = Infinity;
      snapHeights.forEach((height, index) => {
        const distance = Math.abs(maxSnapHeight - height - offset);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });
      return closestIndex;
    },
    [snapHeights, maxSnapHeight]
  );

  // Pan responder for drag gestures - shared between Handle and Content.
  // Supports both directions: drag down dismisses (or falls back to the
  // nearest snap), drag up promotes to a higher snap when snapPoints has
  // more than one entry.
  const panResponder = useMemo(() => {
    const isVerticalDrag = (_: any, gestureState: any) => {
      const atTop = activeScrollZoneRef.current;
      if (atTop) {
        // Inside a scroll zone use instantaneous velocity, not cumulative dy:
        // a mixed gesture (scrolled up, then pulled back down past the top)
        // has a stale cumulative dy, but vy says which way the finger moves
        // right now. Handover only on a downward-dominant pull at the very
        // top — horizontal flings (vy noise) never steal the sheet.
        return gestureState.vy > 0.05 && gestureState.vy > Math.abs(gestureState.vx) && atTop();
      }
      return (
        Math.abs(gestureState.dy) > 10 &&
        Math.abs(gestureState.dy) > Math.abs(gestureState.dx)
      );
    };

    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      // Queried (top-down) at the start of every touch inside the sheet, even
      // though it returns false — the perfect per-gesture reset point for the
      // scroll-zone state before deeper wrappers get to set it.
      onStartShouldSetPanResponderCapture: () => {
        activeScrollZoneRef.current = null;
        return false;
      },
      onMoveShouldSetPanResponder: isVerticalDrag,
      // Steal the gesture from interactive children (Button, TextField, …)
      // that claimed the touch on press-down, so dragging works anywhere on
      // the sheet — including over controls. A tap without vertical movement
      // never trips this, so buttons keep firing onPress.
      onMoveShouldSetPanResponderCapture: isVerticalDrag,
      onPanResponderGrant: (_, gestureState) => {
        isSwiping.current = true;
        // The sheet may take over mid-touch (scroll crossed the top), so the
        // cumulative dy at grant is not zero — record it as the origin or the
        // sheet would jump by the whole gesture distance on handover.
        dyOriginRef.current = gestureState.dy;
        baseOffsetRef.current = offsetRef.current;
        grantIndexRef.current = currentSnapIndex;
      },
      onPanResponderMove: (_, gestureState) => {
        const next = Math.min(
          Math.max(baseOffsetRef.current + (gestureState.dy - dyOriginRef.current), 0),
          maxSnapHeight
        );
        isSwiping.current = true;
        offsetRef.current = next;
        translateY.setValue(next);
      },
      onPanResponderRelease: (_, gestureState) => {
        isSwiping.current = false;

        // Project the gesture forward with its release velocity so a short
        // fast flick still reaches the snap (or dismissal) it was aimed at,
        // while a long slow drag settles exactly where it was left.
        const projected = Math.min(
          Math.max(offsetRef.current + gestureState.vy * 120, 0),
          maxSnapHeight
        );
        const visibleHeight = maxSnapHeight - projected;
        // Dismiss only once the projected position drops below the smallest
        // snap — dragging down from a tall snap to a lower one must snap,
        // not close.
        if (visibleHeight < snapHeights[0] * 0.6) {
          // Trigger haptic feedback when dismissing via swipe
          if (globalHaptics) {
            triggerHaptic('selection');
          }
          animateClose();
        } else {
          const nearest = findNearestSnapIndex(projected);
          // Haptic when the gesture changed the resting snap point
          if (globalHaptics && nearest !== grantIndexRef.current) {
            triggerHaptic('selection');
          }
          animateToSnapPoint(nearest);
        }
      },
    });
  }, [
    translateY,
    maxSnapHeight,
    snapHeights,
    currentSnapIndex,
    globalHaptics,
    animateClose,
    animateToSnapPoint,
    findNearestSnapIndex,
  ]);

  // Reset animation when opening; wait for the first layout measurement when
  // `dynamicSizing` is active and not yet measured so the very first open still
  // slides smoothly up from off-screen. Always reset to `defaultSnapPoint` on open.
  const hasAnimatedOpenRef = useRef(false);

  useEffect(() => {
    if (!open) {
      hasAnimatedOpenRef.current = false;
      const hiddenOffset = maxSnapHeight || screenHeight;
      translateY.setValue(hiddenOffset);
      offsetRef.current = hiddenOffset;
      return;
    }

    if (isDynamic && measuredContentHeight === 0) {
      // Wait for first onLayout measurement inside Modal before sliding in
      translateY.setValue(screenHeight);
      offsetRef.current = screenHeight;
      return;
    }

    if (!hasAnimatedOpenRef.current) {
      hasAnimatedOpenRef.current = true;
      const initialSnap = Math.min(defaultSnapPoint, Math.max(0, snapHeights.length - 1));
      translateY.setValue(maxSnapHeight);
      offsetRef.current = maxSnapHeight;
      const frame = requestAnimationFrame(() => {
        animateToSnapPoint(initialSnap);
      });
      return () => cancelAnimationFrame(frame);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isDynamic, measuredContentHeight]);

  useWebOverlayKeybindings(open, animateClose);

  const contextValue = useMemo(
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
      snapHeights,
      targetSnapHeight,
      maxSnapHeight,
      screenHeight,
      panHandlers: panResponder.panHandlers,
      requestClose: animateClose,
      onScrollTouchStart: markScrollTouch,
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
      snapHeights,
      targetSnapHeight,
      maxSnapHeight,
      screenHeight,
      panResponder.panHandlers,
      animateClose,
      markScrollTouch,
      safeAreaInsets,
      isDynamic,
      maxDynamicHeightPx,
      reportContentHeight,
      keyboardHeight,
    ]
  );

  return (
    <BottomSheetContext.Provider value={contextValue}>
      {children}
    </BottomSheetContext.Provider>
  );
};

// ============================================================================
// BottomSheet.Trigger - The button that opens the bottom sheet
// ============================================================================

interface BottomSheetTriggerProps {
  children: ReactNode;
  asChild?: boolean;
  /** Enable haptic feedback on press */
  hapticFeedback?: boolean;
}

export const BottomSheetTrigger = ({
  children,
  asChild = true,
  hapticFeedback = false,
}: BottomSheetTriggerProps) => {
  const { onOpenChange, open } = useBottomSheet();
  const globalHaptics = useHaptics();

  const handlePress = () => {
    onOpenChange(true);
    // Trigger haptic feedback when opening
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
      animationDuration={100}
      hapticFeedback={false}
    >
      {children}
    </AnimatedPressable>
  );
};

// ============================================================================
// BottomSheet.Portal - Renders content at root level using Modal
// ============================================================================

interface BottomSheetPortalProps {
  children: ReactNode;
  hostId?: string;
}

export const BottomSheetPortal = ({
  children,
  hostId,
}: BottomSheetPortalProps) => {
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
      <ModalOverlayHost active={open}>{children}</ModalOverlayHost>
    </Modal>
  );
};

// ============================================================================
// BottomSheet.Overlay - The backdrop that dims the background
// ============================================================================

interface BottomSheetOverlayProps {
  style?: StyleProp<ViewStyle>;
  blur?: boolean;
  /** Enable haptic feedback when closing via overlay press */
  hapticFeedback?: boolean;
}

export const BottomSheetOverlay = ({ style, hapticFeedback = true }: BottomSheetOverlayProps) => {
  const { requestClose } = useBottomSheet();
  const mode = useThemeMode();
  const globalHaptics = useHaptics();
  const isDark = mode === 'dark';

  // Use alpha black for overlay based on theme - matches radix-ui styling
  const overlayColor = isDark ? 'rgba(0, 0, 0, 0.6)' : 'rgba(10, 10, 10, 0.6)';

  const handlePress = () => {
    // Animate the sheet down before unmounting the Modal — matches the
    // swipe-dismiss lifecycle and keeps translateY in sync for the next open.
    requestClose();
    // Trigger haptic feedback when closing via overlay
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('selection');
    }
  };

  return (
    <TouchableWithoutFeedback onPress={handlePress}>
      <View
        style={[
          styles.overlay,
          {
            backgroundColor: overlayColor,
          },
          style,
        ]}
      />
    </TouchableWithoutFeedback>
  );
};

// ============================================================================
// BottomSheet.Handle - Visual drag handle at the top with gesture support
// ============================================================================

interface BottomSheetHandleProps {
  style?: StyleProp<ViewStyle>;
}

export const BottomSheetHandle = ({ style }: BottomSheetHandleProps) => {
  const { panHandlers } = useBottomSheet();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  // Alpha step 8 (~0.27-0.34 opacity) matches Apple's UISheetPresentationController grabber
  // contrast over solid, GPU-blurred, and Liquid Glass surfaces in both light and dark mode.
  const handleColor = isDark
    ? theme.colors.grayAlpha.dark[8]
    : theme.colors.grayAlpha[8];

  return (
    <Pressable style={styles.handleContainer} {...panHandlers}>
      <View
        style={[
          styles.handle,
          {
            backgroundColor: handleColor,
          },
          style,
        ]}
      />
    </Pressable>
  );
};

// ============================================================================
// BottomSheet.Content - The actual bottom sheet content
// ============================================================================

interface BottomSheetContentProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** @deprecated Snap points are owned by BottomSheet.Root — setting them here has no effect. */
  snapPoints?: SnapPoint[];
  size?: 1 | 2 | 3 | 4;
  hideHandle?: boolean;
  /** Optional surface material override (`'solid' | 'blur' | 'glass'`). Inherits from `ThemeProvider`. */
  material?: SurfaceMaterial;
}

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
    panHandlers,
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

  // Get size-specific styles
  const sizeStyles = getSizeStyles(size, theme.space, radii);

  // Get shadow for current theme mode
  const shadow = getShadow(6, isDark);

  // Background color (transparent when native GPU blur / Liquid Glass backdrop is active)
  const resolvedMaterial = useResolvedSurfaceMaterial(material);
  const isTranslucent = resolvedMaterial !== 'solid';
  const backgroundColor = isTranslucent
    ? 'transparent'
    : isDark
      ? theme.colors.gray.dark[2]
      : '#ffffff';

  // Crisp 24px top corners with iOS continuous squircle curve
  const sheetCornerRadius = Math.max(24, radii.large);

  // Safe-area padding. The sheet bleeds edge-to-edge inside its Modal, so the
  // home-indicator inset always joins the bottom padding (collapsed when keyboard
  // is open since the keyboard sits above the home indicator).
  const topInset =
    safeAreaInsets?.top ?? (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0);
  const bottomInset = keyboardHeight > 0 ? 0 : (safeAreaInsets?.bottom ?? 0);
  const paddingTop = sheetTopPadding(topInset, screenHeight, maxSnapHeight);
  const paddingBottom = 16 + bottomInset;
  const availableHeight = Math.max(160, screenHeight - topInset - keyboardHeight - 16);

  return (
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
          transform: [{ translateY }],
          ...(shadow
            ? {
                ...shadow,
                ...(Platform.OS === 'android' && isDark ? { elevation: 0 } : null),
              }
            : null),
        },
        style,
      ]}
      {...panHandlers}
    >
      <SurfaceBackdrop
        material={material}
        borderTopLeftRadius={sheetCornerRadius}
        borderTopRightRadius={sheetCornerRadius}
      />
      {/* Drag Handle */}
      {!hideHandle && <BottomSheetHandle />}

      {children}
    </Animated.View>
  );
};

// ============================================================================
// BottomSheet.Scrollable - Scroll area that the sheet never drags from
// ============================================================================

interface BottomSheetScrollableProps extends ScrollViewProps {
  children: ReactNode;
}

/**
 * Wrap any scrollable region inside BottomSheet.Content with this. Touches
 * that start within it scroll the content — with one iOS-style exception:
 * pulling down while the content is already at the top hands the gesture
 * back to the sheet, so drag-to-dismiss works straight from the list.
 * Everything outside the zone keeps sheet-wide dragging.
 */
export const BottomSheetScrollable = ({
  children,
  style,
  contentContainerStyle,
  onScroll,
  ...rest
}: BottomSheetScrollableProps) => {
  const { onScrollTouchStart } = useBottomSheet();
  const offsetRef = useRef(0);
  // Small tolerance keeps iOS rubber-band bounce (slightly negative offset)
  // counting as "at top".
  const atTop = useCallback(() => offsetRef.current <= 1, []);

  return (
    <View
      style={[{ flex: 1 }, style]}
      onStartShouldSetResponderCapture={() => {
        onScrollTouchStart(atTop);
        return false;
      }}
    >
      <ScrollView
        scrollEventThrottle={16}
        contentContainerStyle={contentContainerStyle}
        onScroll={(e) => {
          offsetRef.current = e.nativeEvent.contentOffset.y;
          onScroll?.(e);
        }}
        {...rest}
      >
        {children}
      </ScrollView>
    </View>
  );
};

// ============================================================================
// BottomSheet.Title - Accessible title for screen readers
// ============================================================================

interface BottomSheetTitleProps extends Omit<HeadingProps, 'children'> {
  children: ReactNode;
  style?: HeadingProps['style'];
}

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
  const { colors } = useBottomSheet();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const sheetColors = isDark ? theme.colors.gray.dark : theme.colors.gray;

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

// ============================================================================
// BottomSheet.Description - Accessible description
// ============================================================================

interface BottomSheetDescriptionProps extends Omit<TextProps, 'children'> {
  children: ReactNode;
  style?: TextProps['style'];
}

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
  const { colors } = useBottomSheet();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const sheetColors = isDark ? theme.colors.gray.dark : theme.colors.gray;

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

// ============================================================================
// BottomSheet.Footer - Sticky footer for action buttons
// ============================================================================

interface BottomSheetFooterProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  withBorder?: boolean;
  withPadding?: boolean;
}

export const BottomSheetFooter = ({
  children,
  style,
  withBorder = true,
  withPadding = true,
}: BottomSheetFooterProps) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const borderColor = isDark
    ? 'rgba(255, 255, 255, 0.1)'
    : 'rgba(0, 0, 0, 0.1)';

  return (
    <View
      style={[
        styles.footer,
        withBorder && {
          borderTopWidth: 1,
          borderTopColor: borderColor,
        },
        withPadding && {
          paddingHorizontal: theme.space[4],
          paddingVertical: theme.space[3],
        },
        style,
      ]}
    >
      <View style={styles.footerContent}>{children}</View>
    </View>
  );
};

// ============================================================================
// BottomSheet.Close - Button to close the bottom sheet
// ============================================================================

interface BottomSheetCloseProps extends Omit<ButtonProps, 'children'> {
  children?: ReactNode;
  asChild?: boolean;
  /** Enable haptic feedback on press */
  hapticFeedback?: boolean;
}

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
    // Trigger haptic feedback when closing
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

// ============================================================================
// BottomSheet.Action - Action buttons
// ============================================================================

interface BottomSheetActionProps extends Omit<ButtonProps, 'children'> {
  children: ReactNode;
  onPress?: () => void;
  /** Enable haptic feedback on press */
  hapticFeedback?: boolean;
}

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
    // Trigger haptic feedback when action is pressed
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

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  content: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    // Shadow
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
  scrollContent: {
    flex: 1,
  },
  scrollContentContainer: {
    flexGrow: 1,
    paddingBottom: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    // marginTop: 8,
  },
  footerContent: {
    flexDirection: 'row',
    gap: 8,
  },
});

// ============================================================================
// Export all BottomSheet components
// ============================================================================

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
  BottomSheetRootProps,
  BottomSheetSafeAreaInsets,
  BottomSheetTriggerProps,
  BottomSheetPortalProps,
  BottomSheetOverlayProps,
  BottomSheetContentProps,
  BottomSheetHandleProps,
  BottomSheetScrollableProps,
  BottomSheetTitleProps,
  BottomSheetDescriptionProps,
  BottomSheetFooterProps,
  BottomSheetCloseProps,
  BottomSheetActionProps,
};
