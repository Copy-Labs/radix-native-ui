import type { SizeInput } from '../../utils/size';
import React, { useState, Children, isValidElement, useMemo, useRef, useEffect } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  TextInput as RNTextInput,
  TextInputProps as RNTextInputProps,
  View,
} from 'react-native';
import { TextInput as RadixTextInputPrimitive, PrimitiveText } from '../primitives';
import { Slot } from '../utilities/Slot';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { getMotionDuration } from '../../theme/motion';
import { getColorAlpha, getColorScale, getGrayAlpha, getVariantColors } from '../../theme/color-helpers';
import { Color, RadiusSize } from '../../theme';
import { Flex } from '../layout/Flex';

const AnimatedLabelText = Animated.createAnimatedComponent(PrimitiveText);

// ============================================================================
// Types
// ============================================================================

interface TextAreaProps extends Omit<RNTextInputProps, 'multiline'> {
  /**
   * Color scheme
   */
  color?: Color;
  /**
   * Radius variant
   */
  radius?: RadiusSize;
  /**
   * Value of the textarea
   */
  value?: string;
  /**
   * Field appearance. The first three are the original variants.
   * @default 'outline'
   */
  variant?: 'surface' | 'soft' | 'outline' | 'filled' | 'underline' | 'floating';
  /**
   * Semantic state. When `error` is set it takes precedence.
   */
  status?: 'error' | 'success';
  /**
   * Helper / supporting text below the field.
   */
  message?: string;
  /**
   * Show a `value.length / maxLength` counter below the field.
   */
  counter?: boolean;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Callback when text changes
   */
  onChangeText?: (value: string) => void;
  /**
   * Placeholder text
   */
  placeholder?: string;
  /**
   * Label text displayed above
   */
  label?: string;
  /**
   * Error message displayed below
   */
  error?: string;
  /**
   * Whether disabled
   */
  disabled?: boolean;
  /**
   * Size variant
   */
  size?: SizeInput<1 | 2 | 3>;
  /**
   * Number of rows
   */
  rows?: number;
  /**
   * Auto-grow height as the user types (bounded by `minHeight` and `maxHeight`).
   * Ideal for chat and AI composers with leading/trailing `TextArea.Slot` actions.
   */
  autoGrow?: boolean;
  /**
   * Minimum height in pixels. Defaults to `44` when `autoGrow` is enabled, or `116` otherwise.
   */
  minHeight?: number;
  /**
   * Maximum height in pixels before scrolling. Defaults to `160` when `autoGrow` is enabled, or `220` otherwise.
   */
  maxHeight?: number;
  /**
   * Accessibility label
   */
  accessibilityLabel?: string;
  /**
   * Accessibility hint
   */
  accessibilityHint?: string;
  /**
   * Additional container style
   */
  style?: ViewStyle;
  /**
   * Orientation of the input container
   * @default 'vertical'
   */
  // orientation?: 'horizontal' | 'vertical';
  /**
   * Children (for compound component pattern with Root and Slot)
   */
  children?: React.ReactNode;
}

interface TextAreaSlotProps {
  /**
   * Side to position the slot (optional - auto-detected if not provided)
   * First slots = left, Last slots = right
   */
  side?: 'left' | 'right';
  /**
   * Color for the slot content
   */
  color?: Color;
  /**
   * Gap between slot and input
   */
  gap?: number;
  /**
   * Horizontal padding for the slot
   */
  paddingHorizontal?: number;
  /**
   * Left padding for the slot
   */
  paddingLeft?: number;
  /**
   * Right padding for the slot
   */
  paddingRight?: number;
  /**
   * Optional custom style for the slot
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Content to display in the slot
   */
  children: React.ReactNode;
}

// ============================================================================
// Slot Component
// ============================================================================

const TextAreaSlot = React.forwardRef<any, TextAreaSlotProps>(
  ({ side, color, gap, paddingHorizontal, paddingLeft, paddingRight, style, children, ...props }, ref) => {
    const theme = useTheme();
    const mode = useThemeMode();

    // Build slot style based on props
    const slotStyle: StyleProp<ViewStyle> = [
      style,
      {
        gap: gap !== undefined ? gap : undefined,
        paddingHorizontal: paddingHorizontal !== undefined ? paddingHorizontal : undefined,
        paddingLeft: paddingLeft !== undefined ? paddingLeft : undefined,
        paddingRight: paddingRight !== undefined ? paddingRight : undefined,
      },
    ];

    // Apply color if provided
    const coloredChild = useMemo(() => {
      if (!color || !isValidElement(children)) return children;

      return React.cloneElement(children as React.ReactElement<any>, {
        color: getColorScale(theme, color, mode)[9],
      });
    }, [children, color, theme, mode]);

    return (
      <Slot ref={ref} style={slotStyle} {...props}>
        {coloredChild}
      </Slot>
    );
  }
);

