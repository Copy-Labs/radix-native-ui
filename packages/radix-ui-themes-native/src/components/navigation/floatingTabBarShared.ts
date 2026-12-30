import { Platform, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactElement, ReactNode } from 'react';
import { getVariantColors } from '../../theme/color-helpers';
import { getShadow } from '../../theme/shadows';
import type { SurfaceMaterial } from '../../theme/surfaces';
import type { Color, RadiusSize, Theme, ThemeMode } from '../../theme/types';

export type FloatingTabBarSize = 1 | 2 | 3 | 4;
export type FloatingTabBarVariant = 'dock' | 'icons' | 'pill';

/** Track-space horizontal box of a measured item. */
export interface FloatingTabBarZone {
  value: string;
  x: number;
  width: number;
  disabled?: boolean;
}

export interface FloatingTabBarMetrics {
  iconSize: number;
  fontSize: number;
  lineHeight: number;
  labelGap: number;
  barPadding: number;
  itemPaddingVertical: number;
  iconOnlyHeight: number;
  badgeSize: number;
  badgeFontSize: number;
}

export interface FloatingTabBarRootProps {
  children: ReactNode;
  /**
   * Visual direction:
   * - `dock` (default): Frosted floating surface with a neutral raised inner capsule framing the active tab.
   * - `pill`: Floating surface with a soft Radix accent-tinted capsule framing the active tab.
   * - `icons`: Compact icon-only floating rail with a centered accent capsule.
   * @default 'dock'
   */
  variant?: FloatingTabBarVariant;
  /** Currently active item value (controlled). Omit with `onValueChange` for uncontrolled mode. */
  value?: string;
  /** Called when the user selects a different tab. */
  onValueChange?: (value: string) => void;
  /** Called when the user taps the already-active tab (e.g. scroll to top). */
  onReselect?: (value: string) => void;
  /** Initial value for an uncontrolled bar. */
  defaultValue?: string;
  /** Accent color for active tint, accent pill, and badges. Defaults to theme accentColor. */
  color?: Color;
  /** Bar size scale (1-4). @default 3 */
  size?: FloatingTabBarSize;
  /** Outer corner rounding of the floating bar. @default 'full' */
  radius?: RadiusSize;
  /** Shadow strength underneath the bar (0 disables). @default 2 */
  elevation?: 0 | 1 | 2 | 3;
  /** Horizontal margin on each side of the floating bar. @default 16 */
  inset?: number;
  /**
   * When true, anchors the bar at the bottom of its parent container inside a
   * `pointerEvents="box-none"` overlay wrapper so content behind scrolls freely.
   * @default false
   */
  floating?: boolean;
  /** Bottom offset in pixels when `floating={true}`. @default 16 */
  bottomOffset?: number;
  /**
   * Press-and-drag horizontally across the bar to scrub between tabs.
   * @default true
   */
  dragToSelect?: boolean;
  /** Disable all items and drag gestures. @default false */
  disabled?: boolean;
  /** Fire subtle haptics on selection and drag ticks. @default true */
  hapticFeedback?: boolean;
  /** Accessible label for the tablist container. @default 'Tab bar' */
  accessibilityLabel?: string;
  /** Optional style merged onto the floating bar surface. */
  style?: StyleProp<ViewStyle>;
  /** Optional surface material override (`'solid' | 'blur' | 'glass'`). Inherits from `ThemeProvider` when omitted. */
  material?: SurfaceMaterial;
  /** Optional testID for the floating bar surface. */
  testID?: string;
}

export interface FloatingTabBarItemProps {
  /** Unique value identifying this tab. */
  value: string;
  /** Label rendered beneath the icon (optional, hidden in `icons` variant). */
  label?: ReactNode;
  /** Icon element (cloned with themed `size` and `color` unless already set). */
  icon: ReactElement;
  /** Optional icon rendered when this tab is active or hovered mid-drag (e.g. filled variant). */
  activeIcon?: ReactElement;
  /** Count bubble (`number`) or custom badge element (`ReactNode`) anchored to the icon. */
  badge?: number | ReactNode;
  /** Disable this individual tab (excluded from tap, drag-commit, and keyboard nav). */
  disabled?: boolean;
  /** Explicit accessible label override. */
  accessibilityLabel?: string;
  /** Merge into the item container style. */
  style?: StyleProp<ViewStyle>;
  /** Optional testID for the item pressable. */
  testID?: string;
}

export const FLOATING_TAB_BAR_METRICS: Record<FloatingTabBarSize, FloatingTabBarMetrics> = {
  1: {
    iconSize: 17,
    fontSize: 10,
    lineHeight: 12,
    labelGap: 2,
    barPadding: 4,
    itemPaddingVertical: 5,
    iconOnlyHeight: 38,
    badgeSize: 15,
    badgeFontSize: 9,
  },
  2: {
    iconSize: 19,
    fontSize: 11,
    lineHeight: 13,
    labelGap: 3,
    barPadding: 4,
    itemPaddingVertical: 6,
    iconOnlyHeight: 42,
    badgeSize: 16,
    badgeFontSize: 9,
  },
  3: {
    iconSize: 22,
    fontSize: 11,
    lineHeight: 13,
    labelGap: 3,
    barPadding: 5,
    itemPaddingVertical: 7,
    iconOnlyHeight: 46,
    badgeSize: 17,
    badgeFontSize: 10,
  },
  4: {
    iconSize: 24,
    fontSize: 12,
    lineHeight: 15,
    labelGap: 4,
    barPadding: 6,
    itemPaddingVertical: 8,
    iconOnlyHeight: 50,
    badgeSize: 18,
    badgeFontSize: 10,
  },
};

