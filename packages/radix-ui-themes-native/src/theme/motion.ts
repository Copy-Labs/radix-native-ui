import { Easing, type EasingFunction } from 'react-native';

/**
 * Spring physics preset compatible with React Native's Animated.spring
 */
export interface SpringPreset {
  tension: number;
  friction: number;
}

/**
 * Timing preset compatible with React Native's Animated.timing
 */
export interface TimingPreset {
  duration: number;
  easing: EasingFunction;
}

/**
 * Unified motion tokens for radix-native-ui.
 * Tuned for crisp, iOS-caliber tactile responsiveness on iOS, Android, and Web.
 */
export interface MotionTokens {
  durations: {
    instant: number;
    fast: number;
    normal: number;
    slow: number;
  };
  easings: {
    easeOut: EasingFunction;
    easeInOut: EasingFunction;
    linear: EasingFunction;
  };
  springs: {
    /** Tactile press feedback (buttons, interactive cards) */
    press: SpringPreset;
    /** Crisp control transitions (Switch, SegmentedControl, Tabs, FloatingTabBar) */
    snappy: SpringPreset;
    /** Fluid gesture surfaces (BottomSheet, Sidebar) */
    sheet: SpringPreset;
    /** Subtle settle for sliders and progress */
    gentle: SpringPreset;
  };
  timings: {
    press: TimingPreset;
    popover: TimingPreset;
    field: TimingPreset;
    toast: TimingPreset;
    accordion: TimingPreset;
  };
}

const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
const easeInOut = Easing.bezier(0.4, 0, 0.2, 1);

export const motion: MotionTokens = {
  durations: {
    instant: 0,
    fast: 100,
    normal: 180,
    slow: 280,
  },
  easings: {
    easeOut,
    easeInOut,
    linear: Easing.linear,
  },
  springs: {
    press: { tension: 340, friction: 26 },
    snappy: { tension: 260, friction: 24 },
    sheet: { tension: 65, friction: 11 },
    gentle: { tension: 180, friction: 22 },
  },
  timings: {
    press: { duration: 100, easing: easeOut },
    popover: { duration: 160, easing: easeOut },
    field: { duration: 180, easing: easeOut },
    toast: { duration: 200, easing: easeOut },
    accordion: { duration: 200, easing: easeInOut },
  },
};

/**
 * Resolve an animation duration while respecting the user's reduced-motion preference.
 */
export const getMotionDuration = (duration: number, reducedMotion: boolean): number => {
  return reducedMotion ? 0 : duration;
};