TextAreaSlot.displayName = 'TextAreaSlot';

// ============================================================================
// Root Component
// ============================================================================

interface TextAreaRootProps extends Omit<TextAreaProps, 'children'> {
  children?: React.ReactNode;
}

const TextAreaRoot = React.forwardRef<
  React.ComponentRef<typeof RNTextInput>,
  TextAreaRootProps
>(({ children, ...props }, ref) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const reducedMotion = useReducedMotion();
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);

  const {
    value,
    defaultValue,
    onChangeText,
    placeholder,
    label,
    error,
    disabled = false,
    color,
    highContrast = false,
    radius = 'medium',
    size = '2',
    variant = 'outline',
    status,
    message,
    counter = false,
    rows = 4,
    autoGrow = false,
    minHeight,
    maxHeight,
    onContentSizeChange,
    onFocus,
    onBlur,
    accessibilityLabel,
    accessibilityHint,
    style,
    // orientation = 'horizontal',
    ...rest
  } = props;

  // Process children to separate slots from textarea
  const { leftSlots, rightSlots } = useMemo(() => {
    const slotChildren: React.ReactNode[] = [];

    Children.forEach(children, (child) => {
      if (!isValidElement(child)) return;

      // Check if it's a TextAreaSlot
      if ((child.type as any)?.displayName === 'TextAreaSlot') {
        slotChildren.push(child);
      }
    });

    // Auto-detect side for slots without explicit side prop
    const leftSlots: React.ReactNode[] = [];
    const rightSlots: React.ReactNode[] = [];

    slotChildren.forEach((child) => {
      if (!isValidElement(child)) return;

      const childProps = child.props as TextAreaSlotProps;
      const explicitSide = childProps.side;

      if (explicitSide === 'left') {
        leftSlots.push(child);
      } else if (explicitSide === 'right') {
        rightSlots.push(child);
      } else {
        // First slot without explicit side goes left, rest go right
        const slotsWithoutExplicitSide = slotChildren.filter(
          (c) => isValidElement(c) && !((c.props as TextAreaSlotProps)?.side)
        );
        const currentIndex = slotsWithoutExplicitSide.indexOf(child);

        if (currentIndex === 0) {
          leftSlots.push(child);
        } else {
          rightSlots.push(child);
        }
      }
    });

    return { leftSlots, rightSlots };
  }, [children]);

  const [isFocused, setIsFocused] = useState(false);
  const [textValue, setTextValue] = useState(value ?? (typeof defaultValue === 'string' ? defaultValue : ''));
  useEffect(() => {
    if (value !== undefined) setTextValue(value);
  }, [value]);

  const resolvedMinHeight = minHeight ?? (autoGrow ? 44 : 116);
  const resolvedMaxHeight = maxHeight ?? (autoGrow ? 160 : 220);
  const [grownHeight, setGrownHeight] = useState<number>(resolvedMinHeight);

  useEffect(() => {
    if (autoGrow && textValue.length === 0) {
      setGrownHeight(resolvedMinHeight);
    }
  }, [autoGrow, textValue.length, resolvedMinHeight]);

  useEffect(() => {
    setGrownHeight((prev) => Math.min(resolvedMaxHeight, Math.max(resolvedMinHeight, prev)));
  }, [resolvedMinHeight, resolvedMaxHeight]);
  const hasValue = textValue.length > 0;
  const labelAnim = useRef(new Animated.Value(hasValue ? 1 : 0)).current;
  useEffect(() => {
    const duration = getMotionDuration(theme.motion.timings.field.duration, reducedMotion);
    const target = isFocused || hasValue ? 1 : 0;
    if (duration === 0) {
      labelAnim.setValue(target);
      return;
    }
    const anim = Animated.timing(labelAnim, {
      toValue: target,
      duration,
      easing: theme.motion.timings.field.easing,
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [isFocused, hasValue, labelAnim, reducedMotion, theme.motion.timings.field.duration, theme.motion.timings.field.easing]);

  const handleChangeText = (text: string) => {
    setTextValue(text);
    onChangeText?.(text);
  };

  const activeColor = color || theme.accentColor;
  const neutralColor = color ?? 'gray';
  const radii = theme.radii[radius] ?? theme.radii.medium;
  const selectedRadius = radius || theme.radius;
  const baseVariant: 'soft' | 'outline' | 'surface' =
    variant === 'soft' || variant === 'outline' || variant === 'surface'
      ? variant
      : variant === 'filled'
        ? 'soft'
        : 'outline';
  const variantColors = getVariantColors(theme, activeColor, mode, baseVariant, highContrast);
  const accentColorScale = getColorScale(theme, activeColor, mode);

  // Size values (fixed height for textarea)
  const getSizeValues = () => {
    switch (Number(size)) {
      case 1:
        return {
          fontSize: theme.typography.fontSizes[4].fontSize,
          padding: theme.space[2],
          height: 100,
        };
      case 3:
        return {
          fontSize: theme.typography.fontSizes[6].fontSize,
          padding: theme.space[4],
          height: 140,
        };
      case 2:
      default:
        return {
          fontSize: theme.typography.fontSizes[5].fontSize,
          padding: theme.space[3],
          height: 120,
        };
    }
  };

  const sizeValues = getSizeValues();

  const containerStyle: ViewStyle = {
    gap: theme.space[2],
  };

  // HTML mockup label: 13px, font-weight 600, color #6e6e73 (warm muted gray)
  const labelStyle = {
    color: isDark ? '#a1a1a1' : '#6e6e73',
    fontSize: 13,
    fontWeight: '600' as const,
  };

  // Match the HTML mockup 1:1: 14px radius, translucent fills, soft focus ring.
  // The HTML uses --radius: 14px which maps to radii[7] = 14.
  const isModern = true;
  const isUnderline = variant === 'underline';
  const isFloating = variant === 'floating';
  const effectiveStatus = error ? 'error' : status;
  const statusColor =
    effectiveStatus === 'error'
      ? theme.colors.ruby[9]
      : effectiveStatus === 'success'
        ? theme.colors.green[9]
        : undefined;
  const accentLine = statusColor ?? accentColorScale['9'];
  // Match the HTML mockup 1:1: 14px radius, translucent fills, soft focus ring.
  // The HTML uses --radius: 14px. When the component's radius prop is explicitly set,
  // use theme.radii[radius]; otherwise default to 14px to match the mockup.
  const modernRadius = radius && radius !== 'medium' ? theme.radii[radius] : 14;
  const modernFontSize = theme.typography.fontSizes[Number(size) === 1 ? 2 : Number(size) === 3 ? 4 : 3].fontSize;
  const surfaceFill = isDark ? grayScale[1] : '#ffffff';
  // HTML mockup uses translucent fills that feel premium:
  // Light: --fill: rgba(120, 120, 128, 0.10) for filled, rgba(60, 60, 67, 0.16) for outline border
  // Dark:  --fill: rgba(255,255,255,0.07) for filled, rgba(255,255,255,0.16) for outline border
  const fieldFill = isUnderline
    ? 'transparent'
    : isFloating || variant === 'outline' || isFocused
      ? surfaceFill
      : variant === 'surface' || variant === 'soft'
        ? variantColors.backgroundColor
        : isDark
          ? 'rgba(255,255,255,0.07)'
          : 'rgba(120,120,128,0.10)';
  // HTML mockup border: rgba(60, 60, 67, 0.16) light / rgba(255,255,255,0.16) dark
  const fieldBorder = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(60,60,67,0.16)';
  // HTML mockup focus ring: rgba(0, 122, 255, 0.14) — a very soft, diffused accent ring
  // Error/success rings use soft translucent colors, not solid theme colors:
  // Error: rgba(255, 59, 48, 0.12) — matches web-native box-shadow
  // Success: rgba(52, 199, 89, 0.12) — matches web-native box-shadow
  const ringColor =
    effectiveStatus === 'error'
      ? 'rgba(255,59,48,0.12)'
      : effectiveStatus === 'success'
        ? 'rgba(52,199,89,0.12)'
        : statusColor ?? (isDark ? 'rgba(10,132,255,0.18)' : 'rgba(0,122,255,0.14)');

  const resolvedBorderRadius = isModern
    ? isUnderline
      ? 0
      : modernRadius
    : selectedRadius === 'full'
      ? theme.radii.large
      : radii;
  const useContinuousCurve = !isUnderline && radius !== 'full' && resolvedBorderRadius > 0;

  const inputContainerStyle: ViewStyle = {
    width: '100%',
    position: 'relative',
    flexDirection: 'row',
    alignItems: autoGrow ? 'center' : 'flex-start',
    justifyContent: 'space-between',
    borderWidth: isModern ? 0 : variant === 'soft' ? 1.4 : 2,
    borderColor: isModern ? 'transparent' : isFocused ? accentColorScale['8'] : 'transparent',
    backgroundColor: isModern ? fieldFill : isDark ? grayAlpha['2'] : variantColors.backgroundColor,
    borderRadius: resolvedBorderRadius,
    ...(useContinuousCurve ? { borderCurve: 'continuous' as const } : null),
    opacity: disabled ? 0.6 : 1,
  };

  const ringStyle: ViewStyle = {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderWidth: isUnderline ? 0 : 3,
    borderColor: ringColor,
    borderRadius: modernRadius + 3,
    ...(useContinuousCurve ? { borderCurve: 'continuous' as const } : null),
    opacity: isFocused || statusColor ? 1 : 0,
    pointerEvents: 'none',
  };

  const inputInnerContainerStyle = {
    flex: 1,
    overflow: 'hidden' as const,
    borderWidth: isUnderline ? undefined : 1,
    borderColor: isFocused || statusColor
      ? accentLine
      : variant === 'outline' || variant === 'floating' || variant === 'surface' || variant === 'soft'
        ? fieldBorder
        : 'transparent',
    // For underline variant, only the bottom border is visible;
    // for other variants, all 4 borders are drawn (borderWidth: 1 above).
    // Do NOT set borderBottomWidth to 0 for non-underline — that cuts off the bottom border.
    ...(isUnderline
      ? {
          borderBottomWidth: 1,
          borderBottomColor: isFocused || statusColor ? accentLine : fieldBorder,
        }
      : {}),
    borderRadius: resolvedBorderRadius,
    ...(useContinuousCurve ? { borderCurve: 'continuous' as const } : null),
    paddingLeft: isModern ? (isUnderline ? 0 : 8) : undefined,
    paddingRight: isModern ? (isUnderline ? 0 : 20) : undefined,
    paddingVertical: isModern ? 0 : undefined,
  };

  const inputStyle = {
    fontSize: isModern ? modernFontSize : sizeValues.fontSize,
    color: isModern ? grayScale[12] : neutralColor !== 'gray' ? variantColors.textColor : grayScale[12],
    padding: isModern ? 0 : sizeValues.padding,
    paddingLeft: isModern ? (isUnderline ? 0 : isFloating ? 8 : 8) : undefined,
    paddingRight: isModern ? (isUnderline ? 0 : isFloating ? 20 : 20) : undefined,
    paddingTop: isModern ? (isUnderline ? 8 : isFloating ? 22 : autoGrow ? 10 : 13) : undefined,
    paddingBottom: isModern ? (isUnderline ? 12 : isFloating ? 8 : autoGrow ? 10 : 13) : undefined,
    textAlignVertical: autoGrow ? ('center' as const) : ('top' as const),
    minHeight: resolvedMinHeight,
    maxHeight: resolvedMaxHeight,
    ...(autoGrow ? { height: grownHeight } : null),
  };

  // HTML mockup helper text: 12px, color #8e8e93 (tertiary gray)
  const messageColor = statusColor ?? (isDark ? '#7d7d82' : '#8e8e93');
  const errorStyle = {
    color: messageColor,
    fontSize: 12,
  };
  const helperRowStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space[2],
  };
  const counterStyle = {
    color: isDark ? '#7d7d82' : '#8e8e93',
    fontSize: 12,
  };
  const floatingLabelStyle = {
    position: 'absolute' as const,
    // Floating label left position matches the text's left padding (8px) so the label
    // sits where the text starts before focus, and stays aligned after focus.
    left: 8,
    top: isFloating ? 16 : 21,
    color: isFocused ? accentLine : (isDark ? '#7d7d82' : '#8e8e93'),
    fontSize: modernFontSize,
    fontWeight: '500' as const,
    // Match web-native: transform-origin: left top — scales down from the top-left corner,
    // keeping the left edge anchored, so no translateX compensation is needed.
    transformOrigin: 'left top',
    transform: [
      { translateY: labelAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -11] }) },
      { scale: labelAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.75] }) },
    ],
  };

  return (
    <View style={[styles.container, containerStyle, style]}>
      {label && !isFloating && (
        <PrimitiveText style={labelStyle} accessibilityLabel={accessibilityLabel}>
          {label}
        </PrimitiveText>
      )}
      <View style={inputContainerStyle}>
        {isModern && !isUnderline && <View style={ringStyle} pointerEvents="none" />}
        <Flex align={'stretch'} direction={'row'} style={inputInnerContainerStyle}>
          {label && isFloating && (
            <AnimatedLabelText style={floatingLabelStyle} pointerEvents="none">
              {label}
            </AnimatedLabelText>
          )}
          {/* Left Slots */}
          {leftSlots.length > 0 && (
            <View style={styles.leftSlots}>
              {leftSlots.map((child, index) =>
                isValidElement(child)
                  ? React.cloneElement(child as React.ReactElement<any>, {
                      key: index,
                      side: 'left',
                    })
                  : child
              )}
            </View>
          )}

          {/* TextArea Input */}
          <Flex direction={'row'} style={{ flex: 1 }} wrap={'wrap'}>
            <RadixTextInputPrimitive
              ref={ref}
              value={value}
              onChangeText={handleChangeText}
              placeholder={placeholder}
              placeholderTextColor={isModern ? (isDark ? '#7d7d82' : '#8e8e93') : neutralColor !== 'gray' ? theme.colors[neutralColor][12] + '99' : grayScale[9]}
              editable={!disabled}
              multiline={true}
              accessibilityLabel={accessibilityLabel || label}
              accessibilityHint={accessibilityHint}
              accessibilityState={{ disabled }}
              style={[styles.input, inputStyle]}
              onContentSizeChange={(e) => {
                if (autoGrow) {
                  const measured = e.nativeEvent?.contentSize?.height;
                  if (typeof measured === 'number' && !Number.isNaN(measured)) {
                    const pad = isUnderline ? 20 : isFloating ? 30 : 20;
                    const next = Math.min(
                      resolvedMaxHeight,
                      Math.max(resolvedMinHeight, Math.ceil(measured + pad))
                    );
                    setGrownHeight((prev) => (prev === next ? prev : next));
                  }
                }
                onContentSizeChange?.(e);
              }}
              onFocus={(e) => {
                setIsFocused(true);
                onFocus?.(e);
              }}
              onBlur={(e) => {
                setIsFocused(false);
                onBlur?.(e);
              }}
              {...rest}
            />
          </Flex>

          {/* Right Slots */}
          {rightSlots.length > 0 && (
            <View style={styles.rightSlots}>
              {rightSlots.map((child, index) =>
                isValidElement(child)
                  ? React.cloneElement(child as React.ReactElement<any>, {
                      key: index,
                      side: 'right',
                    })
                  : child
              )}
            </View>
          )}
        </Flex>
      </View>
      {(error || message || counter) && (
        <View style={helperRowStyle}>
          {error || message ? (
            <PrimitiveText style={errorStyle} accessibilityRole={effectiveStatus === 'error' ? 'alert' : undefined}>
              {error || message}
            </PrimitiveText>
          ) : (
            <View />
          )}
          {counter && (
            <PrimitiveText style={counterStyle}>
              {`${textValue.length}${typeof rest.maxLength === 'number' ? ` / ${rest.maxLength}` : ''}`}
            </PrimitiveText>
          )}
        </View>
      )}
    </View>
  );
});

TextAreaRoot.displayName = 'TextAreaRoot';

// ============================================================================
// Main TextArea Component
// ============================================================================

interface TextAreaCompoundComponent extends React.ForwardRefExoticComponent<TextAreaProps> {
  Root: typeof TextAreaRoot;
  Slot: typeof TextAreaSlot;
}

const TextArea = React.forwardRef<
  React.ComponentRef<typeof RNTextInput>,
  TextAreaProps
>((props, ref) => {
  return <TextAreaRoot ref={ref} {...props} />;
}) as TextAreaCompoundComponent;

TextArea.displayName = 'TextArea';

// ============================================================================
// Compound Components
// ============================================================================

TextArea.Root = TextAreaRoot;
TextArea.Slot = TextAreaSlot;

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  leftSlots: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  rightSlots: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  input: {
    minWidth: '100%',
    // width: '100%', // Using width causes the text to overflow the input field on android.
    // minHeight: 100,
  },
});

export { TextArea, TextAreaRoot, TextAreaSlot };
export type { TextAreaProps, TextAreaSlotProps };
