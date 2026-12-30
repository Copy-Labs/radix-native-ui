import { Platform } from 'react-native';
import type { ShadowTokens, ShadowToken } from './types';

/**
 * Shadow tokens for React Native (iOS, Android, and Web).
 * Distinct 1–6 elevation ramp matching Radix Themes' layered shadows, with
 * modern `boxShadow` for crisp parity on RN 0.76+ New Architecture + Web and
 * legacy `shadow*`/`elevation` fields preserved for backwards compatibility.
 */
export const shadows: { light: ShadowTokens; dark: ShadowTokens } = {
  light: {
    1: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.05)',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 1,
        elevation: 1,
        boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
      },
    ],
    2: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.08)',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 3,
        elevation: 2,
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.08), 0 1px 2px -1px rgba(0, 0, 0, 0.06)',
      },
    ],
    3: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.10)',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 6,
        elevation: 3,
        boxShadow: '0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 4px 8px -2px rgba(0, 0, 0, 0.08)',
      },
    ],
    4: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.12)',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 1,
        shadowRadius: 12,
        elevation: 5,
        boxShadow: '0 4px 8px -2px rgba(0, 0, 0, 0.08), 0 8px 16px -4px rgba(0, 0, 0, 0.10)',
      },
    ],
    5: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.15)',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 1,
        shadowRadius: 24,
        elevation: 8,
        boxShadow: '0 8px 16px -4px rgba(0, 0, 0, 0.10), 0 16px 32px -8px rgba(0, 0, 0, 0.14)',
      },
    ],
    6: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.18)',
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 1,
        shadowRadius: 36,
        elevation: 12,
        boxShadow: '0 12px 24px -6px rgba(0, 0, 0, 0.12), 0 24px 48px -12px rgba(0, 0, 0, 0.18)',
      },
    ],
  },
  dark: {
    1: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.25)',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 1,
        elevation: 1,
        boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.28)',
      },
    ],
    2: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.35)',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 1,
        shadowRadius: 3,
        elevation: 2,
        boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.36), 0 1px 2px -1px rgba(0, 0, 0, 0.28)',
      },
    ],
    3: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.42)',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 1,
        shadowRadius: 6,
        elevation: 3,
        boxShadow: '0 2px 6px -1px rgba(0, 0, 0, 0.38), 0 4px 10px -2px rgba(0, 0, 0, 0.42)',
      },
    ],
    4: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.48)',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 1,
        shadowRadius: 12,
        elevation: 5,
        boxShadow: '0 4px 10px -2px rgba(0, 0, 0, 0.42), 0 8px 20px -4px rgba(0, 0, 0, 0.48)',
      },
    ],
    5: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.55)',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 1,
        shadowRadius: 24,
        elevation: 8,
        boxShadow: '0 8px 18px -4px rgba(0, 0, 0, 0.48), 0 16px 36px -8px rgba(0, 0, 0, 0.56)',
      },
    ],
    6: [
      {
        shadowColor: 'rgba(0, 0, 0, 0.62)',
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 1,
        shadowRadius: 36,
        elevation: 12,
        boxShadow: '0 12px 28px -6px rgba(0, 0, 0, 0.54), 0 24px 52px -12px rgba(0, 0, 0, 0.64)',
      },
    ],
  },
};

export const getShadow = (
  shadowLevel: keyof ShadowTokens,
  isDark: boolean = false
): ShadowToken | null => {
  const shadowSet = isDark ? shadows.dark : shadows.light;
  const shadowArray = shadowSet[shadowLevel];
  if (!shadowArray || shadowArray.length === 0) return null;
  const token = shadowArray[0];
  if (Platform.OS === 'android' && (isDark || token.boxShadow)) {
    // RN 0.76+ New Architecture renders `boxShadow` natively on Android; emitting
    // `elevation` alongside `boxShadow` draws double shadows and muddies dark surfaces.
    return { ...token, elevation: 0 };
  }
  return token;
};

export const getShadows = (
  shadowLevel: keyof ShadowTokens,
  isDark: boolean = false
): ShadowToken | null => {
  return getShadow(shadowLevel, isDark);
};
