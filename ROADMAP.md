# Radix Native UI Roadmap

## `0.3.0` Planned Polish & Platform Upgrades

- [ ] **Optional Native GPU Backdrop Blur (`UIVisualEffectView` / `expo-blur` / iOS 26 `LiquidGlass`)**
  - Web already renders true frosted glass via `backdropFilter: 'blur(20px) saturate(180%)'`.
  - Add an optional zero-bloat peer integration (e.g. `expo-blur` / `expo-glass-effect`) so `FloatingTabBar`, `BottomSheet`, `Popover`, and `Sidebar` can opt into true native GPU vibrancy on iOS/Android while keeping the default `radix-native-ui` entry zero-dependency.
- [x] **iOS `Switch` & `SegmentedControl` Tactile Micro-Polish**
  - Added native-driver iOS thumb stretch-on-press (`scaleX` widening anchored inward), true `UISwitch` proportions, unclipped thumb shadow, and pure cross-fading track fills on `Switch` (respecting `useReducedMotion()`).
  - Upgraded `SegmentedControl` with snappy spring physics, concentric continuous squircle pill, and subtle vertical dividers between inactive segments (`0.2.2`).
- [ ] **Remaining Component Polish Sweep (`0.2.3` / `0.3.0`)**
  - Audit and polish `Dialog`, `AlertDialog`, `Tabs`, `Checkbox`, `Radio`, `CheckboxCards`, `RadioCards`, `Tooltip`, and `Toast` to match the `0.2.2` design bar.
- [ ] **Workspace Upgrade to Expo SDK 55 / React Native 0.83 / React 19.2**
  - Dedicated branch (`chore/upgrade-expo-55-rn-83`) with full iOS Simulator + Android Emulator verification.
