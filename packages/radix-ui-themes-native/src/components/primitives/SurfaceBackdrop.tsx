import React, { useMemo } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { usePanelBackground, useSurfaceConfig, useThemeMode } from '../../theme/ThemeProvider';
import { resolveSurfaceMaterial, type SurfaceMaterial } from '../../theme/surfaces';
import { useReducedTransparency } from '../../hooks/useReducedTransparency';

export interface SurfaceBackdropProps {
  /** Per-surface material override (`'solid' | 'blur' | 'glass'`). Omit to inherit from `ThemeProvider`. */
  material?: SurfaceMaterial;
  /** Uniform corner radius for clipping the native blur/glass view cleanly inside the host surface. */
  borderRadius?: number;
  borderTopLeftRadius?: number;
  borderTopRightRadius?: number;
  borderBottomLeftRadius?: number;
  borderBottomRightRadius?: number;
  /** Apply iOS `borderCurve: 'continuous'` (default `true` when non-pill rounded corners are used). */
  continuousCurve?: boolean;
  /** Optional blur intensity override (0–100) for `blurComponent`. */
  intensity?: number;
  /** Enables interactive Liquid Glass shimmer on iOS 26+ (ideal for `FloatingTabBar`). */
  interactive?: boolean;
  /** Optional glass effect style override (`'regular' | 'clear'`). */
  glassEffectStyle?: 'clear' | 'regular';
  /** Optional tint overlay opacity (0–1) layered gently over blur for text contrast. */
  tintOverlayOpacity?: number;
}

/**
 * Resolves the effective surface material (`'solid' | 'blur' | 'glass'`) for
 * the current `ThemeProvider`, platform, and OS Reduce Transparency setting.
 */
export function useResolvedSurfaceMaterial(material?: SurfaceMaterial): SurfaceMaterial {
  const panelBackground = usePanelBackground();
  const surfaces = useSurfaceConfig();
  const reducedTransparency = useReducedTransparency();

  return useMemo(
    () =>
      resolveSurfaceMaterial({
        material,
        panelBackground,
        surfaces,
        platform: Platform.OS,
        reducedTransparency,
      }),
    [material, panelBackground, surfaces, reducedTransparency]
  );
}

/**
 * Zero-dependency native GPU blur / iOS 26 Liquid Glass / Web `backdropFilter`
 * background layer. Mount as the first child inside any elevated surface so the
 * host view can keep `overflow: 'visible'` (preserving iOS drop shadows) while
 * the glass/blur backdrop clips flush to the host's squircle corners.
 */
