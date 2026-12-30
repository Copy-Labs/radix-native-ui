import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  TouchableWithoutFeedback,
  View,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import AnimatedPressable from '../primitives/AnimatedPressable';
import { SurfaceBackdrop, useResolvedSurfaceMaterial } from '../primitives/SurfaceBackdrop';
import type { SurfaceMaterial } from '../../theme/surfaces';
import { useHaptics, useTheme, useThemeMode } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useWebOverlayKeybindings } from '../../hooks/useWebOverlayKeybindings';
import { ModalOverlayHost } from './ModalOverlayHost';
import { Text } from '../typography';
import { Heading } from '../typography/Heading';
import { Button, type ButtonProps } from '../forms/Button';
import { getGrayAlpha } from '../../theme/color-helpers';
import { getMotionDuration } from '../../theme/motion';
import { triggerHaptic } from '../../utils/haptics';
import { XIcon } from '../utilities/icons';
import type { BaseColorScale, Color, ColorScale, RadiusScale, SpaceScale } from '../../theme';
import { getShadow } from '../../theme/shadows';
import type { HeadingProps } from '../typography/Heading';
import type { TextProps } from '../typography/Text';

// ============================================================================
// AlertDialog Context
// ============================================================================

interface AlertDialogContextValue {
  open: boolean;
  mounted: boolean;
  onOpenChange: (open: boolean) => void;
  onExitComplete: () => void;
  colors: ColorScale | BaseColorScale;
  grayAlpha: ReturnType<typeof getGrayAlpha>;
  radii: RadiusScale;
}

const AlertDialogContext = createContext<AlertDialogContextValue | null>(null);

const useAlertDialog = () => {
  const context = useContext(AlertDialogContext);
  if (!context) {
    throw new Error('AlertDialog components must be used within an AlertDialog.Root');
  }
  return context;
};

// ============================================================================
// AlertDialog.Root - Main component that manages state & smooth exit lifecycle
// ============================================================================

interface AlertDialogRootProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const AlertDialogRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
}: AlertDialogRootProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const reducedMotion = useReducedMotion();

  const [mounted, setMounted] = useState(open);
  if (open && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    if (reducedMotion) {
      setMounted(false);
      return;
    }
    const fallback = setTimeout(() => setMounted(false), 220);
    return () => clearTimeout(fallback);
  }, [open, reducedMotion]);

  const handleExitComplete = useCallback(() => {
    setMounted(false);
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

  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const colors = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);
  const radii = theme.radii;

  useWebOverlayKeybindings(open, () => handleOpenChange(false));

  const contextValue = useMemo(
    () => ({
      open,
      mounted,
      onOpenChange: handleOpenChange,
      onExitComplete: handleExitComplete,
      colors,
      grayAlpha,
      radii,
    }),
    [open, mounted, handleOpenChange, handleExitComplete, colors, grayAlpha, radii]
  );

  return (
    <AlertDialogContext.Provider value={contextValue}>{children}</AlertDialogContext.Provider>
  );
};

// ============================================================================
// AlertDialog.Trigger - The button that opens the alert dialog
// ============================================================================

interface AlertDialogTriggerProps {
  children: ReactNode;
  asChild?: boolean;
  hapticFeedback?: boolean;
}

export const AlertDialogTrigger = ({
  children,
  asChild = true,
  hapticFeedback = true,
}: AlertDialogTriggerProps) => {
  const { onOpenChange } = useAlertDialog();
  const globalHaptics = useHaptics();

  const handlePress = () => {
    if (globalHaptics && hapticFeedback) {
      triggerHaptic('press');
    }
    onOpenChange(true);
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
      pressedOpacity={0.92}
      animationDuration={100}
      hapticFeedback={false}
    >
      {children}
    </AnimatedPressable>
  );
};

// ============================================================================
// AlertDialog.Portal - Renders content at root level using Modal
// ============================================================================

interface AlertDialogPortalProps {
  children: ReactNode;
  hostId?: string;
}

export const AlertDialogPortal = ({ children }: AlertDialogPortalProps) => {
  const { open, mounted } = useAlertDialog();

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      statusBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={() => {}}
    >
      <ModalOverlayHost active={open}>{children}</ModalOverlayHost>
    </Modal>
  );
};

// ============================================================================
// AlertDialog.Overlay - The backdrop that dims the background
// ============================================================================

interface AlertDialogOverlayProps {
  style?: StyleProp<ViewStyle>;
}

