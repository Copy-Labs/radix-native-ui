import type React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/**
 * Surface material mode for elevated panels and floating chrome:
 * - `'solid'`: Opaque Radix surface tokens (default, zero GPU overdraw).
 * - `'blur'`: Native GPU backdrop blur (`expo-blur` `BlurView` on iOS/Android, CSS `backdropFilter` on Web).
 * - `'glass'`: iOS 26+ Liquid Glass (`expo-glass-effect` `GlassView`), gracefully degrading to `'blur'` on iOS < 26 / Android / Web, and to `'solid'` when no adapter is provided.
 */
export type SurfaceMaterial = 'solid' | 'blur' | 'glass';

export type PanelBackground = 'solid' | 'translucent';

/**
 * Compatible prop contract for `BlurView` from `expo-blur` (or custom native blur views).
 */
export interface BlurViewAdapterProps {
  intensity?: number;
  tint?: 'light' | 'dark' | 'default' | 'systemChromeMaterialLight' | 'systemChromeMaterialDark';
  experimentalBlurMethod?: 'none' | 'dimezisBlurView';
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'none' | 'auto' | 'box-none' | 'box-only';
}

/**
 * Compatible prop contract for `GlassView` from `expo-glass-effect` (iOS 26+ Liquid Glass).
 */
export interface GlassViewAdapterProps {
  glassEffectStyle?: 'clear' | 'regular';
  tintColor?: string;
  isInteractive?: boolean;
  colorScheme?: 'auto' | 'light' | 'dark';
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'none' | 'auto' | 'box-none' | 'box-only';
}

/**
 * Accepts either a function/forwardRef component or a class component (such as `expo-blur`'s
 * `BlurView`) whose constructor accepts `P`, without hitting `React.Component<P>` invariance
 * when the concrete native component supports additional union members (like extra `BlurTint` values).
 */
export type SurfaceAdapterComponent<P> =
  | React.ComponentType<P>
  | (new (props: P, context?: any) => React.Component<any, any>);

/**
 * Optional zero-bloat native surface adapters injected once at `<ThemeProvider>`.
 * `radix-native-ui` never imports `expo-blur` or `expo-glass-effect` directly,
 * keeping the core package 100% zero-dependency.
 */
export interface SurfaceConfig {
  /**
   * Default material when `panelBackground="translucent"` is active on `ThemeProvider`.
   * Defaults to `'glass'` when `glassComponent` is provided, `'blur'` when `blurComponent`
   * is provided (or on Web), and `'solid'` otherwise.
   */
  defaultMaterial?: SurfaceMaterial;
  /** Optional `BlurView` component from `expo-blur` (or compatible native blur adapter). */
  blurComponent?: SurfaceAdapterComponent<BlurViewAdapterProps>;
  /** Optional `GlassView` component from `expo-glass-effect` (iOS 26+ Liquid Glass). */
  glassComponent?: SurfaceAdapterComponent<GlassViewAdapterProps>;
  /**
   * Optional runtime check indicating whether native Liquid Glass is supported
   * on the current device (e.g. `isLiquidGlassAvailable` from `expo-glass-effect`).
   * Defaults to `true` on iOS when `glassComponent` is provided.
   */
  isGlassAvailable?: boolean | (() => boolean);
  /** Default blur intensity (0–100) for `blurComponent`. */
  blurIntensity?: number;
  /** Android blur method forwarded to `expo-blur` (default `'dimezisBlurView'`). */
  androidBlurMethod?: 'none' | 'dimezisBlurView';
  /** Default iOS 26 Liquid Glass effect style (`'regular'` | `'clear'`, default `'regular'`). */
  glassEffectStyle?: 'clear' | 'regular';
  /** Optional subtle tint color forwarded to `GlassView` on iOS 26+. */
  glassTintColor?: string;
}

export interface ResolveSurfaceOptions {
  material?: SurfaceMaterial;
  panelBackground: PanelBackground;
  surfaces?: SurfaceConfig;
  platform: string;
  reducedTransparency: boolean;
}

/**
 * Pure, deterministic material resolution with graceful cross-platform fallback:
 * 1. Reduce Transparency always forces `'solid'`.
 * 2. Explicit per-component `material` wins over `ThemeProvider` `panelBackground`.
 * 3. `'glass'` degrades to `'blur'` on non-iOS or when Liquid Glass isn't available.
 * 4. `'blur'` degrades to `'solid'` on native when no `blurComponent` is configured.
 */
export function resolveSurfaceMaterial({
  material,
  panelBackground,
  surfaces,
  platform,
  reducedTransparency,
}: ResolveSurfaceOptions): SurfaceMaterial {
  if (reducedTransparency) return 'solid';

  const hasGlassAdapter = Boolean(surfaces?.glassComponent);
  const glassAvailable =
    platform === 'ios' &&
    hasGlassAdapter &&
    (typeof surfaces?.isGlassAvailable === 'function'
      ? Boolean(surfaces.isGlassAvailable())
      : surfaces?.isGlassAvailable ?? true);

  const hasBlurCapability = platform === 'web' || Boolean(surfaces?.blurComponent);

  let requested: SurfaceMaterial;
  if (material !== undefined) {
    requested = material;
  } else if (panelBackground === 'translucent') {
    if (surfaces?.defaultMaterial !== undefined) {
      requested = surfaces.defaultMaterial;
    } else if (glassAvailable) {
      requested = 'glass';
    } else if (hasBlurCapability) {
      requested = 'blur';
    } else {
      requested = 'solid';
    }
  } else {
    requested = 'solid';
  }

  if (requested === 'solid') return 'solid';
  if (requested === 'glass') {
    if (glassAvailable) return 'glass';
    return hasBlurCapability ? 'blur' : 'solid';
  }
  return hasBlurCapability ? 'blur' : 'solid';
}
