import React, { createContext, useContext, useEffect, useState, useMemo, useCallback, useRef, ReactNode } from 'react';
import type { Theme, ThemeMode, Color, RadiusSize, ThemeAppearance, ThemeOptions, ThemeFontOptions } from './types';
import type { PanelBackground, SurfaceConfig } from './surfaces';
import { createTheme } from './index';
import { useDeviceColorScheme } from '../hooks/useColorScheme';
import type {
  ResolvedToastConfig,
  ToastConfig,
  ToastController,
  ToastData,
  ToastOptions,
  ToastPromiseOptions,
  ToastVariant,
} from '../components/overlays/Toast.types';
import { DEFAULT_TOAST_CONFIG } from '../components/overlays/Toast.types';
import { ToastViewport, markEvictionOnOverflow } from '../components/overlays/Toast';
import {
  ToastOverlayRendererContext,
  useHasActiveModalHost,
} from '../components/overlays/ModalOverlayHost';
import { triggerHaptic } from '../utils/haptics';

// Gray color type based on available options in the theme
type GrayColor = 'mauve' | 'olive' | 'sage' | 'sand' | 'slate' | 'gray';

const EMPTY_THEME_OPTIONS: ThemeOptions = {};

interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  appearance: ThemeAppearance;
  setMode: (mode: ThemeAppearance) => void;
  toggleMode: () => void;
  // Haptics setting
  haptics: boolean;
  // Surface material configuration (solid vs translucent GPU blur / Liquid Glass)
  panelBackground: PanelBackground;
  surfaces?: SurfaceConfig;
  // Optional global virtualized list backend for FancyList (e.g. LegendList / FlashList)
  listBackend?: React.ComponentType<any>;
  listBackendProps?: Record<string, unknown>;
}

interface ToastStateContextValue {
  toastConfig: ResolvedToastConfig;
  toasts: ToastData[];
}

interface ToastActionsContextValue {
  showToast: (options: ToastOptions) => string;
  hideToast: (id: string) => void;
  removeToast: (id: string) => void;
  hideAllToasts: () => void;
  updateToast: (id: string, options: Partial<ToastOptions>) => void;
  promiseToast: <T>(
    promise: Promise<T> | (() => Promise<T>),
    options: ToastPromiseOptions<T>
  ) => Promise<T>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const ToastStateContext = createContext<ToastStateContextValue | null>(null);
const ToastActionsContext = createContext<ToastActionsContextValue | null>(null);

export { ThemeContext, ToastStateContext, ToastActionsContext };

export const useThemeContext = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }
  return context;
};

export const useToastStateContext = () => {
  const context = useContext(ToastStateContext);
  if (!context) {
    throw new Error('useToastStateContext must be used within a ThemeProvider');
  }
  return context;
};

export const useToastActionsContext = () => {
  const context = useContext(ToastActionsContext);
  if (!context) {
    throw new Error('useToastActionsContext must be used within a ThemeProvider');
  }
  return context;
};

export interface ThemeProviderProps {
  children: ReactNode;

  // ===== THEME CONFIGURATION (Flat Props - Preferred) =====
  /**
   * Primary accent color for the theme
   * @default 'indigo'
   */
  accentColor?: Color;
  /**
   * Gray scale color
   * @default 'mauve'
   */
  grayColor?: GrayColor;
  /**
   * Border radius scale
   * @default 'medium'
   */
  radius?: RadiusSize;
  /**
   * Overall scaling factor (1 = 100%)
   * @default 1
   */
  scaling?: number;
  /**
   * Panel background style for elevated surfaces (`FloatingTabBar`, `BottomSheet`,
   * `Sidebar`, `Select`, `Popover`, `DropdownMenu`, `ContextMenu`, `Dialog`, `Toast`).
   * Pair `'translucent'` with `surfaces` (`expo-blur` / `expo-glass-effect`) on native
   * or use out of the box on Web (`backdropFilter`).
   * @default 'solid'
   */
  panelBackground?: PanelBackground;
  /**
   * Optional native GPU blur / iOS 26 Liquid Glass adapter configuration.
   * Keeps `radix-native-ui` zero-dependency while unlocking native vibrancy when provided.
   */
  surfaces?: SurfaceConfig;
  /**
   * Optional app-wide virtualized list backend used by default by every `FancyList`
   * (e.g. `LegendList` from `@legendapp/list/react-native` or Shopify `FlashList`).
   * Keeps `radix-native-ui` zero-dependency while letting you upgrade all lists in one place.
   */
  listBackend?: React.ComponentType<any>;
  /**
   * Default props forwarded to `listBackend` (e.g. `{ recycleItems: true }`).
   * Merged underneath any per-list `backendProps` on `FancyList`.
   */
  listBackendProps?: Record<string, unknown>;
  /**
   * Global high-contrast default for solid buttons and interactive controls.
   * Pair with `accentColor="gray"` for crisp monochrome black (light) <-> white (dark) inversion.
   * @default false
   */
  highContrast?: boolean;
  /**
   * Custom typography font roles with optional per-weight Android font-family maps
   * (e.g. `{ body: { weights: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold' } } }`).
   */
  fonts?: ThemeFontOptions;

