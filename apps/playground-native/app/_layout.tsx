// import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LegendList } from '@legendapp/list/react-native';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  ThemeProvider,
  useTheme,
  useThemeActions,
  useThemeMode,
  type SurfaceConfig,
} from 'radix-native-ui';
import { SafeAreaView } from 'react-native-safe-area-context';

const ROOT_SURFACES: SurfaceConfig = {
  blurComponent: BlurView,
  glassComponent: GlassView,
  isGlassAvailable: isLiquidGlassAvailable,
};

const ROOT_LIST_BACKEND_PROPS = {
  recycleItems: true,
};

export const unstable_settings = {
  anchor: 'index',
};

function AppContent() {
  const theme = useTheme();
  const mode = useThemeMode();
  const backgroundColor = mode === 'dark' ? theme.colors.gray.dark[2] : theme.colors.gray[2];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: backgroundColor }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="demo" options={{ headerShown: false }} />
        <Stack.Screen name="tabs" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} backgroundColor={backgroundColor} />
    </SafeAreaView>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider
        accentColor="indigo"
        radius="large"
        scaling={1}
        surfaces={ROOT_SURFACES}
        listBackend={LegendList}
        listBackendProps={ROOT_LIST_BACKEND_PROPS}
      >
        <AppContent />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
