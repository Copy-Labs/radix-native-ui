import type { SizeInput } from '../../utils/size';
import React, { Children, isValidElement, useMemo, useRef, useEffect } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  TextInput as RNTextInput,
  type KeyboardType,
  View,
  KeyboardTypeOptions,
  TextInputProps,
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

interface TextFieldProps extends TextInputProps {
  /**
   * Color scheme for the text field
   * @default undefined (uses theme's accentColor)
   */
  color?: Color;
  /**
   * Radius variant
   * @default 'medium'
   */
  radius?: RadiusSize;
  /**
   * The value of the text input
   */
  value?: string;
  /**
   * Field appearance. The first three are the original variants; the rest are
   * the modern, Apple-inspired additions.
   * @default 'outline'
   */
  variant?: 'surface' | 'soft' | 'outline' | 'filled' | 'underline' | 'floating' | 'search';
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
   * Large hero text — intended for the `underline` variant on single-input screens.
   */
  largeText?: boolean;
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
   * Label text displayed above the input
   */
  label?: string;
  /**
   * Error message displayed below the input
   */
  error?: string;
  /**
   * Whether the input is disabled
   */
  disabled?: boolean;
  /**
   * Size variant
   * @default 2
   */
  size?: SizeInput<1 | 2 | 3>;
  /**
   * Whether this is a multiline input
   */
  multiline?: boolean;
  /**
   * Whether to hide text input (password mode)
   */
  secureTextEntry?: boolean;
  /**
   * Keyboard type
   * @default 'default'
   */
  keyboardType?: KeyboardTypeOptions;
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
   * Children (for compound component pattern with Root and Slot)
   */
  children?: React.ReactNode;
}

interface TextFieldSlotProps {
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
// Utility: Get TextInput child from children
// ============================================================================

function getTextInputChild(children: React.ReactNode): React.ReactNode | null {
  let textInputChild: React.ReactNode | null = null;

  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;

    // Check if it's a TextInput primitive or RNTextInput
    if (
      child.type === RadixTextInputPrimitive ||
      child.type === RNTextInput ||
      (child.type as any)?.displayName === 'TextInput' ||
      (child.props as any)?.['data-textinput'] === true
    ) {
      textInputChild = child;
    }
  });

  return textInputChild;
}

// ============================================================================
// Slot Component
// ============================================================================

