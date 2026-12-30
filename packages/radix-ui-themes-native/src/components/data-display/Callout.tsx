import React, { createContext, useContext, forwardRef, ReactNode, useMemo } from 'react';
import { type StyleProp, type ViewStyle, type TextStyle, View, ViewProps } from 'react-native';
import { Slot } from '../utilities/Slot';
import { View as PrimitiveView } from '../primitives';
import { Text } from '../typography';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getVariantColors, getColorAlpha } from '../../theme/color-helpers';
import type { Color, RadiusSize } from '../../theme';
import { toNumericSize, type SizeInput } from '../../utils/size';

// Callout sizes
type CalloutSize = 1 | 2 | 3;

// Callout variants
type CalloutVariant = 'soft' | 'surface' | 'outline';

// Context for sharing state between components
type CalloutContextValue = {
  size: CalloutSize;
  color: Color;
  highContrast: boolean;
  variantColors: ReturnType<typeof getVariantColors>;
};

const CalloutContext = createContext<CalloutContextValue>({
  size: 2,
  color: 'indigo',
  highContrast: false,
  variantColors: {
    backgroundColor: 'gray',
    borderColor: 'gray',
    textColor: 'gray',
  } as any,
});

// Helper to map callout size to text size
const mapCalloutSizeToTextSize = (size: CalloutSize): 1 | 2 | 3 => {
  switch (size) {
    case 1:
      return 2;
    case 3:
      return 3;
    case 2:
    default:
      return 2;
  }
};

// Helper to get size-based styles
const getSizeStyles = (size: CalloutSize, theme: ReturnType<typeof useTheme>) => {
  switch (size) {
    case 1:
      return {
        padding: theme.space[3],
        gap: theme.space[2],
      };
    case 3:
      return {
        padding: theme.space[5],
        gap: theme.space[4],
      };
    case 2:
    default:
      return {
        padding: theme.space[4],
        gap: theme.space[3],
      };
  }
};

// ============================================================================
// CalloutRoot Component
// ============================================================================