export const STRETCH_SCALE_X = 0.14;
export const STRETCH_SCALE_Y = 0.08;

/**
 * Index of the zone containing `x`, or -1 when `x` sits in a gap or outside the bar.
 */
export function detectTabZone(layouts: FloatingTabBarZone[], x: number): number {
  for (let i = 0; i < layouts.length; i++) {
    const l = layouts[i];
    if (x >= l.x && x <= l.x + l.width) return i;
  }
  return -1;
}

/**
 * Index of the enabled zone containing `x`, or -1 when outside or over a disabled tab.
 */
export function detectEnabledTabZone(layouts: FloatingTabBarZone[], x: number): number {
  const idx = detectTabZone(layouts, x);
  if (idx < 0 || layouts[idx].disabled) return -1;
  return idx;
}

/** Keep a finger position inside the first/last centers so the pill never peeks past the bar. */
export function clampPillCenter(x: number, firstCenter: number, lastCenter: number): number {
  if (firstCenter > lastCenter) return lastCenter;
  return Math.min(lastCenter, Math.max(firstCenter, x));
}

/** translateX that centers a pill of `pillWidth` on `center`. */
export function pillTranslateFor(center: number, pillWidth: number): number {
  return center - pillWidth / 2;
}

/**
 * Compute the ideal capsule width for a given tab box and variant.
 * - `dock` / `pill`: full tab width inside the track so icon + label are framed symmetrically.
 * - `icons`: softly capped proportional capsule so 2-tab icon rails don't overstretch.
 */
export function computeCapsuleWidth(
  zoneWidth: number,
  variant: FloatingTabBarVariant,
  metrics: FloatingTabBarMetrics
): number {
  if (zoneWidth <= 0) return 0;
  if (variant === 'icons') {
    return Math.min(zoneWidth, Math.round(metrics.iconOnlyHeight * 1.75));
  }
  return zoneWidth;
}

/**
 * Compute concentric inner pill radius from the outer bar radius and inner padding.
 */
export function computeInnerPillRadius(
  radius: RadiusSize,
  outerRadius: number,
  barPadding: number
): number {
  if (radius === 'full') return 9999;
  if (radius === 'none' || outerRadius <= 0) return 0;
  return Math.max(4, outerRadius - barPadding);
}

/**
 * Resolve next/previous/first/last enabled tab for keyboard navigation (WAI-ARIA tablist).
 */
export function getNextEnabledTabValue(
  layouts: FloatingTabBarZone[],
  currentValue: string,
  direction: 'next' | 'prev' | 'first' | 'last'
): string | null {
  const enabled = layouts.filter((l) => !l.disabled);
  if (enabled.length === 0) return null;

  if (direction === 'first') return enabled[0].value;
  if (direction === 'last') return enabled[enabled.length - 1].value;

  const currentIdx = enabled.findIndex((l) => l.value === currentValue);
  if (currentIdx < 0) {
    return direction === 'next' ? enabled[0].value : enabled[enabled.length - 1].value;
  }

  const delta = direction === 'next' ? 1 : -1;
  const nextIdx = (currentIdx + delta + enabled.length) % enabled.length;
  return enabled[nextIdx].value;
}

export interface FloatingTabBarVisualTokens {
  surfaceStyle: ViewStyle;
  pillBaseStyle: ViewStyle;
  activeTintColor: string;
  inactiveTintColor: string;
  disabledTintColor: string;
  hoverBgColor: string;
  badgeBackgroundColor: string;
  badgeTextColor: string;
  badgeRingColor: string;
  outerRadius: number;
  innerPillRadius: number;
}

/**
 * Compute platform-aware surface, capsule, shadow, and tint styles for FloatingTabBar.
 * - iOS: subtle translucent glass tint + hairline border + layered shadow.
 * - Android: opaque Radix surface token to avoid Android's muddy translucent elevation artifact.
 * - Web: frosted backdrop blur (`backdropFilter`) + CSS layered `boxShadow`.
 */