  // ===== RUNTIME BEHAVIOR =====
  /**
   * Initial theme mode. If not provided, will inherit from parent ThemeProvider or use device color scheme.
   * @deprecated Use `appearance` instead for consistency with Radix web
   */
  mode?: ThemeMode;
  /**
   * Color scheme preference ('light' | 'dark' | 'inherit')
   * Alias for `mode` - matches Radix UI Themes web API
   * @default 'inherit'
   */
  appearance?: 'light' | 'dark' | 'inherit';
  /**
   * Force theme mode (overrides parent and device settings)
   */
  forcedMode?: ThemeMode;
  /**
   * Whether to apply background color to the container
   * @default true
   */
  hasBackground?: boolean;
  /**
   * Callback when theme mode changes
   */
  onModeChange?: (mode: ThemeMode) => void;

  // ===== LEGACY SUPPORT =====
  /**
   * Theme options object (legacy - use flat props instead)
   * If provided alongside flat props, flat props take precedence
   */
  themeOptions?: ThemeOptions;

  // ===== TOAST CONFIGURATION =====
  /**
   * Toast configuration options
   */
  toastConfig?: ToastConfig;

  // ===== HAPTICS CONFIGURATION =====
  /**
   * Enable or disable haptic feedback globally
   * @default true
   */
  haptics?: boolean;
}

function fireToastHaptic(variant: ToastVariant) {
  switch (variant) {
    case 'success':
      triggerHaptic('notificationSuccess');
      break;
    case 'error':
      triggerHaptic('notificationError');
      break;
    case 'warning':
      triggerHaptic('notificationWarning');
      break;
    case 'loading':
      break;
    default:
      triggerHaptic('impactLight');
      break;
  }
}

function normalizeToastOption(
  input: string | Omit<ToastOptions, 'variant'>
): Omit<ToastOptions, 'variant'> {
  return typeof input === 'string' ? { title: input } : input;
}

/**
 * Isolated root-only toast state host so toast updates never re-render
 * ThemeContext consumers across the application.
 */
