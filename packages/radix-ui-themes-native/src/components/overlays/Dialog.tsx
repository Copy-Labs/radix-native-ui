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
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useWebOverlayKeybindings } from '../../hooks/useWebOverlayKeybindings';
import { useOverlayPopInAnimation } from '../../hooks/useOverlayPopInAnimation';
import { ModalOverlayHost } from './ModalOverlayHost';
import { Text } from '../typography';
import { Heading } from '../typography/Heading';
import { Button, type ButtonProps } from '../forms/Button';
import { getGrayAlpha } from '../../theme/color-helpers';
import { getMotionDuration } from '../../theme/motion';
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
  onOpenChange: (open: boolean) => void;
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
// Dialog.Root - Main component that manages state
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
    () => ({ open, onOpenChange: handleOpenChange, colors, grayAlpha, radii }),
    [open, handleOpenChange, colors, grayAlpha, radii]
  );

  return <DialogContext.Provider value={contextValue}>{children}</DialogContext.Provider>;
};

// ============================================================================
// Dialog.Trigger - The button that opens the dialog
// ============================================================================

interface DialogTriggerProps {
  children: ReactNode;
  asChild?: boolean;
}

export const DialogTrigger = ({ children, asChild = true }: DialogTriggerProps) => {
  const { onOpenChange } = useDialog();

  const handlePress = () => {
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
  const { open, onOpenChange } = useDialog();

  return (
    <Modal
      transparent
      visible={open}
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

  const opacity = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  useEffect(() => {
    const duration = getMotionDuration(theme.motion.timings.popover.duration, reducedMotion);
    if (!open || duration === 0) {
      opacity.setValue(open ? 1 : 0);
      return;
    }
    opacity.setValue(0);
    const anim = Animated.timing(opacity, {
      toValue: 1,
      duration,
      easing: theme.motion.timings.popover.easing,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [open, reducedMotion, opacity, theme.motion.timings.popover.duration, theme.motion.timings.popover.easing]);

  const overlayColor = isDark ? 'rgba(0, 0, 0, 0.62)' : 'rgba(0, 0, 0, 0.45)';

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
// Size configuration matching radix-ui-themes
// ============================================================================

const getSizeStyles = (size: 1 | 2 | 3 | 4, space: SpaceScale, radii: RadiusScale) => {
  const sizeConfig = {
    1: {
      paddingHorizontal: space[4],
      paddingVertical: space[4],
      radius: Math.max(14, radii.medium),
    },
    2: {
      paddingHorizontal: space[5],
      paddingVertical: space[5],
      radius: Math.max(18, radii.large),
    },
    3: {
      paddingHorizontal: space[5],
      paddingVertical: space[5],
      radius: Math.max(20, radii.large),
    },
    4: {
      paddingHorizontal: space[6],
      paddingVertical: space[6],
      radius: Math.max(22, radii.large),
    },
  };
  return sizeConfig[size];
};

// ============================================================================
// Dialog.Content - Centered, keyboard-avoiding dialog surface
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
  const { open, onOpenChange, grayAlpha, radii } = useDialog();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const popInStyle = useOverlayPopInAnimation(open, { initialScale: 0.94 });

  const sizeStyles = getSizeStyles(size, theme.space, radii);
  const shadow = getShadow(6, isDark);
  const resolvedMaterial = useResolvedSurfaceMaterial(material);
  const isTranslucent = resolvedMaterial !== 'solid';

  const handleClose = () => {
    onOpenChange(false);
  };

  const maxWidth = size <= 2 ? Math.min(screenWidth - 40, 420) : Math.min(screenWidth - 32, 520);
  const maxHeight = Math.max(240, Math.round(screenHeight * 0.82));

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
          popInStyle,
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
            pressedScale={0.92}
            pressedOpacity={0.8}
            animationDuration={90}
            hapticFeedback={false}
            style={[
              styles.closeButton,
              {
                backgroundColor: grayAlpha[3],
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Close dialog"
          >
            <XIcon
              width={13}
              height={13}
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
      style={[style]}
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
// Dialog.Close - Button to close the dialog
// ============================================================================

interface DialogCloseProps extends Omit<ButtonProps, 'children'> {
  children?: ReactNode;
  asChild?: boolean;
}

export const DialogClose = ({
  children,
  asChild = true,
  ...buttonProps
}: DialogCloseProps) => {
  const { onOpenChange } = useDialog();

  const handlePress = () => {
    onOpenChange(false);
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
    <Button variant={'soft'} {...buttonProps} onPress={handlePress}>
      {children || 'Close'}
    </Button>
  );
};

// ============================================================================
// Dialog.Action - Action button
// ============================================================================

interface DialogActionProps extends Omit<ButtonProps, 'children'> {
  children: ReactNode;
  onPress?: () => void;
}

export const DialogAction = ({ children, onPress, ...buttonProps }: DialogActionProps) => {
  const { onOpenChange } = useDialog();

  const handlePress = () => {
    onPress?.();
    onOpenChange(false);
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
    top: 12,
    right: 12,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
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
  DialogCloseProps,
  DialogActionProps,
};
