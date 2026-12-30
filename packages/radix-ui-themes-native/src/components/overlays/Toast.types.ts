import type { StyleProp, ViewStyle, TextStyle } from 'react-native';
import type { Color } from '../../theme';
import type { SurfaceMaterial } from '../../theme/surfaces';
import type { ReactNode } from 'react';

// ============================================================================
// Toast Variants
// ============================================================================

export type ToastVariant =
  | 'default'
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'accent'
  | 'loading';

// ============================================================================
// Toast Position & Stack Behavior
// ============================================================================

export type ToastPosition = 'top' | 'bottom';

/**
 * How multiple simultaneous toasts render:
 * - `'collapsed'` (default): iOS Notification Center / Sonner depth-stacked deck
 *   where the newest toast sits in front and older toasts peek behind at subtle scale.
 *   Tap (or pull inward) to fan all toasts open; tap "Show less" to collapse back.
 * - `'expanded'`: Classic vertical list showing every toast at full height.
 */
export type ToastStackBehavior = 'collapsed' | 'expanded';

// ============================================================================
// Toast Action
// ============================================================================

export interface ToastAction {
  /**
   * Label for the action button
   */
  label: string;
  /**
   * Callback when action is pressed
   */
  onPress: () => void;
}

// ============================================================================
// Toast Options (for showing a toast)
// ============================================================================

export interface ToastOptions {
  /**
   * Optional stable identifier for deduplication.
   * When a visible toast with the same `id` already exists, it updates in-place
   * and resets its auto-dismiss timer instead of spawning a duplicate.
   */
  id?: string;

  /**
   * Toast title (required)
   */
  title: string;

  /**
   * Optional description text
   */
  description?: string;

  /**
   * Visual variant
   * @default 'default'
   */
  variant?: ToastVariant;

  /**
   * Override color (overrides variant color)
   */
  color?: Color;

  /**
   * Duration in milliseconds before auto-dismiss
   * Set to Infinity for no auto-dismiss
   * @default 5000 (from ThemeProvider config)
   */
  duration?: number;

  /**
   * Position override for this specific toast
   * @default from ThemeProvider config
   */
  position?: ToastPosition;

  /**
   * Optional action button
   */
  action?: ToastAction;

  /**
   * Callback when toast is dismissed (manually or auto)
   */
  onDismiss?: () => void;

  /**
   * Callback when toast auto-closes (not when manually dismissed)
   */
  onAutoClose?: () => void;

  /**
   * Accessibility label for screen readers
   */
  accessibilityLabel?: string;

  /**
   * Custom icon (React node). Omit for automatic semantic status badges on
   * `success` / `error` / `warning` / `info` / `loading`, or pass `null` to hide.
   */
  icon?: ReactNode | null;

  /**
   * Whether to show close button
   * @default true (false for `loading` variant)
   */
  showClose?: boolean;

  /**
   * Optional per-toast surface material override (`'solid' | 'blur' | 'glass'`).
   * Overrides `toastConfig.material` and `ThemeProvider` `panelBackground`.
   */
  material?: SurfaceMaterial;

  /**
   * Custom style for the toast container
   */
  style?: StyleProp<ViewStyle>;
}

/**
 * Configuration for `toast.promise(promise, options)`.
 */
export interface ToastPromiseOptions<T = unknown> {
  /** Loading toast title or full options while the promise is pending. */
  loading: string | Omit<ToastOptions, 'variant'>;
  /** Success toast title, options, or resolver called with the resolved value. */
  success:
    | string
    | Omit<ToastOptions, 'variant'>
    | ((data: T) => string | Omit<ToastOptions, 'variant'>);
  /** Error toast title, options, or resolver called with the rejection reason. */
  error:
    | string
    | Omit<ToastOptions, 'variant'>
    | ((error: unknown) => string | Omit<ToastOptions, 'variant'>);
}

// ============================================================================
// Toast Data (internal state)
// ============================================================================

export interface ToastData extends Required<Pick<ToastOptions, 'title'>> {
  /**
   * Unique identifier for the toast
   */
  id: string;

  /**
   * Timestamp when toast was created
   */
  createdAt: number;

  /**
   * Toast title
   */
  title: string;

  /**
   * Optional description
   */
  description?: string;

  /**
   * Variant
   */
  variant: ToastVariant;

  /**
   * Override color
   */
  color?: Color;

  /**
   * Duration (ms)
   */
  duration: number;

  /**
   * Position
   */
  position: ToastPosition;

  /**
   * Optional action
   */
  action?: ToastAction;

  /**
   * Dismiss callback
   */
  onDismiss?: () => void;

  /**
   * Auto-close callback
   */
  onAutoClose?: () => void;

  /**
   * Accessibility label
   */
  accessibilityLabel?: string;

  /**
   * Custom icon (`null` suppresses the built-in semantic badge)
   */
  icon?: ReactNode | null;

  /**
   * Show close button
   */
  showClose: boolean;

  /**
   * Per-toast surface material override
   */
  material?: SurfaceMaterial;

  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;

  /**
   * Whether the toast is currently visible (for animation)
   */
  visible: boolean;

  /**
   * Animation state
   */
  isAnimating: boolean;

  /**
   * Incremented when an existing toast is updated in-place (via `id` dedup or `toast.update`)
   * so the auto-dismiss countdown cleanly resets.
   */
  updateKey?: number;

  /**
   * Internal: dismissal was requested (hide/hideAll/max-visible eviction).
   * The mounted toast plays its exit animation, then removes itself — so
   * every path off-screen is animated, never popped.
   */
  leaving?: boolean;
}