const RootToastHost: React.FC<{
  userToastConfig?: ToastConfig;
  hapticsEnabled: boolean;
  children: ReactNode;
}> = ({ userToastConfig, hapticsEnabled, children }) => {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const toastIdCounter = useRef(0);

  const toastConfig = useMemo<ResolvedToastConfig>(
    () => ({ ...DEFAULT_TOAST_CONFIG, ...userToastConfig }),
    [userToastConfig]
  );

  const toastConfigRef = useRef(toastConfig);
  toastConfigRef.current = toastConfig;
  const hapticsEnabledRef = useRef(hapticsEnabled);
  hapticsEnabledRef.current = hapticsEnabled;

  const showToast = useCallback((options: ToastOptions): string => {
    const cfg = toastConfigRef.current;
    const id = options.id ?? `toast-${++toastIdCounter.current}`;
    const now = Date.now();
    const variant = options.variant || cfg.defaultVariant;
    const isLoading = variant === 'loading';

    const newToast: ToastData = {
      id,
      createdAt: now,
      title: options.title,
      description: options.description,
      variant,
      color: options.color,
      duration: options.duration ?? (isLoading ? Infinity : cfg.duration),
      position: options.position || cfg.position,
      action: options.action,
      onDismiss: options.onDismiss,
      onAutoClose: options.onAutoClose,
      accessibilityLabel: options.accessibilityLabel,
      icon: options.icon,
      showClose: options.showClose ?? !isLoading,
      material: options.material,
      style: options.style,
      visible: true,
      isAnimating: false,
      updateKey: 0,
    };

    if (hapticsEnabledRef.current && cfg.hapticFeedback) {
      fireToastHaptic(variant);
    }

    setToasts((prev) => {
      // Optional `id` deduplication: if an active toast with this ID already exists,
      // update it in-place and bump `updateKey` to reset its countdown timer.
      if (options.id !== undefined) {
        const existingIdx = prev.findIndex((t) => t.id === options.id && !t.leaving);
        if (existingIdx >= 0) {
          return prev.map((t, i) =>
            i === existingIdx
              ? {
                  ...newToast,
                  createdAt: t.createdAt,
                  updateKey: (t.updateKey ?? 0) + 1,
                }
              : t
          );
        }
      }

      const samePosition = prev.filter((t) => t.position === newToast.position);
      const otherPosition = prev.filter((t) => t.position !== newToast.position);

      return [
        ...otherPosition,
        ...markEvictionOnOverflow(samePosition, cfg.maxVisible),
        newToast,
      ];
    });

    return id;
  }, []);

  const hideToast = useCallback((id: string) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id && !t.leaving ? { ...t, leaving: true } : t))
    );
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const hideAllToasts = useCallback(() => {
    setToasts((prev) => prev.map((t) => (t.leaving ? t : { ...t, leaving: true })));
  }, []);

  const updateToast = useCallback((id: string, options: Partial<ToastOptions>) => {
    if (options.variant && hapticsEnabledRef.current && toastConfigRef.current.hapticFeedback) {
      fireToastHaptic(options.variant);
    }
    setToasts((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              ...options,
              updateKey: (t.updateKey ?? 0) + 1,
            }
          : t
      )
    );
  }, []);

  const promiseToast = useCallback(
    async <T,>(
      promiseOrFactory: Promise<T> | (() => Promise<T>),
      options: ToastPromiseOptions<T>
    ): Promise<T> => {
      const loadingOpts = normalizeToastOption(options.loading);
      const id = showToast({
        ...loadingOpts,
        variant: 'loading',
        duration: loadingOpts.duration ?? Infinity,
        showClose: loadingOpts.showClose ?? false,
      });

      try {
        const result = await (typeof promiseOrFactory === 'function'
          ? promiseOrFactory()
          : promiseOrFactory);
        const resolvedSpec =
          typeof options.success === 'function' ? options.success(result) : options.success;
        const successOpts = normalizeToastOption(resolvedSpec);
        updateToast(id, {
          ...successOpts,
          variant: 'success',
          duration: successOpts.duration ?? toastConfigRef.current.duration,
          showClose: successOpts.showClose ?? true,
        });
        return result;
      } catch (err) {
        const rejectedSpec =
          typeof options.error === 'function' ? options.error(err) : options.error;
        const errorOpts = normalizeToastOption(rejectedSpec);
        updateToast(id, {
          ...errorOpts,
          variant: 'error',
          duration: errorOpts.duration ?? toastConfigRef.current.duration,
          showClose: errorOpts.showClose ?? true,
        });
        throw err;
      }
    },
    [showToast, updateToast]
  );

  const toastActionsValue = useMemo<ToastActionsContextValue>(
    () => ({ showToast, hideToast, removeToast, hideAllToasts, updateToast, promiseToast }),
    [showToast, hideToast, removeToast, hideAllToasts, updateToast, promiseToast]
  );

  const toastStateValue = useMemo<ToastStateContextValue>(
    () => ({ toastConfig, toasts }),
    [toastConfig, toasts]
  );

  const renderToastViewport = useCallback(() => <ToastViewport />, []);

  return (
    <ToastActionsContext.Provider value={toastActionsValue}>
      <ToastStateContext.Provider value={toastStateValue}>
        <ToastOverlayRendererContext.Provider value={renderToastViewport}>
          {children}
          <RootAwareToastViewport />
        </ToastOverlayRendererContext.Provider>
      </ToastStateContext.Provider>
    </ToastActionsContext.Provider>
  );
};

