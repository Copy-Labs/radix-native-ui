import React, { useMemo, useCallback, Children, isValidElement } from 'react';
import {
  type StyleProp,
  type ViewStyle,
  type GestureResponderEvent,
  ActivityIndicator,
  DimensionValue,
  StyleSheet,
  View,
  type TextStyle,
} from 'react-native';
import { Text } from '../typography';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getGrayAlpha, getVariantColors } from '../../theme/color-helpers';
import { Color, RadiusSize } from '../../theme';
import { toNumericSize, type SizeInput } from '../../utils/size';
import AnimatedPressable from '../../components/primitives/AnimatedPressable';

// ============================================================================
// Types
// ============================================================================

interface ButtonProps {
  /**
   * Color scheme for the button
   * @default undefined (uses theme's accentColor)
   */
  color?: Color;
  /**
   * Children components
   */
  children?: React.ReactNode;
  /**
   * Style prop for the Button
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Button variant
   * @default 'classic'
   */
  variant?: 'solid' | 'soft' | 'outline' | 'surface' | 'ghost';
  /**
   * Radius variant mode for accessibility
   * @default 'medium'
   */
  radius?: RadiusSize;
  /**
   * Button size (accepts 1–4 or '1'–'4')
   * @default 2
   */
  size?: SizeInput<1 | 2 | 3 | 4>;
  /**
   * Whether the button is disabled
   */
  disabled?: boolean;
  /**
   * Whether the button is in loading state
   */
  loading?: boolean;
  /**
   * Callback when button is pressed
   */
  onPress?: (event: GestureResponderEvent) => void;
  /**
   * Callback when button is long-pressed
   */
  onLongPress?: (event: GestureResponderEvent) => void;
  /**
   * Duration (in milliseconds) before onLongPress is called
   * @default 500
   */
  delayLongPress?: number;
  /**
   * Accessibility label
   */
  accessibilityLabel?: string;
  /**
   * Width of the button
   */
  width?: DimensionValue;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Enable haptic feedback on press
   * @default true (inherited from AnimatedPressable)
   */
  hapticFeedback?: boolean;
}

interface ButtonIconProps {
  /**
   * Icon or content to render
   */
  children: React.ReactNode;
  /**
   * Optional style overrides
   */
  style?: ViewStyle;
}

interface ButtonLabelProps {
  /**
   * Label content to render
   */
  children: React.ReactNode;
  /**
   * Optional style overrides for the label
   */
  style?: TextStyle;
}

// ============================================================================
// ButtonIcon Component
// ============================================================================

const ButtonIcon = React.forwardRef<React.ComponentRef<typeof View>, ButtonIconProps>(
  ({ children, style, ...props }, ref) => {
    // This component is primarily a marker for the parent Button
    // The actual rendering and styling is handled by the Button component
    return (
      <View ref={ref} style={style} {...props}>
        {children}
      </View>
    );
  }
);

ButtonIcon.displayName = 'ButtonIcon';

// ============================================================================
// ButtonLabel Component
// ============================================================================

const ButtonLabel = React.forwardRef<React.ComponentRef<typeof Text>, ButtonLabelProps>(
  ({ children, style, ...props }, ref) => {
    // This component is primarily a marker for the parent Button
    // The actual rendering and styling is handled by the Button component
    return (
      <Text ref={ref} style={style} {...props}>
        {children}
      </Text>
    );
  }
);

ButtonLabel.displayName = 'ButtonLabel';

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get icon size based on button size
 */
const getIconSize = (size: 1 | 2 | 3 | 4): number => {
  switch (size) {
    case 1:
      return 16;
    case 3:
      return 24;
    case 4:
      return 28;
    case 2:
    default:
      return 20;
  }
};

// ============================================================================
// ============================================================================

// ============================================================================
// Button Component
// ============================================================================

interface ButtonCompoundComponent extends React.ForwardRefExoticComponent<ButtonProps> {
  Icon: typeof ButtonIcon;
  Label: typeof ButtonLabel;
}