// ============================================================================
// Toast Config (ThemeProvider prop)
// ============================================================================

export interface ToastConfig {
  /**
   * Position of toast container
   * @default 'bottom'
   */
  position?: ToastPosition;

  /**
   * Maximum number of visible toasts in stack
   * @default 3
   */
  maxVisible?: number;

  /**
   * Default duration in milliseconds
   * @default 5000
   */
  duration?: number;

  /**
   * Default variant
   * @default 'default'
   */
  defaultVariant?: ToastVariant;

  /**
   * Whether toasts can be dismissed by swiping
   * @default true
   */
  swipeToDismiss?: boolean;

  /**
   * Gap between stacked toasts (in pixels)
   * @default 8
   */
  gap?: number;

  /**
   * Whether to enable haptic feedback
   * @default true
   */
  hapticFeedback?: boolean;

  /**
   * Stack layout behavior for multiple simultaneous toasts (`'collapsed'` | `'expanded'`).
   * @default 'collapsed'
   */
  stackBehavior?: ToastStackBehavior;

  /**
   * Optional default surface material override for all toasts (`'solid' | 'blur' | 'glass'`).
   * Omit to inherit from `ThemeProvider` `panelBackground` / `surfaces`.
   */
  material?: SurfaceMaterial;
}

export type ResolvedToastConfig = Required<Omit<ToastConfig, 'material'>> & {
  material?: SurfaceMaterial;
};

// ============================================================================
// Toast Controller (returned by useToast)
// ============================================================================

export interface ToastController {
  /**
   * Show a toast with options
   * @returns Toast ID for programmatic dismissal
   */
  show: (options: ToastOptions) => string;

  /**
   * Show a success toast
   */
  success: (options: Omit<ToastOptions, 'variant'>) => string;

  /**
   * Show an error toast
   */
  error: (options: Omit<ToastOptions, 'variant'>) => string;

  /**
   * Show a warning toast
   */
  warning: (options: Omit<ToastOptions, 'variant'>) => string;

  /**
   * Show an info toast
   */
  info: (options: Omit<ToastOptions, 'variant'>) => string;

  /**
   * Show an accent toast
   */
  accent: (options: Omit<ToastOptions, 'variant'>) => string;

  /**
   * Show a loading toast (defaults to `duration: Infinity`, `showClose: false`)
   */
  loading: (options: Omit<ToastOptions, 'variant'>) => string;

  /**
   * Bind a toast to an async promise: shows a loading toast, then morphs in-place
   * to `success` or `error` when settled.
   */
  promise: <T>(
    promise: Promise<T> | (() => Promise<T>),
    options: ToastPromiseOptions<T>
  ) => Promise<T>;

  /**
   * Hide a specific toast by ID
   */
  hide: (id: string) => void;

  /**
   * Hide all toasts
   */
  hideAll: () => void;

  /**
   * Update an existing toast
   */
  update: (id: string, options: Partial<ToastOptions>) => void;
}

// ============================================================================
// Toast Context Value
// ============================================================================

export interface ToastContextValue {
  /**
   * Current toast configuration
   */
  config: ResolvedToastConfig;

  /**
   * Array of active toasts
   */
  toasts: ToastData[];

  /**
   * Show a toast
   */
  showToast: (options: ToastOptions) => string;

  /**
   * Hide a toast (requests its animated exit; the toast removes itself once
   * the animation finishes)
   */
  hideToast: (id: string) => void;

  /**
   * Remove a toast from state immediately (no exit animation) — used by the
   * viewport once a toast has already animated out.
   */
  removeToast: (id: string) => void;

  /**
   * Hide all toasts
   */
  hideAllToasts: () => void;

  /**
   * Update a toast
   */
  updateToast: (id: string, options: Partial<ToastOptions>) => void;
}

// ============================================================================
// Toast Component Props
// ============================================================================

export interface ToastRootProps {
  /**
   * Toast data
   */
  toast: ToastData;

  /**
   * Called when toast is dismissed
   */
  onDismiss: () => void;

  /**
   * Config for styling
   */
  config: ResolvedToastConfig;

  /**
   * Visual index in the stack (0 = first rendered in container).
   */
  index: number;

  /**
   * Distance from the front (newest) toast in this position's stack (0 = front).
   */
  depth?: number;

  /**
   * Total active (non-leaving) toasts in this position's stack.
   */
  stackCount?: number;

  /**
   * Whether the stack is currently collapsed into a fanned deck.
   */
  collapsed?: boolean;

  /**
   * Called when a collapsed multi-toast stack is tapped or pulled inward to expand.
   */
  onExpandStack?: () => void;

  /**
   * Reports the measured height of the front toast so the collapsed deck sizes cleanly.
   */
  onMeasureHeight?: (height: number) => void;

  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

export interface ToastViewportProps {
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

export interface ToastTitleProps {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}

export interface ToastDescriptionProps {
  children: ReactNode;
  style?: StyleProp<TextStyle>;
}

export interface ToastCloseProps {
  children?: ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export interface ToastActionProps {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

// ============================================================================
// Default Config
// ============================================================================

export const DEFAULT_TOAST_CONFIG: ResolvedToastConfig = {
  position: 'bottom',
  maxVisible: 3,
  duration: 5000,
  defaultVariant: 'default',
  swipeToDismiss: true,
  gap: 8,
  hapticFeedback: true,
  stackBehavior: 'collapsed',
  material: undefined,
};