export const AlertDialogOverlay = ({ style }: AlertDialogOverlayProps) => {
  const { open } = useAlertDialog();
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const isDark = useThemeMode() === 'dark';

  const opacity = useRef(new Animated.Value(reducedMotion && open ? 1 : 0)).current;
  useEffect(() => {
    const enterDuration = getMotionDuration(theme.motion.timings.popover.duration, reducedMotion);
    const exitDuration = getMotionDuration(150, reducedMotion);

    if (open) {
      if (enterDuration === 0) {
        opacity.setValue(1);
        return;
      }
      const anim = Animated.timing(opacity, {
        toValue: 1,
        duration: enterDuration,
        easing: theme.motion.timings.popover.easing,
        useNativeDriver: true,
      });
      anim.start();
      return () => anim.stop();
    }

    if (exitDuration === 0) {
      opacity.setValue(0);
      return;
    }
    const anim = Animated.timing(opacity, {
      toValue: 0,
      duration: exitDuration,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [
    open,
    reducedMotion,
    opacity,
    theme.motion.timings.popover.duration,
    theme.motion.timings.popover.easing,
  ]);

  const overlayColor = isDark ? 'rgba(0, 0, 0, 0.62)' : 'rgba(0, 0, 0, 0.42)';

  return (
    <TouchableWithoutFeedback>
      <Animated.View
        style={[
          styles.overlay,
          {
            backgroundColor: overlayColor,
            opacity,
          },
          style,
        ]}
      />
    </TouchableWithoutFeedback>
  );
};

// ============================================================================
// Size configuration matching iOS 26 UIAlertController proportions
// ============================================================================

const getSizeStyles = (size: 1 | 2 | 3 | 4, _space: SpaceScale, radii: RadiusScale) => {
  const sizeConfig = {
    1: {
      paddingHorizontal: 18,
      paddingVertical: 18,
      radius: Math.max(24, radii.large),
    },
    2: {
      paddingHorizontal: 22,
      paddingVertical: 22,
      radius: Math.max(28, radii.large),
    },
    3: {
      paddingHorizontal: 24,
      paddingVertical: 24,
      radius: Math.max(30, radii.large),
    },
    4: {
      paddingHorizontal: 26,
      paddingVertical: 26,
      radius: Math.max(32, radii.large),
    },
  };
  return sizeConfig[size];
};

// ============================================================================
// AlertDialog.Content - iOS 26 continuous squircle alert card
// ============================================================================

interface AlertDialogContentProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  hideCloseButton?: boolean;
  size?: 1 | 2 | 3 | 4;
  /** Optional surface material override (`'solid' | 'blur' | 'glass'`). Inherits from `ThemeProvider`. */
  material?: SurfaceMaterial;
}

export const AlertDialogContent = ({
  children,
  style,
  hideCloseButton = true,
  size = 2,
  material,
}: AlertDialogContentProps) => {
  const { open, onOpenChange, onExitComplete, radii } = useAlertDialog();
  const theme = useTheme();
  const mode = useThemeMode();
  const reducedMotion = useReducedMotion();
  const isDark = mode === 'dark';
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  // Signature iOS UIAlertController over-scale spring settle (1.08 -> 1) + 150ms exit
  const opacity = useRef(new Animated.Value(reducedMotion && open ? 1 : 0)).current;
  const scale = useRef(new Animated.Value(reducedMotion ? 1 : 1.08)).current;

  useEffect(() => {
    if (open) {
      if (reducedMotion) {
        opacity.setValue(1);
        scale.setValue(1);
        return;
      }
      opacity.setValue(0);
      scale.setValue(1.08);
      const anim = Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          stiffness: 380,
          damping: 26,
          mass: 0.8,
          useNativeDriver: true,
        }),
      ]);
      anim.start();
      return () => anim.stop();
    }

    if (reducedMotion) {
      opacity.setValue(0);
      onExitComplete();
      return;
    }

    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.94,
        duration: 150,
        useNativeDriver: true,
      }),
    ]);
    anim.start(({ finished }) => {
      if (finished) onExitComplete();
    });
    return () => anim.stop();
  }, [open, reducedMotion, opacity, scale, onExitComplete]);

  const sizeStyles = getSizeStyles(size, theme.space, radii);
  const shadow = getShadow(6, isDark);
  const resolvedMaterial = useResolvedSurfaceMaterial(material);
  const isTranslucent = resolvedMaterial !== 'solid';

  const handleClose = () => {
    onOpenChange(false);
  };

  // Focused iOS 26 alert proportions (~324px default)
  const maxWidth =
    size <= 2 ? Math.min(screenWidth - 48, 324) : Math.min(screenWidth - 40, 380);
  const maxHeight = Math.max(220, Math.round(screenHeight * 0.8));
  const closeBg = isDark ? 'rgba(255, 255, 255, 0.09)' : 'rgba(0, 0, 0, 0.06)';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      pointerEvents="box-none"
      style={styles.centeringWrapper}
    >
      <Animated.View
        style={[
          styles.content,
          {
            opacity,
            transform: [{ scale }],
            backgroundColor: isTranslucent
              ? 'transparent'
              : isDark
                ? theme.colors.gray.dark[2]
                : '#ffffff',
            borderRadius: sizeStyles.radius,
            borderCurve: 'continuous',
            borderWidth: 1,
            borderColor: isTranslucent
              ? isDark
                ? 'rgba(255, 255, 255, 0.16)'
                : 'rgba(255, 255, 255, 0.55)'
              : isDark
                ? theme.colors.gray.dark[5]
                : theme.colors.gray[4],
            width: '100%',
            maxWidth,
            maxHeight,
            ...(shadow || {}),
          },
          style,
        ]}
      >
        <SurfaceBackdrop material={material} borderRadius={sizeStyles.radius} />
        <View
          style={[
            styles.contentClip,
            {
              borderRadius: Math.max(0, sizeStyles.radius - 1),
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
              paddingHorizontal: sizeStyles.paddingHorizontal,
              paddingVertical: sizeStyles.paddingVertical,
            }}
          >
            {children}
          </ScrollView>
        </View>
        {!hideCloseButton && (
          <AnimatedPressable
            onPress={handleClose}
            pressedScale={0.9}
            pressedOpacity={0.8}
            animationDuration={90}
            hapticFeedback={false}
            style={[
              styles.closeButton,
              {
                backgroundColor: closeBg,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Close dialog"
          >
            <XIcon
              width={12}
              height={12}
              color={isDark ? theme.colors.gray.dark[11] : theme.colors.gray[11]}
            />
          </AnimatedPressable>
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );
};

// ============================================================================
// AlertDialog.Title - Accessible title for screen readers
// ============================================================================

interface AlertDialogTitleProps extends Omit<HeadingProps, 'children'> {
  children: ReactNode;
  style?: HeadingProps['style'];
}

export const AlertDialogTitle = ({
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
}: AlertDialogTitleProps) => {
  const theme = useTheme();
  const isDark = useThemeMode() === 'dark';
  const dialogColors = isDark ? theme.colors.gray.dark : theme.colors.gray;

  return (
    <Heading
      asChild={asChild}
      size={size}
      weight={weight}
      align={align}
      color={color || dialogColors[12]}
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
// AlertDialog.Description - Accessible description
// ============================================================================

interface AlertDialogDescriptionProps extends Omit<TextProps, 'children'> {
  children: ReactNode;
  style?: TextProps['style'];
}

export const AlertDialogDescription = ({
  children,
  style = {},
  size = 3,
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
}: AlertDialogDescriptionProps) => {
  const theme = useTheme();
  const isDark = useThemeMode() === 'dark';
  const dialogColors = isDark ? theme.colors.gray.dark : theme.colors.gray;

  return (
    <Text
      asChild={asChild}
      size={size}
      weight={weight}
      align={align}
      color={color || dialogColors[11]}
      truncate={truncate}
      numberOfLines={numberOfLines}
      fontFamily={fontFamily}
      fontStyle={fontStyle}
      lineHeight={lineHeight || 20}
      letterSpacing={letterSpacing}
      textDecorationLine={textDecorationLine}
      opacity={opacity}
      style={[styles.description, style]}
      {...rest}
    >
      {children}
    </Text>
  );
};

// ============================================================================
// AlertDialog.Footer - iOS 26 equal-width pill action bar
// ============================================================================

interface AlertDialogFooterProps {
  children: ReactNode;
  /**
   * Button arrangement:
   * - `'equal'` (default): iOS 26 equal-width pill buttons side by side
   * - `'stacked'`: Full-width vertical pill stack (ideal for 3+ actions or long labels)
   * - `'row'`: Right-aligned compact row
   */
  layout?: 'equal' | 'stacked' | 'row';
  style?: StyleProp<ViewStyle>;
}

export const AlertDialogFooter = ({
  children,
  layout = 'equal',
  style,
}: AlertDialogFooterProps) => {
  if (layout === 'stacked') {
    return <View style={[styles.footerStacked, style]}>{children}</View>;
  }

  if (layout === 'row') {
    return <View style={[styles.footerRow, style]}>{children}</View>;
  }

  return (
    <View style={[styles.footerEqual, style]}>
      {React.Children.map(children, (child) => {
        if (!React.isValidElement(child)) return child;
        return <View style={styles.footerEqualItem}>{child}</View>;
      })}
    </View>
  );
};

// ============================================================================
// AlertDialog.Action - Action button (supports asChild without nested Buttons)
// ============================================================================

interface AlertDialogActionProps extends Omit<ButtonProps, 'children'> {
  children: ReactNode;
  asChild?: boolean;
  onPress?: () => void;
}

export const AlertDialogAction = ({
  children,
  asChild = true,
  onPress,
  radius = 'full',
  color,
  ...buttonProps
}: AlertDialogActionProps) => {
  const { onOpenChange } = useAlertDialog();
  const globalHaptics = useHaptics();

  const handlePress = () => {
    if (globalHaptics && (color === 'red' || color === 'ruby' || color === 'crimson')) {
      triggerHaptic('notificationWarning');
    }
    onPress?.();
    onOpenChange(false);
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
    <Button color={color} radius={radius} {...buttonProps} onPress={handlePress}>
      {children}
    </Button>
  );
};

// ============================================================================
// AlertDialog.Cancel - Cancel action (preserves caller onPress & supports asChild)
// ============================================================================

interface AlertDialogCancelProps extends Omit<ButtonProps, 'children'> {
  children?: ReactNode;
  asChild?: boolean;
}

export const AlertDialogCancel = ({
  children = 'Cancel',
  asChild = true,
  onPress,
  radius = 'full',
  ...buttonProps
}: AlertDialogCancelProps) => {
  const { onOpenChange } = useAlertDialog();

  const handlePress = (e: any) => {
    onPress?.(e);
    onOpenChange(false);
  };

  if (asChild && children && React.isValidElement(children)) {
    return React.cloneElement(children as React.ReactElement<any>, {
      onPress: (e: any) => {
        (children as any).props?.onPress?.(e);
        handlePress(e);
      },
    });
  }

  return (
    <Button variant="soft" color="gray" radius={radius} {...buttonProps} onPress={handlePress}>
      {children}
    </Button>
  );
};

// ============================================================================
// AlertDialog - Convenience component with iOS 26 squircle + pill footer
// ============================================================================

interface AlertDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: string;
  /** Optional surface material override (`'solid' | 'blur' | 'glass'`). */
  material?: SurfaceMaterial;
  cancel?: {
    label?: string;
    onPress?: () => void;
  };
  action?: {
    label: string;
    onPress: () => void;
    variant?: 'solid' | 'soft' | 'outline' | 'surface' | 'ghost';
    color?: Color | 'primary' | 'destructive';
  };
  children?: ReactNode;
}

export const AlertDialog = ({
  open,
  onOpenChange,
  title,
  description,
  material,
  cancel,
  action,
  children,
}: AlertDialogProps) => {
  const theme = useTheme();

  return (
    <AlertDialogRoot open={open} onOpenChange={onOpenChange}>
      <AlertDialogPortal>
        <AlertDialogOverlay />
        <AlertDialogContent material={material}>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
          {children}
          {(cancel || action) && (
            <AlertDialogFooter layout="equal">
              {cancel && (
                <AlertDialogCancel
                  variant="soft"
                  color="gray"
                  radius="full"
                  onPress={cancel.onPress}
                >
                  {cancel.label || 'Cancel'}
                </AlertDialogCancel>
              )}
              {action && (
                <AlertDialogAction
                  variant={action.variant || 'solid'}
                  radius="full"
                  color={
                    action.color === 'destructive'
                      ? 'red'
                      : !action.color || action.color === 'primary'
                        ? theme.accentColor
                        : action.color
                  }
                  onPress={action.onPress}
                >
                  {action.label}
                </AlertDialogAction>
              )}
            </AlertDialogFooter>
          )}
        </AlertDialogContent>
      </AlertDialogPortal>
    </AlertDialogRoot>
  );
};

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  centeringWrapper: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  content: {
    position: 'relative',
  },
  contentClip: {
    overflow: 'hidden',
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  description: {
    marginTop: 6,
    marginBottom: 4,
  },
  footerEqual: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
  },
  footerEqualItem: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
  },
  footerStacked: {
    flexDirection: 'column',
    gap: 10,
    marginTop: 20,
  },
});

// ============================================================================
// Export all AlertDialog components
// ============================================================================

export const AlertDialogComponent = {
  Root: AlertDialogRoot,
  Trigger: AlertDialogTrigger,
  Portal: AlertDialogPortal,
  Overlay: AlertDialogOverlay,
  Content: AlertDialogContent,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Footer: AlertDialogFooter,
  Action: AlertDialogAction,
  Cancel: AlertDialogCancel,
  AlertDialog: AlertDialog,
};

export type {
  AlertDialogRootProps,
  AlertDialogTriggerProps,
  AlertDialogPortalProps,
  AlertDialogOverlayProps,
  AlertDialogContentProps,
  AlertDialogTitleProps,
  AlertDialogDescriptionProps,
  AlertDialogFooterProps,
  AlertDialogActionProps,
  AlertDialogCancelProps,
  AlertDialogProps,
};

const AlertDialogExport = AlertDialogComponent;
export default AlertDialogExport;
