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
import type { BaseColorScale, ColorScale, RadiusScale, SpaceScale } from '../../theme';
import { getShadow } from '../../theme/shadows';
import type { HeadingProps } from '../typography/Heading';
import type { TextProps } from '../typography/Text';

// ============================================================================
// Dialog Context
// ============================================================================

interface DialogContextValue {
  open: boolean;
  mounted: boolean;
  onOpenChange: (open: boolean) => void;
  onExitComplete: () => void;
  colors: ColorScale | BaseColorScale;
  grayAlpha: ReturnType<typeof getGrayAlpha>;
  radii: RadiusScale;
}

const DialogContext = createContext<DialogContextValue | null>(null);

const useDialog = () => {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error('Dialog components must be used within a Dialog.Root');
  }
  return context;
};

// ============================================================================
// Dialog.Root - Main component that manages state & smooth exit lifecycle
// ============================================================================

interface DialogRootProps {
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const DialogRoot = ({
  children,
  open: controlledOpen,
  onOpenChange,
}: DialogRootProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const reducedMotion = useReducedMotion();

  // Keep the Modal mounted briefly while closing so exit animations complete smoothly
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
    // Safety net if Portal has no Content to report exit completion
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

  return <DialogContext.Provider value={contextValue}>{children}</DialogContext.Provider>;
};

// ============================================================================
// Dialog.Trigger - The button that opens the dialog
// ============================================================================

interface DialogTriggerProps {
  children: ReactNode;
  asChild?: boolean;
  hapticFeedback?: boolean;
}

export const DialogTrigger = ({
  children,
  asChild = true,
  hapticFeedback = true,
}: DialogTriggerProps) => {
  const { onOpenChange } = useDialog();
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
// Dialog.Portal - Renders content at root level using Modal
// ============================================================================

interface DialogPortalProps {
  children: ReactNode;
  hostId?: string;
}

export const DialogPortal = ({ children }: DialogPortalProps) => {
  const { open, mounted, onOpenChange } = useDialog();

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      statusBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={() => onOpenChange(false)}
    >
      <ModalOverlayHost active={open}>{children}</ModalOverlayHost>
    </Modal>
  );
};

// ============================================================================
// Dialog.Overlay - The backdrop that dims the background
// ============================================================================

interface DialogOverlayProps {
  style?: StyleProp<ViewStyle>;
}

export const DialogOverlay = ({ style }: DialogOverlayProps) => {
  const { open, onOpenChange } = useDialog();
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
    <TouchableWithoutFeedback onPress={() => onOpenChange(false)}>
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
// Size configuration matching iOS 26 continuous squircle proportions
// ============================================================================

const getSizeStyles = (size: 1 | 2 | 3 | 4, _space: SpaceScale, radii: RadiusScale) => {
  const sizeConfig = {
    1: {
      paddingHorizontal: 18,
      paddingVertical: 18,
      radius: Math.max(22, radii.large),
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
// Dialog.Content - Centered, keyboard-avoiding iOS 26 squircle dialog surface
// ============================================================================

interface DialogContentProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  hideCloseButton?: boolean;
  size?: 1 | 2 | 3 | 4;
  /** Optional surface material override (`'solid' | 'blur' | 'glass'`). Inherits from `ThemeProvider`. */
  material?: SurfaceMaterial;
}

export const DialogContent = ({
  children,
  style,
  hideCloseButton = false,
  size = 2,
  material,
}: DialogContentProps) => {
  const { open, onOpenChange, onExitComplete, radii } = useDialog();
  const theme = useTheme();
  const mode = useThemeMode();
  const reducedMotion = useReducedMotion();
  const isDark = mode === 'dark';
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  // Signature iOS alert over-scale spring settle (1.08 -> 1) + crisp 150ms exit (matches AlertDialog)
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

  const maxWidth = size <= 2 ? Math.min(screenWidth - 40, 400) : Math.min(screenWidth - 32, 500);
  const maxHeight = Math.max(240, Math.round(screenHeight * 0.82));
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
// Dialog.Title - Accessible title for screen readers
// ============================================================================

interface DialogTitleProps extends Omit<HeadingProps, 'children'> {
  children: ReactNode;
  style?: HeadingProps['style'];
}

export const DialogTitle = ({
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
}: DialogTitleProps) => {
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
      style={[align === 'center' ? undefined : styles.titleTrailingSafe, style]}
      {...rest}
    >
      {children}
    </Heading>
  );
};

// ============================================================================
// Dialog.Description - Accessible description
// ============================================================================

interface DialogDescriptionProps extends Omit<TextProps, 'children'> {
  children: ReactNode;
  style?: TextProps['style'];
}

export const DialogDescription = ({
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
}: DialogDescriptionProps) => {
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
// Dialog.Footer - Concentric action row for iOS 26 pill or aligned actions
// ============================================================================

interface DialogFooterProps {
  children: ReactNode;
  /**
   * Button arrangement:
   * - `'equal'` (default): iOS 26 equal-width horizontal pill action bar
   * - `'row'`: Right-aligned compact action row
   * - `'stacked'`: Full-width vertical action stack
   */
  layout?: 'equal' | 'row' | 'stacked';
  style?: StyleProp<ViewStyle>;
}

export const DialogFooter = ({ children, layout = 'equal', style }: DialogFooterProps) => {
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
// Dialog.Close - Button to close the dialog
// ============================================================================

interface DialogCloseProps extends Omit<ButtonProps, 'children'> {
  children?: ReactNode;
  asChild?: boolean;
}

export const DialogClose = ({
  children,
  asChild = true,
  onPress,
  radius = 'full',
  ...buttonProps
}: DialogCloseProps) => {
  const { onOpenChange } = useDialog();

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
      {children || 'Close'}
    </Button>
  );
};

// ============================================================================
// Dialog.Action - Action button
// ============================================================================

interface DialogActionProps extends Omit<ButtonProps, 'children'> {
  children: ReactNode;
  asChild?: boolean;
  onPress?: () => void;
}

export const DialogAction = ({
  children,
  asChild = true,
  onPress,
  radius = 'full',
  ...buttonProps
}: DialogActionProps) => {
  const { onOpenChange } = useDialog();

  const handlePress = () => {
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
    <Button radius={radius} {...buttonProps} onPress={handlePress}>
      {children}
    </Button>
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
    paddingHorizontal: 20,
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
  titleTrailingSafe: {
    paddingRight: 34,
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
// Export all Dialog components
// ============================================================================

export const Dialog = {
  Root: DialogRoot,
  Trigger: DialogTrigger,
  Portal: DialogPortal,
  Overlay: DialogOverlay,
  Content: DialogContent,
  Title: DialogTitle,
  Description: DialogDescription,
  Footer: DialogFooter,
  Close: DialogClose,
  Action: DialogAction,
};

export type {
  DialogRootProps,
  DialogTriggerProps,
  DialogPortalProps,
  DialogOverlayProps,
  DialogContentProps,
  DialogTitleProps,
  DialogDescriptionProps,
  DialogFooterProps,
  DialogCloseProps,
  DialogActionProps,
};
