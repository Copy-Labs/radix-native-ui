import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Returns `true` when the user has enabled "Reduce Transparency" in OS
 * accessibility settings (iOS Settings -> Accessibility -> Display & Text Size
 * -> Reduce Transparency, or Web `prefers-reduced-transparency: reduce`).
 *
 * `SurfaceBackdrop` uses this to automatically fall back from native GPU blur
 * or Liquid Glass to crisp opaque Radix surfaces for maximum legibility.
 */
export function useReducedTransparency(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function'
    ) {
      return window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
    }
    return false;
  });
  const currentRef = useRef(reduced);

  const updateIfChanged = (next: boolean) => {
    if (currentRef.current !== next) {
      currentRef.current = next;
      setReduced(next);
    }
  };

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return;
      }
      const mq = window.matchMedia('(prefers-reduced-transparency: reduce)');
      updateIfChanged(mq.matches);
      const listener = (event: MediaQueryListEvent) => updateIfChanged(event.matches);
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', listener);
        return () => mq.removeEventListener('change', listener);
      }
      return;
    }

    let mounted = true;
    if (typeof AccessibilityInfo?.isReduceTransparencyEnabled === 'function') {
      const maybePromise = AccessibilityInfo.isReduceTransparencyEnabled();
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise
          .then((enabled) => {
            if (mounted) updateIfChanged(Boolean(enabled));
          })
          .catch(() => {});
      }
    }

    const subscription =
      typeof AccessibilityInfo?.addEventListener === 'function'
        ? AccessibilityInfo.addEventListener('reduceTransparencyChanged', (enabled) => {
            if (mounted) updateIfChanged(Boolean(enabled));
          })
        : null;

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  return reduced;
}
