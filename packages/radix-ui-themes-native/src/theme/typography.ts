import { Platform, type TextStyle } from 'react-native';
import type { FontToken, FontWeightKey, TypographyTokens } from './types';

export const SYSTEM_SANS =
  Platform.select({
    ios: 'System',
    android: 'Roboto',
    web: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    default: 'System',
  }) ?? 'System';

export const SYSTEM_MONO =
  Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    web: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
    default: 'monospace',
  }) ?? 'monospace';

export const SYSTEM_SERIF =
  Platform.select({
    ios: 'Georgia',
    android: 'serif',
    web: 'Georgia, Cambria, "Times New Roman", Times, serif',
    default: 'serif',
  }) ?? 'serif';

const NUMERIC_WEIGHT_TO_KEY: Record<string, FontWeightKey> = {
  '100': 'thin',
  '200': 'thin',
  '300': 'light',
  '400': 'regular',
  normal: 'regular',
  '500': 'medium',
  '600': 'semibold',
  '700': 'bold',
  bold: 'bold',
  '800': 'extrabold',
  '900': 'black',
};

/**
 * Convert a React Native `fontWeight` style value (`'500'`, `'600'`, `'bold'`, etc.)
 * into its semantic `FontWeightKey`.
 */
export function fontWeightToKey(fontWeight?: TextStyle['fontWeight']): FontWeightKey | undefined {
  if (fontWeight === undefined || fontWeight === null) return undefined;
  return NUMERIC_WEIGHT_TO_KEY[String(fontWeight)];
}

/**
 * Resolve `fontFamily` and `fontWeight` for a typography role token and requested weight.
 *
 * When the theme provides a per-weight `weights` map (e.g. `{ medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold' }`),
 * this resolves the exact loaded face and omits `fontWeight` so Android never falls back to system Roboto
 * and iOS never double-bolds custom faces.
 */
export function resolveFontForWeight(
  token: FontToken | undefined,
  weight: FontWeightKey | undefined,
  fontWeights: TypographyTokens['fontWeights'],
  explicitFontFamily?: string,
  options?: { useTokenDefaultWeight?: boolean }
): { fontFamily?: string; fontWeight?: TextStyle['fontWeight'] } {
  if (explicitFontFamily) {
    return {
      fontFamily: explicitFontFamily,
      fontWeight: weight
        ? fontWeights[weight]
        : options?.useTokenDefaultWeight
          ? token?.fontWeight
          : undefined,
    };
  }

  if (token?.weights) {
    const effectiveKey: FontWeightKey =
      weight ?? (token.fontWeight ? NUMERIC_WEIGHT_TO_KEY[token.fontWeight] : undefined) ?? 'regular';
    const mappedFace =
      token.weights[effectiveKey] ??
      (effectiveKey === 'semibold' ? token.weights.bold ?? token.weights.medium : undefined) ??
      token.weights.regular;

    if (mappedFace) {
      return { fontFamily: mappedFace, fontWeight: undefined };
    }
  }

  const customFamily =
    token?.fontFamily && token.fontFamily !== SYSTEM_SANS ? token.fontFamily : undefined;

  return {
    fontFamily: customFamily,
    fontWeight: weight
      ? fontWeights[weight]
      : options?.useTokenDefaultWeight
        ? token?.fontWeight
        : undefined,
  };
}

/**
 * Typography tokens for React Native.
 * Letter-spacing values are in React Native density-independent pixels (dp/pt),
 * tuned to match web Radix Themes' optical tightening on large display headings
 * (~ -0.0125em to -0.025em).
 */
