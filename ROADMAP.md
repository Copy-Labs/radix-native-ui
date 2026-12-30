# Radix Native UI Roadmap

## `0.3.0` Planned Polish & Platform Upgrades

- [ ] **Optional Native GPU Backdrop Blur (`UIVisualEffectView` / `expo-blur` / iOS 26 `LiquidGlass`)**
  - Web already renders true frosted glass via `backdropFilter: 'blur(20px) saturate(180%)'`.
  - Add an optional zero-bloat peer integration (e.g. `expo-blur` / `expo-glass-effect`) so `FloatingTabBar`, `BottomSheet`, `Popover`, and `Sidebar` can opt into true native GPU vibrancy on iOS/Android while keeping the default `radix-native-ui` entry zero-dependency.
- [ ] **iOS `Switch` & `SegmentedControl` Tactile Micro-Polish**
  - Add subtle iOS thumb stretch-on-press (`scaleX` widening while pressed before committing toggle) to `Switch` (respecting `useReducedMotion()`).
  - Evaluate optional drag-to-scrub on `SegmentedControl` matching `FloatingTabBar`'s gesture ergonomics.
- [ ] **Workspace Upgrade to Expo SDK 55 / React Native 0.83 / React 19.2**
  - Dedicated branch (`chore/upgrade-expo-55-rn-83`) with full iOS Simulator + Android Emulator verification.