export const SurfaceBackdrop: React.FC<SurfaceBackdropProps> = ({
  material,
  borderRadius,
  borderTopLeftRadius,
  borderTopRightRadius,
  borderBottomLeftRadius,
  borderBottomRightRadius,
  continuousCurve = true,
  intensity,
  interactive = false,
  glassEffectStyle,
  tintOverlayOpacity,
}) => {
  const resolved = useResolvedSurfaceMaterial(material);
  const surfaces = useSurfaceConfig();
  const isDark = useThemeMode() === 'dark';

  if (resolved === 'solid') {
    return null;
  }

  const hasCustomCorners =
    borderTopLeftRadius !== undefined ||
    borderTopRightRadius !== undefined ||
    borderBottomLeftRadius !== undefined ||
    borderBottomRightRadius !== undefined;

  const isPill = borderRadius !== undefined && borderRadius >= 999;
  const cornerStyle: ViewStyle = {
    ...(borderRadius !== undefined ? { borderRadius } : null),
    ...(borderTopLeftRadius !== undefined ? { borderTopLeftRadius } : null),
    ...(borderTopRightRadius !== undefined ? { borderTopRightRadius } : null),
    ...(borderBottomLeftRadius !== undefined ? { borderBottomLeftRadius } : null),
    ...(borderBottomRightRadius !== undefined ? { borderBottomRightRadius } : null),
    ...(continuousCurve && !isPill && (hasCustomCorners || (borderRadius ?? 0) > 0)
      ? { borderCurve: 'continuous' as const }
      : null),
  };

  // 1. iOS 26+ Native Liquid Glass (`expo-glass-effect` GlassView)
  if (resolved === 'glass' && surfaces?.glassComponent) {
    const GlassComp = surfaces.glassComponent;
    const BlurComp = surfaces.blurComponent;

    // Interactive floating chrome (FloatingTabBar) uses pure Liquid Glass lensing with a gentle
    // contrast tint so live optical refraction shines while keeping inactive labels legible.
    if (interactive) {
      const chromeTint =
        surfaces.glassTintColor ??
        (isDark ? 'rgba(24, 24, 30, 0.24)' : 'rgba(255, 255, 255, 0.34)');
      return (
        <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, cornerStyle]}>
          <GlassComp
            style={[StyleSheet.absoluteFillObject, cornerStyle]}
            glassEffectStyle={glassEffectStyle ?? surfaces.glassEffectStyle ?? 'regular'}
            tintColor={chromeTint}
            colorScheme={isDark ? 'dark' : 'light'}
            isInteractive
            pointerEvents="none"
          />
        </View>
      );
    }

    // Content-bearing overlays (Popover, DropdownMenu, ContextMenu, Select, Dialog, BottomSheet,
    // Sidebar, Toast) render inside RN Modals (separate UIWindows) where UIGlassEffect alone does
    // not Gaussian-blur underlying window text. Layering BlurView underneath a `'clear'` GlassView
    // preserves 100% of the rich ambient GPU blur while adding Apple's iOS 26 Liquid Glass specular
    // rim highlight and optical edge lensing — without `'regular'`'s heavy milky frost wash.
    const resolvedIntensity = intensity ?? surfaces.blurIntensity ?? (isDark ? 55 : 65);
    const scrimAlpha = tintOverlayOpacity ?? (isDark ? 0.24 : 0.28);
    const fallbackTint = isDark ? 'rgba(22, 22, 26, 0.78)' : 'rgba(255, 255, 255, 0.80)';

    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, styles.clipLayer, cornerStyle]}
      >
        {BlurComp ? (
          <>
            <BlurComp
              style={StyleSheet.absoluteFillObject}
              intensity={resolvedIntensity}
              tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
              experimentalBlurMethod={surfaces.androidBlurMethod ?? 'dimezisBlurView'}
              pointerEvents="none"
            />
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                {
                  backgroundColor: isDark
                    ? `rgba(20, 20, 24, ${scrimAlpha})`
                    : `rgba(255, 255, 255, ${scrimAlpha})`,
                },
              ]}
            />
          </>
        ) : null}
        <GlassComp
          style={[StyleSheet.absoluteFillObject, cornerStyle]}
          glassEffectStyle={
            glassEffectStyle ?? (BlurComp ? 'clear' : (surfaces.glassEffectStyle ?? 'regular'))
          }
          tintColor={BlurComp ? surfaces.glassTintColor : (surfaces.glassTintColor ?? fallbackTint)}
          colorScheme={isDark ? 'dark' : 'light'}
          isInteractive={false}
          pointerEvents="none"
        />
      </View>
    );
  }

  // 2. Web CSS frosted glass (`backdropFilter`)
  if (Platform.OS === 'web') {
    const scrimAlpha = tintOverlayOpacity ?? (isDark ? 0.72 : 0.76);
    const webGlassStyle = {
      backgroundColor: isDark
        ? `rgba(24, 24, 27, ${scrimAlpha})`
        : `rgba(255, 255, 255, ${scrimAlpha})`,
      backdropFilter: 'blur(20px) saturate(180%)',
      WebkitBackdropFilter: 'blur(20px) saturate(180%)',
    } as ViewStyle;

    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, styles.clipLayer, cornerStyle, webGlassStyle]}
      />
    );
  }

  // 3. Native GPU Blur (`expo-blur` BlurView on iOS / Android)
  if (surfaces?.blurComponent) {
    const BlurComp = surfaces.blurComponent;
    const resolvedIntensity = intensity ?? surfaces.blurIntensity ?? (isDark ? 50 : 60);
    const tint =
      Platform.OS === 'ios'
        ? isDark
          ? 'systemChromeMaterialDark'
          : 'systemChromeMaterialLight'
        : isDark
          ? 'dark'
          : 'light';
    const scrimAlpha = tintOverlayOpacity ?? (isDark ? 0.34 : 0.38);

    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, styles.clipLayer, cornerStyle]}
      >
        <BlurComp
          style={StyleSheet.absoluteFillObject}
          intensity={resolvedIntensity}
          tint={tint}
          experimentalBlurMethod={surfaces.androidBlurMethod ?? 'dimezisBlurView'}
          pointerEvents="none"
        />
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFillObject,
            {
              backgroundColor: isDark
                ? `rgba(20, 20, 24, ${scrimAlpha})`
                : `rgba(255, 255, 255, ${scrimAlpha})`,
            },
          ]}
        />
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  clipLayer: {
    overflow: 'hidden',
  },
});
