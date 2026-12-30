import React, { useMemo, useCallback, Children, isValidElement } from 'react';
import {
  type StyleProp,
  type ViewStyle,
  type GestureResponderEvent,
  ActivityIndicator,
  DimensionValue,
  View,
  type TextStyle,
} from 'react-native';
import { Text } from '../typography';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import {
  getGrayAlpha,
  getColorScale,
  getColorAlpha,
  getVariantColors,
  getFocusColor,
} from '../../theme/color-helpers';
import { Color, RadiusSize } from '../../theme';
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
   * Button size
   * @default 2
   */
  size?: 1 | 2 | 3 | 4;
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
      const activeColor = color || theme.accentColor;
      const radii = theme.radii[radius || theme.radius] ?? theme.radii.medium;
      const selectedRadius = radius || theme.radius;
      const resolvedHighContrast = highContrast ?? theme.highContrast ?? false;

      const variantColors = useMemo(
        () => getVariantColors(theme, activeColor, mode, variant, resolvedHighContrast),
        [theme, activeColor, mode, variant, resolvedHighContrast]
      );

      // Get size values
      const getSizeValues = useCallback(() => {
        switch (size) {
          case 1:
            return {
              paddingVertical: theme.space[1],
              paddingHorizontal: theme.space[3],
              fontSize: theme.typography.fontSizes[1].fontSize,
              borderRadius: selectedRadius === 'full' ? 9999 : radii,
            };
          case 3:
            return {
              paddingVertical: theme.space[3],
              paddingHorizontal: theme.space[5],
              fontSize: theme.typography.fontSizes[4].fontSize,
              borderRadius: selectedRadius === 'full' ? 9999 : radii,
            };
          case 4:
            return {
              paddingVertical: theme.space[4],
              paddingHorizontal: theme.space[6],
              fontSize: theme.typography.fontSizes[5].fontSize,
              borderRadius: selectedRadius === 'full' ? 9999 : radii,
            };
          case 2:
          default:
            return {
              paddingVertical: theme.space[2],
              paddingHorizontal: theme.space[4],
              fontSize: theme.typography.fontSizes[2].fontSize,
              borderRadius: selectedRadius === 'full' ? 9999 : radii,
            };
        }
      }, [size, theme, radii, selectedRadius]);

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
        [disabled, grayAlpha, variantColors, variant, sizeValues, width, color, activeColor]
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
      const iconSize = getIconSize(size);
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
          {loading ? (
            <ActivityIndicator size="small" color={variantColors.textColor} />
          ) : (
            <>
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
            </>
          )}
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