interface CalloutRootProps extends Omit<ViewProps, 'children'> {
  /**
   * Whether to merge props onto the immediate child
   */
  asChild?: boolean;
  /**
   * Callout content
   */
  children: ReactNode;
  /**
   * Color scheme for the callout
   * @default undefined (uses theme's accentColor)
   */
  color?: Color;
  /**
   * High contrast mode for accessibility
   */
  highContrast?: boolean;
  /**
   * Callout size (accepts 1–3 or '1'–'3')
   * @default 2
   */
  size?: SizeInput<CalloutSize>;
  /**
   * Callout variant
   * @default 'soft'
   */
  variant?: CalloutVariant;
  /**
   * Border radius override (uses iOS continuous squircle curve when rounded)
   */
  radius?: RadiusSize;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

const CalloutRoot = forwardRef<View, CalloutRootProps>(
  (
    {
      asChild = false,
      children,
      color,
      highContrast,
      size = 2,
      variant = 'soft',
      radius,
      style,
      ...rest
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const isDark = mode === 'dark';
    const numericSize: CalloutSize = toNumericSize(size) ?? 2;
    const activeColor = color || theme.accentColor;
    const effectiveHighContrast = highContrast ?? Boolean(theme.highContrast);

    // Get variant colors using the helper
    const variantColors = getVariantColors(theme, activeColor, mode, variant, effectiveHighContrast);
    const colorAlpha = getColorAlpha(theme, activeColor, mode);

    // Get size-based styles
    const sizeStyles = getSizeStyles(numericSize, theme);

    // Continuous squircle corner radius matching modern cards/banners
    const resolvedRadiusKey = radius ?? theme.radius;
    const rawRadius = theme.radii[resolvedRadiusKey] ?? theme.radii.medium;
    const isFullRadius = resolvedRadiusKey === 'full';
    const isNoneRadius = resolvedRadiusKey === 'none';
    const resolvedRadius = isFullRadius
      ? 9999
      : isNoneRadius
        ? 0
        : resolvedRadiusKey === 'small'
          ? Math.max(8, rawRadius)
          : Math.max(14, rawRadius);

    // Crisp subtle border on soft callouts so tinted banners read sharply on dark & light surfaces
    const borderColor =
      variant === 'soft'
        ? colorAlpha[isDark ? 5 : 4]
        : variantColors.borderColor;

    // Build the container style (width: '100%' rather than flex: 1 so vertical stacks never stretch)
    const containerStyle: ViewStyle = {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'flex-start',
      width: '100%',
      padding: sizeStyles.padding,
      gap: sizeStyles.gap,
      borderRadius: resolvedRadius,
      ...(!isFullRadius && resolvedRadius > 0 ? { borderCurve: 'continuous' as const } : null),
      backgroundColor: variantColors.backgroundColor,
      borderWidth: 1,
      borderColor,
    };

    // Context value for child components
    const contextValue = useMemo<CalloutContextValue>(
      () => ({
        size: numericSize,
        color: activeColor,
        highContrast: effectiveHighContrast,
        variantColors,
      }),
      [numericSize, activeColor, effectiveHighContrast, variantColors]
    );

    if (asChild) {
      return (
        <CalloutContext.Provider value={contextValue}>
          <Slot ref={ref} style={[containerStyle, style] as any} {...rest}>
            {children}
          </Slot>
        </CalloutContext.Provider>
      );
    }

    return (
      <CalloutContext.Provider value={contextValue}>
        <PrimitiveView ref={ref} style={[containerStyle, style]} {...rest}>
          {children}
        </PrimitiveView>
      </CalloutContext.Provider>
    );
  }
);

CalloutRoot.displayName = 'Callout.Root';

// ============================================================================
// CalloutIcon Component
// ============================================================================

interface CalloutIconProps {
  /**
   * Icon content
   */
  children: ReactNode;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

const CalloutIcon = forwardRef<View, CalloutIconProps>(({ children, style }, ref) => {
  const { size, color, highContrast } = useContext(CalloutContext);
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const colorAlpha = getColorAlpha(theme, color, mode);
  const iconColor = highContrast
    ? isDark
      ? theme.colors[color].dark?.[12]
      : theme.colors[color][12]
    : colorAlpha[11];

  const iconHeight =
    size === 3 ? theme.typography.fontSizes[3].lineHeight : theme.typography.fontSizes[2].lineHeight;
  const defaultIconSize = size === 3 ? 20 : size === 1 ? 16 : 18;

  const iconStyle: ViewStyle = {
    alignItems: 'center',
    justifyContent: 'center',
    height: iconHeight,
  };

  const coloredChildren = React.isValidElement<{
    color?: string;
    size?: number;
    style?: StyleProp<any>;
  }>(children)
    ? React.cloneElement(children, {
        color: children.props?.color ?? iconColor,
        size: children.props?.size ?? defaultIconSize,
        style: children.props?.style,
      })
    : children;

  return (
    <PrimitiveView ref={ref} style={[iconStyle, style]}>
      {coloredChildren}
    </PrimitiveView>
  );
});

CalloutIcon.displayName = 'Callout.Icon';

// ============================================================================
// CalloutText Component
// ============================================================================

interface CalloutTextProps {
  /**
   * Text content
   */
  children: ReactNode;
  /**
   * Custom style
   */
  style?: StyleProp<TextStyle>;
  /**
   * Trim whitespace
   */
  trim?: 'start' | 'end' | 'both';
}

const CalloutText = forwardRef<any, CalloutTextProps>(({ children, style, trim }, ref) => {
  const { size, color, highContrast } = useContext(CalloutContext);
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  const textSize = mapCalloutSizeToTextSize(size);
  const colorAlpha = getColorAlpha(theme, color, mode);
  const textColor = highContrast
    ? isDark
      ? theme.colors[color].dark?.[12]
      : theme.colors[color][12]
    : colorAlpha[11];

  const processedChildren = useMemo(() => {
    if (typeof children === 'string') {
      let text = children;
      if (trim === 'start') {
        text = text.trimStart();
      } else if (trim === 'end') {
        text = text.trimEnd();
      } else if (trim === 'both') {
        text = text.trim();
      }
      return text;
    }
    return children;
  }, [children, trim]);

  const textStyle: TextStyle = {
    color: textColor,
    flex: 1,
    lineHeight: theme.typography.fontSizes[textSize].fontSize * 1.45,
  };

  return (
    <Text ref={ref} size={textSize} style={[textStyle, style]}>
      {processedChildren}
    </Text>
  );
});

CalloutText.displayName = 'Callout.Text';

// ============================================================================
// Compound Export
// ============================================================================

const Callout = {
  Root: CalloutRoot,
  Icon: CalloutIcon,
  Text: CalloutText,
};

export { Callout, CalloutRoot, CalloutIcon, CalloutText };
export type { CalloutRootProps, CalloutIconProps, CalloutTextProps, CalloutSize, CalloutVariant };
