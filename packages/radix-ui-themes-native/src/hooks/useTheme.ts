import {
  useTheme,
  useThemeMode,
  useThemeActions,
  useHaptics,
  useListBackend,
} from '../theme/ThemeProvider';

export { useTheme, useThemeMode, useThemeActions, useHaptics, useListBackend };

/**
 * Hook to get theme colors for the current mode
 * @returns Object with colors for the current mode
 */
export const useThemeColors = () => {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';

  return {
    gray: isDark ? theme.colors.gray.dark : theme.colors.gray,
    background: isDark ? theme.colors.gray.dark[1] : '#ffffff',
    surface: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(255, 255, 255, 0.85)',
    panel: isDark ? theme.colors.gray.dark[2] : '#ffffff',
  };
};

export default useTheme;