const TextFieldSlot = React.forwardRef<any, TextFieldSlotProps>(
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

TextFieldSlot.displayName = 'TextFieldSlot';

// ============================================================================
// Root Component
// ============================================================================

interface TextFieldRootProps extends Omit<TextFieldProps, 'children'> {
  children?: React.ReactNode;
}

const TextFieldRoot = React.forwardRef<
  React.ComponentRef<typeof RNTextInput>,
  TextFieldRootProps
>(({ children, ...props }, ref) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const reducedMotion = useReducedMotion();
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);

  // Destructure props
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
    variant = 'soft',
    status,
    message,
    counter = false,
    largeText = false,
    multiline = false,
    secureTextEntry = false,
    keyboardType = 'default',
    accessibilityLabel,
    accessibilityHint,
    style,
    ...rest
  } = props;
  const activeColor = color || theme.accentColor;
  const radii = theme.radii[radius] ?? theme.radii.medium;
  const selectedRadius = radius || theme.radius;
  // Modern variants follow the provider accent; legacy variants keep gray as
  // their neutral default so existing apps don't change appearance.
  const neutralColor = color ?? 'gray';
  const baseVariant: 'soft' | 'outline' | 'surface' =
    variant === 'soft' || variant === 'outline' || variant === 'surface'
      ? variant
      : variant === 'filled' || variant === 'search'
        ? 'soft'
        : 'outline';
  const variantColors = getVariantColors(theme, activeColor, mode, baseVariant, highContrast || false);
  const [isFocused, setIsFocused] = React.useState(false);

  // Track the text so the floating label can lift on fill even in uncontrolled
  // usage (where the `value` prop is absent).
  const [textValue, setTextValue] = React.useState(value ?? (typeof defaultValue === 'string' ? defaultValue : ''));
  useEffect(() => {
    if (value !== undefined) setTextValue(value);
  }, [value]);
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

  const sizeValues = useMemo(
    () => {
      switch (Number(size)) {
        case 1:
          return {
            fontSize: theme.typography.fontSizes[4].fontSize,
            paddingVertical: theme.space[2],
            paddingHorizontal: theme.space[3],
            borderRadius: selectedRadius === 'full' ? 9999 : radii,
            height: multiline ? undefined : 36,
            slotPadding: theme.space[1],
          };
        case 3:
          return {
            fontSize: theme.typography.fontSizes[6].fontSize,
            paddingVertical: theme.space[4],
            paddingHorizontal: theme.space[4],
            borderRadius: selectedRadius === 'full' ? 9999 : radii,
            height: multiline ? undefined : 56,
            slotPadding: theme.space[3],
          };
        case 2:
        default:
          return {
            fontSize: theme.typography.fontSizes[5].fontSize,
            paddingVertical: theme.space[3],
            paddingHorizontal: theme.space[3],
            borderRadius: selectedRadius === 'full' ? 9999 : radii,
            height: multiline ? undefined : 44,
            slotPadding: theme.space[2],
          };
      }
    },
    [size, theme.typography.fontSizes, theme.space, selectedRadius, radii, multiline]
  );
  const defaultSlotPadding = sizeValues.slotPadding;

  // Process children to separate slots from text input
  const { leftSlots, rightSlots, textInput } = useMemo(() => {
    const slotChildren: React.ReactNode[] = [];
    let textInputChild: React.ReactNode | null = null;

    Children.forEach(children, (child, index) => {
      if (!isValidElement(child)) return;

      // Check if it's a TextFieldSlot
      if ((child.type as any)?.displayName === 'TextFieldSlot') {
        slotChildren.push(child);
        return;
      }

      // Check if it's a TextInput primitive or RNTextInput
      if (
        child.type === RadixTextInputPrimitive ||
        child.type === RNTextInput ||
        (child.type as any)?.displayName === 'TextInput' ||
        (child.props as any)?.['data-textinput'] === true
      ) {
        textInputChild = child;
        return;
      }
    });

    // Auto-detect side for slots without explicit side prop
    const leftSlots: React.ReactNode[] = [];
    const rightSlots: React.ReactNode[] = [];

    slotChildren.forEach((child, index) => {
      if (!isValidElement(child)) return;

      const childProps = child.props as TextFieldSlotProps;
      const explicitSide = childProps.side;

      if (explicitSide === 'left') {
        leftSlots.push(child);
      } else if (explicitSide === 'right') {
        rightSlots.push(child);
      } else {
        // Auto-detect: first half = left, second half = right
        // For simplicity, we'll use index-based logic
        // First slot without explicit side goes left, last goes right
        const totalSlotsWithoutExplicitSide = slotChildren.filter(
          (c) => isValidElement(c) && !((c.props as TextFieldSlotProps)?.side)
        ).length;

        if (index === 0) {
          leftSlots.push(child);
        } else {
          rightSlots.push(child);
        }
      }
    });

    return { leftSlots, rightSlots, textInput: textInputChild };
  }, [children]);

  const containerStyle: ViewStyle = {
    gap: sizeValues.paddingVertical / 2 || theme.space[1],
  };

  // HTML mockup label: 13px, font-weight 600, color #6e6e73 (warm muted gray)
  const labelStyle = {
    color: isDark ? '#a1a1a1' : '#6e6e73',
    fontSize: 13,
    fontWeight: '600' as const,
  };

  // Modern variants follow the web-native design 1:1: 48px height, 16px text,
  // 16px horizontal padding, 12px theme radius, one hairline and a 3px focus
  // ring (drawn as an overlay so focus never shifts layout).
  // All variants share the web-native geometry; only surface/border semantics
  // differ. Keeping one geometry is what makes web and native pixel-identical.
  const isUnderline = variant === 'underline';
  const isFloating = variant === 'floating';
  const isSearch = variant === 'search';
  const effectiveStatus = error ? 'error' : status;
  const statusColor =
    effectiveStatus === 'error'
      ? theme.colors.ruby[9]
      : effectiveStatus === 'success'
        ? theme.colors.green[9]
        : undefined;
  const accentLine = statusColor ?? theme.colors[activeColor]['9'];
  // Match the HTML mockup 1:1: 14px radius, translucent fills, soft focus ring.
  // The HTML uses --radius: 14px. When the component's radius prop is explicitly set,
  // use theme.radii[radius]; otherwise default to 14px to match the mockup.
  const modernRadius = radius && radius !== 'medium' ? theme.radii[radius] : 14;
  const fieldRadius = isUnderline ? 0 : isSearch ? 9999 : modernRadius;
  const modernFontSize = largeText
    ? 38
    : theme.typography.fontSizes[Number(size) === 1 ? 2 : Number(size) === 3 ? 4 : 3].fontSize;
  const modernHeight = largeText ? 64 : Number(size) === 1 ? 40 : Number(size) === 3 ? 56 : 48;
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

  const inputContainerBorderColor = () => {
    return 'transparent';
  };

  const inputContainerStyle: ViewStyle = {
    width: '100%',
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 0,
    borderColor: inputContainerBorderColor(),
    backgroundColor: fieldFill,
    borderRadius: fieldRadius,
    ...(selectedRadius !== 'full' && !isSearch && fieldRadius > 0
      ? { borderCurve: 'continuous' as const }
      : null),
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
    borderRadius: isSearch ? 9999 : modernRadius + 3,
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
    borderRadius: fieldRadius,
    ...(selectedRadius !== 'full' && !isSearch && fieldRadius > 0
      ? { borderCurve: 'continuous' as const }
      : null),
    paddingLeft: isUnderline ? 2 : 8,
    paddingRight: isUnderline ? 2 : 20,
    paddingVertical: 0,
  };

  const inputStyle = {
    fontSize: modernFontSize,
    fontWeight: largeText ? ('600' as const) : undefined,
    letterSpacing: largeText ? -0.9 : undefined,
    color: grayScale[12],
    paddingLeft: isUnderline ? 2 : 8,
    paddingRight: isUnderline ? 2 : 20,
    paddingVertical: isUnderline ? 8 : isFloating ? 0 : 13,
    paddingTop: isFloating ? 22 : isUnderline ? 8 : undefined,
    paddingBottom: isFloating ? 8 : undefined,
    height: modernHeight + (isFloating ? 8 : 0),
    textAlignVertical: 'center' as const,
    borderRadius: fieldRadius,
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
    left: 16,
    top: largeText ? 26 : (isFloating ? 16 : 21),
    color: isFocused ? accentLine : (isDark ? '#7d7d82' : '#8e8e93'),
    fontSize: modernFontSize,
    fontWeight: '500' as const,
    // Match web-native: transform-origin: left top — scales down from the top-left corner,
    // keeping the left edge anchored, so no translateX compensation is needed.
    transformOrigin: 'left top',
    transform: [
      { translateY: labelAnim.interpolate({ inputRange: [0, 1], outputRange: [0, largeText ? -28 : -11] }) },
      { scale: labelAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.75] }) },
    ],
  };

  // Default slot wrapper style
  const slotWrapperStyle: ViewStyle = {
    // paddingHorizontal: defaultSlotPadding,
    // backgroundColor: 'green'
  };

  // Common props for both user-provided and default TextInput
  const commonInputProps = {
    ref,
    value,
    defaultValue,
    onChangeText: handleChangeText,
    placeholder,
    placeholderTextColor: isDark ? '#7d7d82' : '#8e8e93',
    editable: !disabled,
    secureTextEntry,
    keyboardType,
    multiline,
    accessibilityLabel: accessibilityLabel || label,
    accessibilityHint,
    accessibilityState: { disabled },
    onFocus: () => setIsFocused(true),
    onBlur: () => setIsFocused(false),
    ...rest,
  };

  return (
    <View style={[styles.container, containerStyle, style]}>
      {label && !isFloating && (
        <PrimitiveText style={labelStyle} accessibilityLabel={accessibilityLabel}>
          {label}
        </PrimitiveText>
      )}
      <View style={inputContainerStyle}>
        {!isUnderline && <View style={ringStyle} pointerEvents="none" />}
        <Flex align={'center'} direction={'row'} style={inputInnerContainerStyle}>
          {label && isFloating && (
            <AnimatedLabelText style={floatingLabelStyle} pointerEvents="none">
              {label}
            </AnimatedLabelText>
          )}
          {/* Left Slots */}
          {leftSlots.length > 0 && (
            <View style={[styles.leftSlots, slotWrapperStyle]}>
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

          {/* Text Input */}
          {/*{textInput ? (
            isValidElement(textInput)
              ? React.cloneElement(textInput as React.ReactElement<any>, {
                  ...commonInputProps,
                  style: [inputStyle, (textInput as React.ReactElement<any>).props?.style],
                })
              : null
          ) : (
          )}*/}
          <Flex direction={'row'} style={{ flex: 1 }}>
            <RadixTextInputPrimitive
              {...commonInputProps}
              style={[styles.input, inputStyle]}
            />
          </Flex>

          {/* Right Slots */}
          {rightSlots.length > 0 && (
            <View style={[styles.rightSlots, slotWrapperStyle]}>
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

TextFieldRoot.displayName = 'TextFieldRoot';

// ============================================================================
// Main TextField Component (Backward Compatible)
// ============================================================================

interface TextFieldCompoundComponent extends React.ForwardRefExoticComponent<TextFieldProps> {
  Root: typeof TextFieldRoot;
  Slot: typeof TextFieldSlot;
}

const TextField = React.forwardRef<React.ComponentRef<typeof RNTextInput>, TextFieldProps>(
  (props, ref) => {
    return <TextFieldRoot ref={ref} {...props} />;
  }
) as TextFieldCompoundComponent;

TextField.displayName = 'TextField';

// ============================================================================
// Compound Components
// ============================================================================

TextField.Root = TextFieldRoot;
TextField.Slot = TextFieldSlot;

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  container: {
    // flex: 1, // Don't use this flex
    width: '100%',
  },
  leftSlots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rightSlots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flexDirection: 'row',
    width: '100%',
    minWidth: '100%',
    // flex: 1, // Don't use this flex
  },
});

export { TextField, TextFieldRoot, TextFieldSlot };
export type { TextFieldProps, TextFieldSlotProps };
