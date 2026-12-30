# Radix Native UI Roadmap

## `0.3.0` Planned Polish & Platform Upgrades

- [x] **Optional Native GPU Backdrop Blur (`UIVisualEffectView` / `expo-blur` / iOS 26 `LiquidGlass`) (`0.3.0`)**
  - Added zero-dependency `ThemeProvider` `panelBackground="translucent"` + `surfaces` adapter config (`expo-blur` `BlurView`, `expo-glass-effect` `GlassView` + `isGlassAvailable`), `useReducedTransparency()` fallback, and per-surface `material` overrides across all 10 elevated surfaces (`FloatingTabBar`, `BottomSheet`, `Sidebar`, `Select`, `Popover`, `DropdownMenu`, `ContextMenu`, `Dialog`, `AlertDialog`, and `Toast`).
- [x] **iOS `Switch` & `SegmentedControl` Tactile Micro-Polish**
  - Added native-driver iOS thumb stretch-on-press (`scaleX` widening anchored inward), true `UISwitch` proportions, unclipped thumb shadow, and pure cross-fading track fills on `Switch` (respecting `useReducedMotion()`).
  - Upgraded `SegmentedControl` with snappy spring physics, concentric continuous squircle pill, and subtle vertical dividers between inactive segments (`0.2.2`).
- [x] **Remaining Component Polish Sweep (`0.2.3`)**
  - Audited and polished `Dialog`, `AlertDialog`, `Tabs`, `Checkbox`, `Radio`, `CheckboxCards`, `RadioCards`, `Tooltip`, and `Toast` to match the `0.2.x` design bar.
- [ ] **Workspace Upgrade to Expo SDK 55 / React Native 0.83 / React 19.2**
  - Dedicated branch (`chore/upgrade-expo-55-rn-83`) with full iOS Simulator + Android Emulator verification.