const RootAwareToastViewport: React.FC = () => {
  const hasActiveModalHost = useHasActiveModalHost();
  if (hasActiveModalHost) return null;
  return <ToastViewport />;
};

/**
 * ThemeProvider component that provides theme context to all children.
 *
 * Mode resolution priority:
 * 1. forcedMode prop (highest - overrides everything)
 * 2. appearance/mode prop (explicit initial mode)
 * 3. Parent ThemeProvider's mode (inheritance for nested providers)
 * 4. Device color scheme
 * 5. 'light' (default fallback)
 *
 * Theme configuration priority:
 * 1. Flat props (accentColor, radius, etc.) - highest precedence
 * 2. themeOptions object (legacy support)
 * 3. Default values
 */
export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  // Theme config (flat props)
  accentColor,
  grayColor,
  radius,
  scaling,
  panelBackground,
  surfaces,
  listBackend,
  listBackendProps,
  highContrast,
  fonts,
  // Runtime props
  mode: initialMode,
  appearance,
  forcedMode,
  onModeChange,
  // Legacy
  themeOptions = EMPTY_THEME_OPTIONS,
  // Toast
  toastConfig: userToastConfig,
  // Haptics
  haptics: globalHaptics,
}) => {
  // Get parent theme context if it exists (for nested ThemeProviders)
  const parentContext = useContext(ThemeContext);
  const deviceColorScheme = useDeviceColorScheme();

  // Resolve mode from appearance or mode prop
  const resolvedInitialMode: ThemeMode | undefined =
    appearance === 'inherit' ? undefined : (appearance as ThemeMode) ?? initialMode;

  // Initialize mode with priority: resolvedInitialMode > parent mode > device scheme > 'light'
  const [mode, setMode] = useState<ThemeMode>(
    forcedMode ?? resolvedInitialMode ?? parentContext?.mode ?? deviceColorScheme ?? 'light'
  );

  // Handle mode changes from props and parent context
  useEffect(() => {
    if (forcedMode !== undefined) {
      setMode(forcedMode);
    } else if (resolvedInitialMode !== undefined) {
      setMode(resolvedInitialMode);
    } else if (parentContext?.mode !== undefined) {
      setMode(parentContext.mode);
    } else {
      setMode(deviceColorScheme ?? 'light');
    }
  }, [forcedMode, resolvedInitialMode, parentContext?.mode, deviceColorScheme]);

  const onModeChangeRef = useRef(onModeChange);
  onModeChangeRef.current = onModeChange;
  const deviceColorSchemeRef = useRef(deviceColorScheme);
  deviceColorSchemeRef.current = deviceColorScheme;

  const handleSetMode = useCallback((newAppearance: ThemeAppearance) => {
    const nextMode: ThemeMode =
      newAppearance === 'inherit' ? (deviceColorSchemeRef.current ?? 'light') : newAppearance;
    setMode(nextMode);
    onModeChangeRef.current?.(nextMode);
  }, []);

  const toggleMode = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      onModeChangeRef.current?.(next);
      return next;
    });
  }, []);

  // Build theme config: flat props take precedence over themeOptions
  const finalThemeOptions = useMemo<ThemeOptions>(() => {
    return {
      ...themeOptions,
      ...(accentColor !== undefined && { accentColor }),
      ...(grayColor !== undefined && { grayColor }),
      ...(radius !== undefined && { radius }),
      ...(scaling !== undefined && { scaling }),
      ...(highContrast !== undefined && { highContrast }),
      ...(fonts !== undefined && { fonts }),
    };
  }, [themeOptions, accentColor, grayColor, radius, scaling, highContrast, fonts]);

  const theme = useMemo(() => createTheme(finalThemeOptions), [finalThemeOptions]);

  // Resolve haptics, surface & list backend settings from prop, parent provider, or default
  const resolvedHaptics = globalHaptics ?? parentContext?.haptics ?? true;
  const resolvedAppearance = appearance ?? 'inherit';
  const resolvedPanelBackground: PanelBackground =
    panelBackground ?? parentContext?.panelBackground ?? 'solid';
  const resolvedSurfaces = surfaces ?? parentContext?.surfaces;
  const resolvedListBackend =
    listBackend ?? themeOptions.listBackend ?? parentContext?.listBackend;
  const resolvedListBackendProps =
    listBackendProps ?? themeOptions.listBackendProps ?? parentContext?.listBackendProps;

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      mode,
      appearance: resolvedAppearance,
      setMode: handleSetMode,
      toggleMode,
      haptics: resolvedHaptics,
      panelBackground: resolvedPanelBackground,
      surfaces: resolvedSurfaces,
      listBackend: resolvedListBackend,
      listBackendProps: resolvedListBackendProps,
    }),
    [
      theme,
      mode,
      resolvedAppearance,
      handleSetMode,
      toggleMode,
      resolvedHaptics,
      resolvedPanelBackground,
      resolvedSurfaces,
      resolvedListBackend,
      resolvedListBackendProps,
    ]
  );

  // Only the root ThemeProvider owns ToastState + ToastViewport; nested
  // ThemeProviders (e.g. a dark section) inherit the root toast stack without
  // mounting duplicate ToastViewports.
  if (parentContext) {
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
  }

  return (
    <ThemeContext.Provider value={value}>
      <RootToastHost userToastConfig={userToastConfig} hapticsEnabled={resolvedHaptics}>
        {children}
      </RootToastHost>
    </ThemeContext.Provider>
  );
};

