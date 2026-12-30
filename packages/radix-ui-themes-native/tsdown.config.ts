import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts', 'src/reanimated/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  unbundle: true,
  outDir: 'dist',
  clean: true,
  external: [
    'react',
    'react-native',
    'expo',
    'expo-haptics',
    'react-native-reanimated',
    'react-native-gesture-handler',
    'react-native-worklets',
  ],
});
