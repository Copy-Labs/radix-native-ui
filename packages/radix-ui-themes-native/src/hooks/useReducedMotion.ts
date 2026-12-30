import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Returns whether the user has enabled Reduced Motion at the OS/browser level.
 *
 * - iOS / Android: queries `AccessibilityInfo.isReduceMotionEnabled()` and
 *   subscribes to `reduceMotionChanged`.
 * - Web: reads `matchMedia('(prefers-reduced-motion: reduce)')` and listens
 *   for changes (safe during SSR where `window` is absent).
 */
export const useReducedMotion = (): boolean => {
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const currentRef = useRef(reducedMotion);

  const updateIfChanged = (next: boolean) => {
    if (currentRef.current !== next) {
      currentRef.current = next;
      setReducedMotion(next);
    }
  };

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return;
      }
      const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      updateIfChanged(mediaQuery.matches);

      const handleChange = (event: MediaQueryListEvent) => {
        updateIfChanged(event.matches);
      };

      if (typeof mediaQuery.addEventListener === 'function') {
        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
      }
      return;
    }

    let mounted = true;

    if (typeof AccessibilityInfo?.isReduceMotionEnabled === 'function') {
      const maybePromise = AccessibilityInfo.isReduceMotionEnabled();
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise
          .then((enabled) => {
            if (mounted) {
              updateIfChanged(Boolean(enabled));
            }
          })
          .catch(() => {});
      }
    }

    const subscription =
      typeof AccessibilityInfo?.addEventListener === 'function'
        ? AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
            if (mounted) {
              updateIfChanged(Boolean(enabled));
            }
          })
        : null;

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  return reducedMotion;
};

export default useReducedMotion;