export function resolveFloatingTabBarVisuals(params: {
  theme: Theme;
  mode: ThemeMode;
  color?: Color;
  variant: FloatingTabBarVariant;
  radius: RadiusSize;
  elevation: 0 | 1 | 2 | 3;
  inset: number;
  metrics: FloatingTabBarMetrics;
  translucent?: boolean;
  material?: 'solid' | 'blur' | 'glass';
}): FloatingTabBarVisualTokens {
  const {
    theme,
    mode,
    color,
    variant,
    radius,
    elevation,
    inset,
    metrics,
    translucent = false,
    material,
  } = params;
  const effectiveMaterial = material ?? (translucent ? 'blur' : 'solid');
  const isTranslucent = effectiveMaterial !== 'solid';
  const isGlass = effectiveMaterial === 'glass';
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const activeColor: Color = color || theme.accentColor;

  const softColors = getVariantColors(theme, activeColor, mode, 'soft', false);
  const solidColors = getVariantColors(theme, activeColor, mode, 'solid', false);

  const rawRadius = radius === 'full' ? 9999 : (theme.radii[radius] ?? theme.radii.medium);
  const innerPillRadius = computeInnerPillRadius(radius, rawRadius, metrics.barPadding);

  const shadowLevelMap: Record<0 | 1 | 2 | 3, 2 | 4 | 5 | null> = {
    0: null,
    1: 2,
    2: 4,
    3: 5,
  };
  const shadowLevel = shadowLevelMap[elevation];
  const barShadow = shadowLevel ? getShadow(shadowLevel, isDark) : null;
  const dockPillShadow = variant === 'dock' ? getShadow(2, isDark) : null;

  // Outer surface fill:
  // In light `dock`, use a subtly cool tinted backdrop so the crisp white raised pill pops cleanly.
  // On Android, keep the surface opaque so hardware elevation never darkens the interior.
  const isWeb = Platform.OS === 'web';
  const isAndroid = Platform.OS === 'android';

  let surfaceBackgroundColor: string;
  if (isTranslucent) {
    surfaceBackgroundColor = 'transparent';
  } else if (isAndroid) {
    surfaceBackgroundColor = isDark
      ? grayScale['2']
      : variant === 'dock'
        ? grayScale['3']
        : grayScale['1'];
  } else if (isWeb) {
    surfaceBackgroundColor = isDark
      ? 'rgba(24, 24, 28, 0.80)'
      : variant === 'dock'
        ? 'rgba(242, 242, 246, 0.82)'
        : 'rgba(255, 255, 255, 0.84)';
  } else {
    surfaceBackgroundColor = isDark
      ? 'rgba(28, 28, 32, 0.90)'
      : variant === 'dock'
        ? 'rgba(242, 242, 246, 0.90)'
        : 'rgba(255, 255, 255, 0.92)';
  }

  const surfaceBorderColor = isTranslucent
    ? isDark
      ? 'rgba(255, 255, 255, 0.16)'
      : 'rgba(255, 255, 255, 0.55)'
    : isDark
      ? isAndroid
        ? grayScale['5']
        : 'rgba(255, 255, 255, 0.12)'
      : isAndroid
        ? grayScale['4']
        : 'rgba(0, 0, 0, 0.08)';

  const webGlassStyle: Record<string, unknown> = isWeb
    ? {
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
      }
    : {};

  // On iOS 26 Liquid Glass, GlassView renders Apple's native specular edge highlight — omit
  // the manual 1px border so there is no double rim around the glass capsule.
  const surfaceStyle: ViewStyle = {
    backgroundColor: surfaceBackgroundColor,
    borderRadius: rawRadius,
    ...(radius !== 'full' && rawRadius > 0 ? { borderCurve: 'continuous' as const } : null),
    marginHorizontal: inset,
    padding: metrics.barPadding,
    flexDirection: 'row',
    borderWidth: isGlass ? 0 : 1,
    borderColor: isGlass ? 'transparent' : surfaceBorderColor,
    ...(barShadow ?? {}),
    ...(webGlassStyle as ViewStyle),
  };

  const dockPillBg = isDark
    ? isAndroid
      ? grayScale['4']
      : 'rgba(255, 255, 255, 0.13)'
    : '#FFFFFF';

  const dockPillBorder = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 0, 0, 0.06)';

  const pillBaseStyle: ViewStyle = {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: innerPillRadius,
    ...(radius !== 'full' && innerPillRadius > 0 ? { borderCurve: 'continuous' as const } : null),
    backgroundColor: variant === 'dock' ? dockPillBg : (softColors.backgroundColor ?? grayScale['4']),
    borderWidth: variant === 'dock' ? 1 : 0,
    borderColor: variant === 'dock' ? dockPillBorder : 'transparent',
    ...(dockPillShadow ?? {}),
  };

  const badgeRingColor = isDark ? grayScale['2'] : variant === 'dock' ? '#FFFFFF' : grayScale['1'];
  const inactiveTintColor = isTranslucent
    ? isDark
      ? 'rgba(255, 255, 255, 0.76)'
      : 'rgba(18, 18, 24, 0.76)'
    : grayScale['10'];
  const disabledTintColor = isTranslucent
    ? isDark
      ? 'rgba(255, 255, 255, 0.42)'
      : 'rgba(18, 18, 24, 0.42)'
    : grayScale['7'];

  return {
    surfaceStyle,
    pillBaseStyle,
    activeTintColor: softColors.textColor,
    inactiveTintColor,
    disabledTintColor,
    hoverBgColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
    badgeBackgroundColor: activeColor === 'gray' ? grayScale['11'] : solidColors.backgroundColor,
    badgeTextColor: grayScale['1'],
    badgeRingColor,
    outerRadius: rawRadius,
    innerPillRadius,
  };
}