const Button = React.memo(
  React.forwardRef<React.ElementRef<typeof AnimatedPressable>, ButtonProps>(
    (
      {
        children,
        style,
        variant = 'solid',
        color,
        radius,
        size = 2,
        disabled,
        loading,
        onPress,
        accessibilityLabel,
        width,
        highContrast,
        hapticFeedback,
        ...rest
      },
      ref
    ) => {
      const theme = useTheme();
      const mode = useThemeMode();
      const grayAlpha = getGrayAlpha(theme, mode);
      const numericSize: 1 | 2 | 3 | 4 = toNumericSize(size) ?? 2;
      const activeColor = color || theme.accentColor;
      const selectedRadius = radius || theme.radius;
      const rawRadius = theme.radii[selectedRadius] ?? theme.radii.medium;
      const resolvedHighContrast = highContrast ?? theme.highContrast ?? false;

      const variantColors = useMemo(
        () => getVariantColors(theme, activeColor, mode, variant, resolvedHighContrast),
        [theme, activeColor, mode, variant, resolvedHighContrast]
      );

      // Compute generous iOS continuous squircle radii & consistent minHeight per size
      const getSizeValues = useCallback(() => {
        const resolveRadius = (minSquircle: number) => {
          if (selectedRadius === 'full') return 9999;
          if (selectedRadius === 'none') return 0;
          if (selectedRadius === 'small') return Math.max(6, rawRadius);
          return Math.max(minSquircle, rawRadius);
        };

        switch (numericSize) {
          case 1:
            return {
              minHeight: 32,
              paddingVertical: theme.space[1],
              paddingHorizontal: theme.space[3],
              fontSize: theme.typography.fontSizes[2].fontSize,
              borderRadius: resolveRadius(9),
            };
          case 3:
            return {
              minHeight: 48,
              paddingVertical: theme.space[3],
              paddingHorizontal: theme.space[5],
              fontSize: theme.typography.fontSizes[4].fontSize,
              borderRadius: resolveRadius(14),
            };
          case 4:
            return {
              minHeight: 56,
              paddingVertical: theme.space[4],
              paddingHorizontal: theme.space[6],
              fontSize: theme.typography.fontSizes[5].fontSize,
              borderRadius: resolveRadius(16),
            };
          case 2:
          default:
            return {
              minHeight: 40,
              paddingVertical: theme.space[2],
              paddingHorizontal: theme.space[4],
              fontSize: theme.typography.fontSizes[3].fontSize,
              borderRadius: resolveRadius(12),
            };
        }
      }, [numericSize, theme.space, theme.typography.fontSizes, rawRadius, selectedRadius]);

      const sizeValues = useMemo(() => getSizeValues(), [getSizeValues]);

      // Process children to separate ButtonIcon and ButtonLabel from text content
      const { leftIcons, rightIcons, labelContent, textContent } = useMemo(() => {
        const leftIcons: React.ReactNode[] = [];
        const rightIcons: React.ReactNode[] = [];
        let labelContent: React.ReactNode = null;
        let textContent: string | null = null;
        let foundLabel = false;

        Children.forEach(children, child => {
          if (!isValidElement(child)) {
            // Handle string/number children as text content
            if (typeof child === 'string' || typeof child === 'number') {
              textContent = textContent ? `${textContent}${child}` : String(child);
            }
            return;
          }

          // Check if it's a ButtonIcon
          if ((child.type as any)?.displayName === 'ButtonIcon') {
            if (textContent || foundLabel || labelContent) {
              // Icon after label = right position
              rightIcons.push(child);
            } else {
              // Icon before label = left position
              leftIcons.push(child);
            }
            return;
          }

          // Check if it's a ButtonLabel
          if ((child.type as any)?.displayName === 'ButtonLabel') {
            labelContent = child;
            foundLabel = true;
            return;
          }

          // For other valid elements, treat as non-text content
          // If we haven't found label yet, it's a left icon
          // If we have found label, it's a right icon
          if (foundLabel || labelContent) {
            rightIcons.push(child);
          } else {
            leftIcons.push(child);
          }
        });

        return { leftIcons, rightIcons, labelContent, textContent };
      }, [children]);

      const buttonStyle: ViewStyle = useMemo(
        () => ({
          position: 'relative',
          minHeight: sizeValues.minHeight,
          backgroundColor: disabled ? grayAlpha['3'] : variantColors.backgroundColor,
          borderColor: variantColors.borderColor,
          borderWidth: variant === 'outline' || variant === 'surface' ? 1 : 0,
          borderRadius: sizeValues.borderRadius,
          ...(selectedRadius !== 'full' && sizeValues.borderRadius > 0
            ? { borderCurve: 'continuous' as const }
            : null),
          paddingVertical: sizeValues.paddingVertical,
          paddingHorizontal: sizeValues.paddingHorizontal,
          width,
          opacity: disabled ? 0.5 : 1,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          flexShrink: 1,
          columnGap: theme.space[2],
        }),
        [disabled, grayAlpha, variantColors, variant, sizeValues, selectedRadius, width, theme.space]
      );

      const textStyle = useMemo(
        () => ({
          color: disabled ? grayAlpha['8'] : variantColors.textColor,
          fontSize: sizeValues.fontSize,
        }),
        [disabled, grayAlpha, variantColors, sizeValues]
      );

      const handlePress = useCallback(
        (event: GestureResponderEvent) => {
          if (!disabled && !loading) {
            onPress?.(event);
          }
        },
        [disabled, loading, onPress]
      );

      // Icon size based on button size
      const iconSize = getIconSize(numericSize);
      const iconColor = disabled ? grayAlpha['8'] : variantColors.textColor;

      // Render an icon or arbitrary element child
      const renderIcon = (iconChild: React.ReactNode, index: number) => {
        if (!isValidElement(iconChild)) return iconChild;

        // Only unwrap children when the element is an explicit Button.Icon wrapper
        if ((iconChild.type as any)?.displayName === 'ButtonIcon') {
          const iconProps = iconChild.props as ButtonIconProps;
          const iconContent = iconProps.children;

          if (isValidElement(iconContent)) {
            const clonedIcon = React.cloneElement(iconContent as React.ReactElement<any>, {
              size: iconSize,
              color: iconColor,
            });

            return (
              <View key={index} style={iconProps.style}>
                {clonedIcon}
              </View>
            );
          }

          return (
            <View key={index} style={iconProps.style}>
              {iconContent}
            </View>
          );
        }

        // Preserve arbitrary React elements (e.g., Badge, Select.Value, custom components) intact
        return <React.Fragment key={index}>{iconChild}</React.Fragment>;
      };

      // Render label with proper styling
      const renderLabel = () => {
        if (!labelContent) return null;

        const labelProps = (labelContent as React.ReactElement).props as ButtonLabelProps;

        return (
          <Text key="label" weight="medium" style={[textStyle, labelProps.style || {}]}>
            {labelProps.children}
          </Text>
        );
      };

      const isDisabled = Boolean(disabled || loading);

      return (
        <AnimatedPressable
          ref={ref}
          style={[buttonStyle, style]}
          onPress={handlePress}
          disabled={isDisabled}
          accessibilityRole="button"
          accessibilityLabel={
            accessibilityLabel || (typeof children === 'string' ? children : undefined)
          }
          accessibilityState={{ disabled: isDisabled, busy: Boolean(loading) }}
          pressedScale={0.97}
          pressedOpacity={0.9}
          animationDuration={100}
          hapticFeedback={hapticFeedback}
          {...rest}
        >
          {/* Keep label & icons laid out at opacity 0 while loading so button width/height never jumps */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              columnGap: theme.space[2],
              opacity: loading ? 0 : 1,
            }}
          >
            {/* Left Icons */}
            {leftIcons.map((icon, index) => renderIcon(icon, index))}

            {/* ButtonLabel (explicit) */}
            {labelContent && renderLabel()}

            {/* Text Content (implicit from string children) */}
            {textContent && (
              <Text weight="medium" style={[textStyle]}>
                {textContent}
              </Text>
            )}

            {/* Right Icons */}
            {rightIcons.map((icon, index) => renderIcon(icon, index))}
          </View>
          {loading ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                { alignItems: 'center', justifyContent: 'center' },
              ]}
            >
              <ActivityIndicator size="small" color={variantColors.textColor} />
            </View>
          ) : null}
        </AnimatedPressable>
      );
    }
  )
) as ButtonCompoundComponent;

Button.displayName = 'Button';

// ============================================================================
// Compound Component Attachment
// ============================================================================

Button.Icon = ButtonIcon;
Button.Label = ButtonLabel;

// ============================================================================
// Exports
// ============================================================================

export { Button, ButtonIcon, ButtonLabel };
export type { ButtonProps, ButtonIconProps, ButtonLabelProps, ButtonCompoundComponent };
