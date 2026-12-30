import type { RadiusScale, RadiusSize } from './types';

/**
 * Radius scale for React Native
 * Matches createTheme() defaults with medium factor (1)
 */
export const radii: RadiusScale = {
  none: 0,
  small: 4,
  medium: 8,
  large: 12,
  full: 9999,
  thumb: 9999,
};

/**
 * Apply radius factor to get different radius sizes
 */
export const getRadii = (factor: number = 1): RadiusScale => {
  return {
    none: 0,
    small: 4 * factor,
    medium: 8 * factor,
    large: 12 * factor,
    full: 9999,
    thumb: 9999,
  };
};

/**
 * Radius factors for different radius sizes
 */
export const radiusFactors: Record<RadiusSize, number> = {
  none: 0,
  small: 0.5,
  medium: 1,
  large: 1.5,
  full: 2,
};