/**
 * Hook to access the current theme
 */
export const useTheme = (): Theme => {
  return useThemeContext().theme;
};

/**
 * Hook to access the current theme mode
 */
export const useThemeMode = (): ThemeMode => {
  return useThemeContext().mode;
};

/**
 * Hook to access theme mode setter and toggle
 */
export const useThemeActions = () => {
  const { setMode, toggleMode, mode, appearance } = useThemeContext();
  return useMemo(
    () => ({ setMode, toggleMode, mode, appearance }),
    [setMode, toggleMode, mode, appearance]
  );
};

/**
 * Hook to access the global haptics setting
 * @returns boolean - whether haptics are enabled globally
 */
export const useHaptics = (): boolean => {
  return useThemeContext().haptics;
};

/**
 * Hook to access the active panel background preference (`'solid' | 'translucent'`).
 */
export const usePanelBackground = (): PanelBackground => {
  return useThemeContext().panelBackground;
};

/**
 * Hook to access optional native surface blur / Liquid Glass adapters from `ThemeProvider`.
 */
export const useSurfaceConfig = (): SurfaceConfig | undefined => {
  return useThemeContext().surfaces;
};

/**
 * Hook to access the optional app-wide virtualized list backend (`LegendList`, `FlashList`, etc.)
 * and default backend props configured on `ThemeProvider`.
 */
export const useListBackend = () => {
  const { listBackend, listBackendProps } = useThemeContext();
  return useMemo(
    () => ({ listBackend, listBackendProps }),
    [listBackend, listBackendProps]
  );
};

/**
 * Hook to access toast functionality. Subscribes only to stable toast actions,
 * so callers never re-render when toasts are shown, updated, or dismissed.
 */
export const useToast = (): ToastController => {
  const { showToast, hideToast, hideAllToasts, updateToast, promiseToast } =
    useToastActionsContext();

  return useMemo<ToastController>(
    () => ({
      show: showToast,
      success: (options: Omit<ToastOptions, 'variant'>) =>
        showToast({ ...options, variant: 'success' }),
      error: (options: Omit<ToastOptions, 'variant'>) =>
        showToast({ ...options, variant: 'error' }),
      warning: (options: Omit<ToastOptions, 'variant'>) =>
        showToast({ ...options, variant: 'warning' }),
      info: (options: Omit<ToastOptions, 'variant'>) =>
        showToast({ ...options, variant: 'info' }),
      accent: (options: Omit<ToastOptions, 'variant'>) =>
        showToast({ ...options, variant: 'accent' }),
      loading: (options: Omit<ToastOptions, 'variant'>) =>
        showToast({
          duration: Infinity,
          showClose: false,
          ...options,
          variant: 'loading',
        }),
      promise: promiseToast,
      hide: hideToast,
      hideAll: hideAllToasts,
      update: updateToast,
    }),
    [showToast, hideToast, hideAllToasts, updateToast, promiseToast]
  );
};

export default ThemeProvider;