export const typography: TypographyTokens = {
  fontSizes: {
    1: { fontSize: 12, lineHeight: 16, letterSpacing: 0.03 },
    2: { fontSize: 14, lineHeight: 20, letterSpacing: 0 },
    3: { fontSize: 16, lineHeight: 24, letterSpacing: 0 },
    4: { fontSize: 18, lineHeight: 26, letterSpacing: -0.05 },
    5: { fontSize: 20, lineHeight: 28, letterSpacing: -0.1 },
    6: { fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
    7: { fontSize: 28, lineHeight: 36, letterSpacing: -0.45 },
    8: { fontSize: 35, lineHeight: 40, letterSpacing: -0.7 },
    9: { fontSize: 60, lineHeight: 60, letterSpacing: -1.5 },
  },
  fontWeights: {
    thin: '200',
    light: '300',
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900',
  },
  lineHeights: {
    1: 16,
    2: 20,
    3: 24,
    4: 26,
    5: 28,
    6: 30,
    7: 36,
    8: 40,
    9: 60,
  },
  letterSpacings: {
    1: 0.03,
    2: 0,
    3: 0,
    4: -0.05,
    5: -0.1,
    6: -0.3,
    7: -0.45,
    8: -0.7,
    9: -1.5,
  },
  fonts: {
    body: {
      fontFamily: SYSTEM_SANS,
      fontWeight: '400',
      fontStyle: 'normal',
    },
    heading: {
      fontFamily: SYSTEM_SANS,
      fontWeight: '700',
      fontStyle: 'normal',
    },
    code: {
      fontFamily: SYSTEM_MONO,
      fontWeight: '400',
      fontStyle: 'normal',
    },
    strong: {
      fontFamily: SYSTEM_SANS,
      fontWeight: '700',
      fontStyle: 'normal',
    },
    em: {
      fontFamily: SYSTEM_SERIF,
      fontWeight: '400',
      fontStyle: 'italic',
    },
    quote: {
      fontFamily: SYSTEM_SERIF,
      fontWeight: '400',
      fontStyle: 'italic',
    },
  },
};

/**
 * Apply scaling to typography values
 */
export const getTypography = (scaling: number = 1): TypographyTokens => {
  return {
    fontSizes: {
      1: { fontSize: 12 * scaling, lineHeight: 16 * scaling, letterSpacing: typography.letterSpacings[1] },
      2: { fontSize: 14 * scaling, lineHeight: 20 * scaling, letterSpacing: typography.letterSpacings[2] },
      3: { fontSize: 16 * scaling, lineHeight: 24 * scaling, letterSpacing: typography.letterSpacings[3] },
      4: { fontSize: 18 * scaling, lineHeight: 26 * scaling, letterSpacing: typography.letterSpacings[4] },
      5: { fontSize: 20 * scaling, lineHeight: 28 * scaling, letterSpacing: typography.letterSpacings[5] },
      6: { fontSize: 24 * scaling, lineHeight: 30 * scaling, letterSpacing: typography.letterSpacings[6] },
      7: { fontSize: 28 * scaling, lineHeight: 36 * scaling, letterSpacing: typography.letterSpacings[7] },
      8: { fontSize: 35 * scaling, lineHeight: 40 * scaling, letterSpacing: typography.letterSpacings[8] },
      9: { fontSize: 60 * scaling, lineHeight: 60 * scaling, letterSpacing: typography.letterSpacings[9] },
    },
    fontWeights: typography.fontWeights,
    lineHeights: {
      1: 16 * scaling,
      2: 20 * scaling,
      3: 24 * scaling,
      4: 26 * scaling,
      5: 28 * scaling,
      6: 30 * scaling,
      7: 36 * scaling,
      8: 40 * scaling,
      9: 60 * scaling,
    },
    letterSpacings: typography.letterSpacings,
    fonts: typography.fonts,
  };
};

/**
 * Font families available in the theme
 */
export const fontFamilies = {
  default: SYSTEM_SANS,
  body: SYSTEM_SANS,
  heading: SYSTEM_SANS,
  code: SYSTEM_MONO,
  mono: SYSTEM_MONO,
  serif: SYSTEM_SERIF,
};

/**
 * Scaling options for typography
 */
export const scalingOptions = {
  '90%': 0.9,
  '95%': 0.95,
  '100%': 1,
  '105%': 1.05,
  '110%': 1.1,
};
