# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-12-30

### Added
- **Zero-dependency Opt-in Native GPU Blur & iOS 26 Liquid Glass (`ThemeProvider` `panelBackground` + `surfaces`)**:
  - Added `SurfaceMaterial` (`'solid' | 'blur' | 'glass'`), `PanelBackground` (`'solid' | 'translucent'`), `SurfaceConfig`, `SurfaceAdapterComponent`, and `resolveSurfaceMaterial()` in `theme/surfaces`.
  - Added `useReducedTransparency()` hook observing iOS/Android `AccessibilityInfo.isReduceTransparencyEnabled()` and Web `prefers-reduced-transparency: reduce` so translucent surfaces automatically fall back to crisp opaque Radix surfaces when Reduce Transparency is enabled.
  - Added `SurfaceBackdrop` and `useResolvedSurfaceMaterial()` rendering native iOS 26+ Liquid Glass (`GlassView` from `expo-glass-effect` with `colorScheme` synced to `ThemeProvider`'s active light/dark mode and `isInteractive` shimmer on `FloatingTabBar`), native GPU blur (`BlurView` from `expo-blur` + contrast scrim on iOS/Android), or Web CSS `backdropFilter`, keeping host views `overflow: 'visible'` so iOS shadows are never clipped.
  - Wired `panelBackground` and `surfaces` into `ThemeProvider` (with inheritance across nested providers) and exported `usePanelBackground()` and `useSurfaceConfig()`.
  - Added optional per-surface `material?: 'solid' | 'blur' | 'glass'` prop and `SurfaceBackdrop` integration across all 10 elevated surfaces: `FloatingTabBar` (core + Reanimated), `BottomSheet` (core + Reanimated), `Sidebar` (core + Reanimated), `Select`, `Popover`, `DropdownMenu`, `ContextMenu`, `Dialog`, `AlertDialog`, and `Toast`.
  - Declared `expo-blur` and `expo-glass-effect` as optional peer dependencies (`peerDependenciesMeta.*.optional = true`) while keeping the default `radix-native-ui` entry 100% zero-dependency.
- **iOS Anchor-Origin Overlay Bloom & Retract (`Popover`, `DropdownMenu`, `ContextMenu`, `Select`, `Tooltip`)**:
  - Upgraded `useOverlayPopInAnimation` + added `useOverlayPresence` to compute valid React Native `<x> <y>` `transformOrigin` from resolved `actualSide` + `align` with spring bloom entry (`scale: 0.78 -> 1` + directional micro-slide) AND snappy anchor-retract exit (`scale -> 0.86` + fade out before unmounting) identically on iOS, Android, and Web (respecting `useReducedMotion()`).
  - Upgraded `DropdownMenu.SubContent` (nested submenus) with matching spring bloom/retract animations, `SurfaceBackdrop` material inheritance, `20px` continuous squircle corners, and automatic screen-edge direction flipping / inline fallback on narrow mobile viewports.
  - Upgraded outer floating cards to `20px` continuous squircle corners with concentric `14px` inner item rows, rounded `45°` squircle arrows on `Tooltip` & `Popover`, and a snappier `320ms` default `longPressDuration` on `Tooltip`.
- **Sonner / iOS Notification Center `Toast` Upgrade**:
  - Added collapsed depth-stacking (`toastConfig.stackBehavior: 'collapsed' | 'expanded'`, defaulting to `'collapsed'` fanned deck with tap/pull-to-expand and `"Show less"` / `"Clear all"` controls).
  - Added built-in zero-dependency semantic status icon badges (`success`, `error`, `warning`, `info`, `loading`) with high-contrast neutral titles, soft pill `action` buttons, calm circular `close` buttons, and `20px` continuous squircle corners.
  - Added natural directional swipe-to-dismiss (up for `top`, down for `bottom`, plus left/right horizontal) with velocity flick detection and live drag fade.
  - Added `toast.loading()`, `toast.promise()`, `id` deduplication (`toast.show({ id })`), per-toast `material` / `toastConfig.material`, and real variant-aware haptics wired to `toastConfig.hapticFeedback`.
- **iOS 26 `Dialog` & `AlertDialog` Redesign**:
  - Upgraded `Dialog.Content` and `AlertDialog.Content` to iOS 26 `28px` continuous squircle corners, focused `AlertDialog` proportions (`maxWidth: 324`), signature iOS alert `1.08 -> 1` spring settle + `150ms` `1 -> 0.94` exit animations on both `Dialog` and `AlertDialog`, `size={3}` body typography, and trailing-safe `Dialog.Title` spacing.
  - Added `Dialog.Footer` and `AlertDialog.Footer` (`layout: 'equal' | 'row' | 'stacked'`) with equal-width `radius="full"` pill action buttons.
  - Fixed `AlertDialog.Cancel` silently dropping caller `onPress` callbacks and added `asChild` support to `AlertDialog.Cancel` and `AlertDialog.Action`.
- **Neutral Form Field Surfaces (`TextField`, `TextArea`)**:
  - Aligned `TextField` default `variant` to `'surface'` (matching Radix UI Web and `Select`) and made default `surface`/`soft` fills neutral (`#ffffff` / `gray.dark[1]` for `surface`, `grayAlpha[3]` for `soft`) unless an explicit `color` prop is passed, eliminating unintended accent-colored backgrounds on unfocused inputs while keeping theme-accent focus rings and borders.
- **Continuous Squircle & Tactile Polish (`CheckboxCards`, `RadioCards`, `Callout`, `Button`, `IconButton`)**:
  - Upgraded `CheckboxCards` and `RadioCards` to generous `>= 14px` continuous squircle corners (preserving `radius="none"` and `radius="full"`), crisp single-pixel selection borders, subtle light-mode card elevation, and direction-aware row/column sizing (`flex: 1` in rows, `width: '100%'` in columns).
  - Upgraded `Callout` with continuous squircle corners, a `radius` prop, `SizeInput` support, subtle tinted borders on `soft` callouts, auto-sized `Callout.Icon` without overriding explicit child color, and fixed `flex: 1` stretching in vertical stacks (`width: '100%'`).
  - Upgraded `Button` and `IconButton` with continuous squircle proportions, consistent aligned heights (`32 / 40 / 48 / 56`), `SizeInput` support, zero-width-jump `loading` state on `Button` (overlaying centered `ActivityIndicator` over hidden content), and properly disabled interaction when `IconButton` is `loading`.
- **Global `listBackend` & Data Display / Utility Polish (`ThemeProvider`, `FancyList`, `Progress`, `DataList`, `Tooltip`, `Spacer`, `Skeleton`, `Table`)**:
  - Added optional app-wide `listBackend` and `listBackendProps` on `ThemeProvider` (plus `useListBackend()`) so apps can configure `LegendList` (with `recycleItems: true`) or `FlashList` once at the root while keeping `radix-native-ui` 100% zero-dependency.
  - Upgraded `FancyList` with `variant?: 'surface' | 'ghost'`, `radius`, crisp `#ffffff` / `gray.dark[2]` grouped card chrome, continuous squircle corners clipped on the outer container, `StyleSheet.hairlineWidth` dividers, and fixed `scrollable={false}` (restoring `itemPadding`, dividers, component-function slots, and `ListEmptyComponent`).
  - Fixed `Skeleton` having commented-out `borderRadius`, added `radius` prop with continuous squircle corners (`borderCurve: 'continuous'`), and tuned light-mode contrast (`gray[4]`).
  - Upgraded `Table` with `variant?: 'surface' | 'ghost'`, `radius`, continuous squircle card chrome, `StyleSheet.hairlineWidth` dividers, memoized context, `Table.Cell` `width` + `tabularNums` matching `Table.ColumnHeaderCell`, `weight="semibold"` for Android custom font mapping, and direct rendering for non-string cell children (`Badge`, `Avatar`, `Flex`).
  - Upgraded `DataList` to fix Android font mapping (`weight="medium"` on `DataList.Label`), scale label & value typography across `size={1 | 2 | 3}`, accept `SizeInput`, inherit `theme.highContrast`, and support `tabularNums` on `DataList.Value`.
  - Upgraded `Progress` with `indeterminate?: boolean` native-driver sweeping bar, `StyleSheet.hairlineWidth` borders, cleaner light-mode track contrast (`grayAlpha[4]`), `borderCurve: 'continuous'`, `SizeInput`, and `theme.highContrast` inheritance.
  - Upgraded `Tooltip` to iOS anchor-origin spring bloom (`side` + `align`), rich JSX content support (no longer wrapping non-string elements in `<Text>`), `onLongPress` forwarding on `asChild`, and subtle `'selection'` haptic on mobile long-press.
  - Cleaned up `Spacer` with `pointerEvents="none"` and `SizeInput` scale support.
- **Documentation**: Updated Mintlify guides for `ThemeProvider`, `Installation`, `Hooks`, `Motion`, `FloatingTabBar`, `BottomSheet`, `Sidebar`, `Select`, `Popover`, `DropdownMenu`, `ContextMenu`, `Dialog`, `AlertDialog`, `Callout`, `Toast`, `FancyList`, `Progress`, `DataList`, `Skeleton`, `Table`, `Tooltip`, and `Spacer`, plus `AGENTS.md` and package READMEs.

## [0.2.3] - 2026-12-30

### Added
- **Overlay centering, keyboard avoidance, & modal stacking (`Dialog`, `AlertDialog`, `Tooltip`, `Toast`)**:
  - Replaced hardcoded vertical offsets in `Dialog.Content` and `AlertDialog.Content` with true Flexbox centering + `KeyboardAvoidingView`, smooth backdrop opacity fade (`animationType="none"` eliminating double-fade), `useWindowDimensions()`, `getShadow(6, isDark)`, continuous squircle corners, and `AnimatedPressable` + `XIcon` close buttons.
  - Moved `Tooltip.Portal` to `OverlayPortal` (so tooltips work reliably inside `BottomSheet`, `Dialog`, and `Sidebar`) with `useOverlayPopInAnimation`, `borderCurve: 'continuous'`, `getShadow(4, isDark)`, high-contrast inverse surfaces, and centered arrows.
  - Upgraded `Toast` with `getShadow(5, isDark)`, `borderCurve: 'continuous'`, `useReducedMotion()`, `useWindowDimensions()`, crisp light/dark borders, `weight="semibold"` for Android font mapping, and `XIcon` on `Toast.Close`.
- **Spring selection controls (`Checkbox`, `Radio`, `CheckboxCards`, `RadioCards`)**:
  - Upgraded `Checkbox` with a crisp geometric L-border checkmark, native-driver spring check-pop (`scale` + `opacity`, respecting `useReducedMotion()`), `borderCurve: 'continuous'`, and `ThemeProvider highContrast` inheritance.
  - Added native-driver spring dot pop-in on `Radio` and continuous squircle card surfaces on `CheckboxCards` and `RadioCards` without selection border-width layout shift.
- **`Tabs` spring-sliding indicator**:
  - Replaced legacy `TouchableOpacity` and snapping `borderBottom` with `AnimatedPressable`, a native-driver spring-sliding underline indicator (`theme.motion.springs.snappy`, respecting `useReducedMotion()`), `weight` prop font resolution on Android, auto-tinted `icon`, and optional `'selection'` haptics (`hapticFeedback`).
- **Documentation**: Updated Mintlify docs for `Dialog`, `Tooltip`, `Tabs`, and `Checkbox`.

### Fixed
- Fixed `Checkbox` passing the `theme.colors.gray` scale object instead of `grayScale[12]` as `label` text color.
- Fixed `RadioCards.Root` hardcoding `radius: 'medium'` and ignoring the `radius` prop.
- Fixed `CheckboxCards.Item` double-firing and dropping `color`/`disabled`/`highContrast` on its inner `Checkbox`.
- Fixed `Tooltip` arrow alignment (`marginLeft: 6` → `-6` / `marginTop: -6`) and low-contrast dark-mode background.

## [0.2.2] - 2026-12-30

### Added
- **Floating overlays polish (`Popover`, `DropdownMenu`, `ContextMenu`)**:
  - Unified floating card chrome across all three menus: `#ffffff` light / `gray.dark[2]` dark surface, continuous squircle corners (`>= 14px`, `borderCurve: 'continuous'`), crisp `gray[4]`/`gray.dark[5]` hairline borders, `getShadow(5, isDark)` (eliminating legacy Android `elevation: 5` double-shadows), reactive `useWindowDimensions()`, and transparent default overlays (`dimmed` opt-in) to avoid double-dimming inside modals.
  - Added auto-tinted `icon` and mode-aware `destructive` props on `DropdownMenu.Item`, upgraded `DropdownMenu`/`ContextMenu` checkbox & radio items to theme accent fill + crisp geometric checkmark (fixing the React Native `<View>`-inside-`<Text>` layout bug), switched `ContextMenu.Trigger` long-press haptic to `impactMedium`, and upgraded `Popover.Close` to `AnimatedPressable` + `XIcon`.
- **iOS tactile controls (`Switch` & `SegmentedControl`)**:
  - Upgraded `Switch` with true iOS `UISwitch` proportions (`38×22 / 18px`, `50×30 / 26px`, `58×34 / 30px`, `2px` inset), unclipped floating white thumb shadow, native-driver **inward thumb stretch-on-press** (`scaleX` + anchored `translateX`), and pure cross-fading unchecked/checked track layers (eliminating gray bleed-through on `soft` and `surface` variants).
  - Upgraded `SegmentedControl` with native-driver `theme.motion.springs.snappy` pill physics, `useReducedMotion()` support, concentric inner pill radius + `borderCurve: 'continuous'`, elevated pill shadow, subtle iOS vertical hairline dividers between adjacent inactive segments, `SizeInput` support, memoized contexts, and `weight` prop font resolution on Android.
- **Documentation**: Updated Mintlify component guides for `TextArea`, `Sidebar`, `Select`, `Popover`, `DropdownMenu`, `ContextMenu`, `Switch`, and `SegmentedControl`.

### Fixed
- Removed double-fade entrance (`animationType="none"`) on `Popover`, `DropdownMenu`, and `ContextMenu` so `useOverlayPopInAnimation` spring pop-ins play crisply on frame 1.
- Fixed light-only `theme.colors.gray[11]` shortcut text in `DropdownMenu.Item` and light-only `theme.colors.red[11]` destructive text in `ContextMenu.Item` in dark mode.
- Fixed `Switch` `radius="none"` rendering rounded corners and dark-mode unchecked thumb visibility.
- Fixed `SegmentedControl` firing `Animated.timing` inside a `setItemLayouts` state updater and duplicate `useSegmentedControlContext()` calls per item.

## [0.2.1] - 2026-12-30

### Added
- **`Sidebar` navigation primitives & polish (core + `radix-native-ui/reanimated`)**:
  - Added `Sidebar.Label` (uppercase tracked section captions) and `Sidebar.Footer` (bottom-pinned footer with hairline top divider).
  - Upgraded `Sidebar.Item` with rounded inset pill geometry (`borderCurve: 'continuous'`), `AnimatedPressable` tactile feedback, `active` accent-tinted selection state, auto-tinted `icon`, `trailing` accessory slot, `disabled`, and `closeOnPress`.
  - Wrapped `Sidebar.Portal` in `ModalOverlayHost` so `useToast()` notifications and nested `Select`/`Popover` menus render above an open drawer, and wired Android back-button `onRequestClose` on core `Sidebar`.
- **`Select` trigger chrome & menu upgrades**:
  - Added cohesive field trigger chrome matching `TextField`/`TextArea` on standalone `Select.Trigger` (`minHeight: 44`, `borderCurve: 'continuous'`, open/error focus ring, optional `label`, `placeholder`, `error`, and smoothly rotating `180°` chevron on `Select.Value`), preserving `asChild` for custom `<Button>` triggers.
  - Added `matchTriggerWidth` (default `true`), `maxHeight` (default `320`), `itemVariant` (`'soft' | 'solid'`, default `'soft'`), and `Select.Item` `icon` + `description` props with a crisp geometric checkmark.
  - Added `useOverlayPopInAnimation` spring scale + fade entrance, `getShadow(5, isDark)`, crisp light/dark borders, `useWindowDimensions()`, and `dimmed` opt-in on `Select.Overlay` (defaults to `transparent` to avoid double-dimming inside `BottomSheet`/`Dialog`).

### Fixed
- **`TextArea` native `autoGrow` clipping on iOS & Android**:
  - Removed the redundant unflexed `<View>` wrapper from `RnTextInput` and replaced `TextArea`'s `wrap="wrap"` Flex wrapper with a clean flex container (`flex: 1, minWidth: 0`).
  - Stopped pinning a fixed `height` on native `autoGrow` multiline inputs so iOS (`UITextView`) and Android (`ReactEditText`) expand and shrink smoothly via Yoga between `minHeight` and `maxHeight` without clipping the top line (retaining `onContentSizeChange`-driven `height` on Web).
- **`Sidebar` iOS status-bar collision & drawer geometry**:
  - Added platform safe-area defaults (`top: 54`, `bottom: 34` on iOS; status bar / `16` on Android) when `safeAreaInsets` is omitted so headers never overlap the status bar or Dynamic Island.
  - Applied continuous outer squircle corners (`>= 20px`), hairline edge borders, softer backdrop scrim, clean `getShadow(6, isDark)` without forced Android `elevation` on overlay drawers, and spring open physics in `reanimated/Sidebar`.
- **`Select` menu item clipping & controlled value sync**:
  - Removed `flex: 1` from `Select.Content`'s `ScrollView` inside a shrink-wrapped floating container (fixing bottom-row clipping), added `keyboardShouldPersistTaps="handled"`, kept `overflow: 'hidden'` on an inner wrapper so iOS drop shadows are never clipped, and prioritized live value lookup in `Select.Value` so external state changes and resets stay in sync.

## [0.2.0] - 2026-12-30

### Added
- **Opt-in 120Hz UI-thread Reanimated subpath (`radix-native-ui/reanimated`)**:
  - Drop-in replacements for `BottomSheet`, `Sidebar`, `FloatingTabBar`, `Slider`, and `Accordion` powered by `react-native-reanimated` and `react-native-gesture-handler` (marked optional in `peerDependenciesMeta`).
  - Zero bundle cost and zero leakage into the default zero-dependency `radix-native-ui` entry point.
- **Unified motion system & Reduced Motion**:
  - Added `theme.motion` (`durations`, `easings`, `springs`, `timings`) and `getMotionDuration`.
  - Added `useReducedMotion()` hook respecting iOS/Android `AccessibilityInfo.isReduceMotionEnabled()` and web `prefers-reduced-motion`.
  - Added native-driver iOS spring scale + fade pop-in animations (`useOverlayPopInAnimation`) across `Dialog`, `AlertDialog`, `Popover`, `DropdownMenu`, and `ContextMenu`.
- **Per-weight custom font mapping & typography polish**:
  - `ThemeProvider` now accepts `fonts` (and `themeOptions.fonts`) with per-weight `weights` maps (e.g. `{ regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold' }`) so custom fonts on Android never fall back to Roboto.
  - `Text`, `Heading`, `Button`, `Badge`, `TextField`, and `TextArea` all resolve mapped per-weight faces and strip numeric `fontWeight` on Android (including inline `style.fontWeight` on `Text`/`Heading`).
  - Added `weight="semibold"` (full `FontWeightKey`), `tabularNums` (`fontVariant: ['tabular-nums']`) on `Text` and `Heading`, and real pixel `letterSpacing` tightening on display headings (`6`–`9`).
  - Unified `SizeInput` (accepting both numeric `2` and string `"2"`) across `Text`, `Heading`, `Card`, `Badge`, and `Avatar`.
- **iOS & Android visual/tactile parity**:
  - Added `ThemeProvider highContrast` global default (enables clean monochrome black↔white solid button inversion when paired with `accentColor="gray"`).
  - Applied `borderCurve: 'continuous'` (iOS squircle corners) across rounded primitives when `radius !== 'full'`.
  - Upgraded `Card` with first-class `onPress` / `onLongPress` / `disabled` / `hapticFeedback` support (renders `AnimatedPressable`) and crisp hairline borders without muddy dark-mode Android `elevation`.
  - Set `android_ripple={null}` by default on `AnimatedPressable` and tuned `IconButton` (`variant="surface"` border + cohesive `pressedScale={0.95}`).
  - Upgraded `theme.shadows` to a distinct 6-level light/dark ramp with native CSS `boxShadow` strings for RN 0.76+ New Architecture and Web, stripping Android `elevation` when `boxShadow` is present or in dark mode to prevent RN 0.81 double shadows and muddy dark surfaces.
  - Set `includeFontPadding: false` on Android `PrimitiveText`.
- **`BottomSheet` dynamic sizing & keyboard avoidance**:
  - Added `dynamicSizing` / `snapPoints={['auto']}` with configurable `maxDynamicHeight` (default `'85%'`), smooth first-open measurement slide-up, `defaultSnapPoint` reset on re-open, built-in `keyboardBehavior="extend"` shifting above the software keyboard, `24px` continuous top corners, and calm `gray[6]` handle.
- **Zero-dependency `ModalOverlayHost` stacking**:
  - `useToast()` notifications now automatically render above open `BottomSheet`, `Dialog`, and `AlertDialog` modals without duplication.
  - Nested `Select`, `Popover`, `DropdownMenu`, and `ContextMenu` components opened inside a `BottomSheet` or `Dialog` render into the active modal's top layer instead of spawning a conflicting second native `<Modal>`.
- **Web ergonomics**:
  - Added `useWebOverlayKeybindings` (`Escape`-to-close across all modal/anchored overlays), hover/focus-visible rings on `Pressable`/`AnimatedPressable`, hover/focus triggers on `Tooltip`, right-click on `ContextMenu`, `href` anchor props on `Link`, and WAI-ARIA keyboard navigation on `FloatingTabBar`.

### Changed
- **Rebuilt `FloatingTabBar` (core + Reanimated)**:
  - Fixed broken `PanResponder` drag coordinate math (`g.locationX` → window-measured `trackPageX` + `dx` fallback) and rapid-tap interruption physics.
  - Replaced fragile `iconY` offsets with a padded inner track and full-height concentric capsule; added `activeIcon`, optional `label`, `onReselect`, `floating`/`bottomOffset`, disabled-tab drag skipping, opaque Android surfaces, and frosted Web `backdropFilter`.
- **Upgraded `TextArea` & `TextField`**:
  - Connected `TextArea` `autoGrow` with configurable `minHeight` / `maxHeight` (defaulting to `44`/`160`), fixed iOS `contentSize.height` overshoot, and added `slotAlign?: 'top' | 'center' | 'bottom'` (defaulting to `'bottom'` when `autoGrow` is enabled for chat composers).
  - Replaced hardcoded Apple blue focus rings and static hex grays with mode-aware Radix tokens (`getColorAlpha` / `grayScale`) and fixed double right padding.
- **Performance & build architecture**:
  - Decoupled `ToastStateContext` / `ToastActionsContext` out of `ThemeContext` so toast updates trigger zero re-renders across theme consumers.
  - Memoized compound contexts across all 12 compound components, fixed `FancyList` virtualization, moved `Progress` to native-driver transforms, gated `Skeleton`'s loop on `loading`, replaced 50ms open timeouts in `BottomSheet`/`Sidebar` with `requestAnimationFrame`, removed all circular barrel imports, and enabled unbundled ESM + CJS output (`sideEffects: false`) in `tsdown`.
- **Peer dependencies**:
  - Updated `react` (`>=18`), `react-native` (`>=0.76`), and marked `expo`, `expo-haptics`, `react-native-reanimated`, and `react-native-gesture-handler` optional in `peerDependenciesMeta`.

### Fixed
- Resolved all 148 TypeScript errors (including broken `FloatingTabBar` type imports in published `.d.mts`) and added strict consumer `.d.mts` verification (`--skipLibCheck false`) in CI.
- Fixed dark-mode color leaks in `color-helpers`, `red` missing from `getAccentScale`/`getAccentAlphaScale`, `radii.full`, deprecated RN `SafeAreaView` warning in `Toast`, `VisuallyHidden` screen-reader visibility, `Accordion` collapsed pointer/a11y behavior, `Button` `selectedRadius` memo dependency, and runtime issues across core primitives and overlays.

## [0.1.12] - 2026-11-18

### Added
- **Native haptics on Android.** `triggerHaptic` now prefers expo-haptics' `performAndroidHapticsAsync` (the system `HapticFeedbackConstants` engine — `context-click` for presses, `segment-tick` for selection, `toggle-on`/`toggle-off` for toggles, `confirm`/`reject` for notifications) instead of the raw `Vibrator` simulation used by `impactAsync`/`selectionAsync`. This needs no `VIBRATE` permission and feels like a native Android tap. iOS continues to use the Taptic Engine.
- New `HapticFeedbackType` values `toggleOn` / `toggleOff`. Switch, Checkbox, Radio, CheckboxCards and RadioCards now use them so toggling on feels distinct from toggling off on Android.
- `triggerHaptic` and `HapticFeedbackType` are now exported from the package root (`radix-native-ui`), so apps can fire feedback for their own interactions without reaching into internal paths.
- Docs: new **Haptics** guide covering the global `haptics` switch, per-component `hapticFeedback`, `useHaptics()`, all haptic types and platform behavior. Corrected stale component APIs (`Select`, `SegmentedControl`, `Button`, `useToast`, color scales, removed the invalid `radix-native-ui/primitives` import path), replaced deprecated `mode` examples with `appearance`, and updated the AI skill pack so agents stop generating `Input` and raw `TouchableOpacity` code.

### Fixed
- **Double haptic on touch and click.** `AnimatedPressable` fired a `press` haptic on `onPressIn` (touch-down) while several compound components also fired one from their `onPress` (click). Haptics now fire once, on the committed press. `Select.Trigger`, `Select.Item` and `DropdownMenu.Item`/`RadioItem` no longer inherit the primitive's haptic layer when they already provide their own.
- `Slider`: one confirmation per gesture (on release) instead of one on pan grant and another on release; a track tap no longer double-fires.
- `FloatingTabBar`: now respects the global `haptics` setting from `ThemeProvider` (it previously ignored it).
- `triggerHaptic`: expo-haptics is now resolved once and memoized instead of via a fire-and-forget import at module load, so the first interaction no longer uses a different fallback than later ones. Rejected haptic promises now fall back correctly instead of surfacing as unhandled rejections. Duplicate press-like haptics from nested layers within 60 ms are collapsed into one.
- No-op haptics implementations (web shim / test doubles) no longer break when their methods return synchronously.

## [Unreleased]

### Added
- **`FloatingTabBar` visual variants.** New `variant` prop: `'dock'` (default — frosted-glass surface with a neutral raised pill and a label revealed only on the active tab), `'icons'` (compact rail, labels hidden, soft tinted active tile), and `'pill'` (all labels visible with a soft-tinted active item). All three keep the shared pill drag gesture, sizing, badges and haptics. Design guide in `apps/marketing/mockups/floating-tab-bar-mockup.html`; docs and playground demos updated.
- **Modern `TextField` / `TextArea` variants.** Additive, Apple-inspired inputs that work identically on iOS, Android and web: `variant="filled"` (translucent fill + quiet accent focus ring), `"outline"` (hairline for white surfaces), `"floating"` (label lifts and tints on focus/fill), `"search"` (capsule, TextField only), and **`"underline"`** (single bottom rule, including a `largeText` hero option for one-question screens — available on both TextField and TextArea). New shared props: `status` (`'error' | 'success'`), `message` (helper text), `counter` (with `maxLength`), plus `largeText` on TextField. All existing variants and usage keep working. Design reference lives in `apps/marketing/mockups/text-field-mockup.html`; docs, playground demos and tests updated.

### Fixed
- **Anchored overlays now work on web.** `useAnchorPosition` read `findNodeHandle`/`measureInWindow`, which react-native-web does not implement, so DropdownMenu, Popover, Select, ContextMenu and Tooltip could not open in web builds. On web the hook now measures the ref's DOM rectangle; native behaviour is unchanged.
- **Dark-mode color routing across the library.** All 19 `getGrayAlpha(theme)` call sites now pass the current mode, so gray fills, borders and disabled states use the dark alpha ramp instead of the light one. Fixed missing `useMemo` imports in `Switch`, `Checkbox` and `Card` that would throw at render time. Added dark-mode regression tests.
- **`TextField` / `TextArea` now follow the app theme and align 1:1 with the web-native design.** The modern variants use mode-aware gray/accent tokens, respect the `radius` token, use the mockup's 48px height / 16px text / 16px padding, and draw a 3px focus ring as an overlay so focus never shifts layout. Labels, helpers, placeholders and status colors now resolve from the current light/dark scheme, and the floating label recognises `defaultValue`. Added a web-to-native pixel-identity rule to `AGENTS.md` and a `/fields` comparison page in the marketing app.
- `TextField` / `TextArea`: **the field now fills the width it is given.** Both components draw their border in two layers — an outer container at `width: '100%'` and an inner one that carries the visible outline — and the inner row had no `flex`, so it sized to its own text. A short value rendered a short box, and the tap target shrank with it (the same is true on device, not just on web). The inner container now grows to the row.
- `Callout` / `Toast`: **the translucent accent used as text is now taken from the current scheme's ramp.** Both components paint their surface through `getVariantColors` / the dark gray steps — which are mode-aware — but read their foreground (`Callout.Text`, `Callout.Icon`, the colored `Toast` label) from `getColorAlpha(theme, color)` without a mode, so dark mode kept compositing the *light* `A9`/`A11` step. On a soft `green` callout that meant light `greenA11` (a dark translucent green) over dark `greenA3`: roughly 1.3:1, effectively invisible. `getColorAlpha` already accepts a mode; the three call sites now pass it. No API change.

## [0.1.11] - 2026-10-27

### Added
- **`FloatingTabBar`** — new navigation component: a floating, elevated bottom tab bar (iOS floater / Material 3 style) with the usual compound + controlled API (`Root` + `Item`, `defaultValue` for uncontrolled bars). One **shared accent pill** owned by the Root slides between item centers — on taps and under the finger: `dragToSelect` (default true) captures horizontal-dominant drags (the Sidebar responder model, so taps and page scrolls are untouched), the pill tracks the finger with a velocity-based liquid stretch, haptic-ticks through item zones, and the release commits the hovered tab (Apple's "linear" tab-bar gesture) — all opacity/transform on the native driver, zero new dependencies (no Reanimated). Themed icons are cloned with state-aware size/color, numeric or custom `badge` bubbles, `size` 1-4, `elevation` shadows, `radius`/`inset` control over the floating surface, haptics, and full tab-role accessibility. Pure geometry helpers (`detectTabZone`, `clampPillCenter`, `pillTranslateFor`) with tests. Playground demo (incl. a drag-to-select section), docs page, and navigation entry included.
- Playground: **AI Agent example is now a full app shell built on `Sidebar`** (`app/examples`) — the drawer carries the agent identity header, a New-conversation action, conversation history and workspace navigation; three nested pages (Chats / Agents / Settings) render inside the sidebar layout. The mock agent runtime lives above the pages so a streamed answer keeps flowing across navigation, and the Settings page switches the drawer **variant live** (overlay / push / under / reveal) so one example demonstrates all four. The pages make use of Card, Avatar, Badge, Spinner, Switch, Select, Slider, SegmentedControl, TextArea, TextField, DataList, Progress and Callout; all responses remain mocked on-device.
- `Sidebar`: the `under` variant's drawer now has its own animation — it **scales up** (0.9 → 1) as the page slides aside to unmask it, so it reads as rising toward the viewer from beneath the page instead of being a passive background. Progress-derived like every other channel, so drags scrub it and the native driver stays on. New `contentScaleFor` geometry helper with tests.
- `Sidebar`: fourth variant, `reveal` (Material style) — the drawer stays statically anchored beneath the page while the page slides aside **and recedes**: scaling down to 0.92 under a 32%-opacity scrim, all scrubbed by the same gesture progress as the drawer (transforms only, native driver intact). The scrim is a child of `Sidebar.Main`, so it never covers the exposed drawer and taps on it close the sidebar. Full-page and inline demos, docs, and `pageScaleFor` geometry tests included.

### Fixed
- `Select`: **the selected item and the value text now resolve their colors through the shared variant system** instead of ad-hoc lookups. Concretely: the selected chip used to paint `theme.colors[color]['9']` — always the **light-mode** ramp, so dark mode got the wrong background — it now uses `getVariantColors(..., 'solid')`, which is mode-aware and pairs the chip with its contrasting foreground (white, or near-black for pale colors). Both `getVariantColors` memos (`Select.Value`, `Select.Item`) were missing `mode` (and `variant`/`color`) in their dependency arrays, so switching themes/modes left stale colors until an unrelated re-render; and `Select.Root`'s documented `color` default (`theme.accentColor`) was dead code because the implementation hardcoded `'gray'`, making selections neutral gray while every other component in the library tints with the accent — it now falls back to the theme accent, like the docs always claimed.
- `Select`: **the value text can now match the surface it actually sits on.** `Select.Value` accepts `color` / `variant` (falling back to `Select.Root`'s), so a solid `Button` trigger no longer paints soft-variant text on itself; `Select.Root`'s `variant` JSDoc no longer claims a `'solid'` default it never had, and the playground demo + docs examples declare the trigger's variant (a new *Colors* section documents the two independently-colored surfaces).
- `DropdownMenu`: **nested submenus actually work** — `SubContent` used to render unconditionally (every submenu was permanently visible at once) and every `Sub` shared a hardcoded `'submenu'` id, so triggers could not tell their own flyout apart. Each `Sub` now mints a unique id via `useId` through a nested context, its `SubContent` mounts only while that id is the open submenu, the `SubTrigger` highlights (and brightens its chevron) while open, opening one submenu collapses the others, and closing the menu resets submenu state. `SubTrigger`/`SubContent` now throw a helpful error outside a `Sub`, and the trigger fires a single haptic instead of two. Docs Sub section rewritten with a working example, plus a "Menu with Submenus" playground demo.
- `BottomSheet`: the sheet now respects the safe area and no longer flickers on open — its `Modal` is `statusBarTranslucent` (previously iOS animated the status-bar region when the sheet appeared, reading as a flicker), and a new `safeAreaInsets` prop on `BottomSheet.Root` pads the content away from the home indicator / gesture bar (bottom, always) and the status bar / notch (top, only when the sheet is tall enough to reach them, so a half-height sheet gets no gap above its handle). Bottom-sheet footer buttons on a near-full-height sheet no longer hide behind the home indicator. Dependency-free default (`StatusBar.currentHeight` on Android, else 0); apps pass `useSafeAreaInsets()`. Pure `sheetTopPadding` helper with tests, docs Safe Area section, and the demo wiring included.
- `Toast`: **stack gaps are now accurate and uniform.** The per-toast offset was `marginBottom: index * (gap + 8)` — compounding the configured `gap` with a hardcoded `+ 8` per stack position, so the spacing grew (and shrank on dismiss) instead of staying equal. It's now a plain `marginTop: index === 0 ? 0 : gap` on each toast, matching the `gap` config exactly.
- `Toast`: the **top stack is no longer inverted** — the newest toast now sits nearest the edge it expands from (`bottom` newest at the bottom, `top` newest at the top) instead of the oldest hogging the edge slot.
- `Toast`: **nothing pops out of existence any more** — auto-dismiss, the close button, `toast.hide()`, `toast.hideAll()`, and `maxVisible` eviction all play the exit animation. Previously `hide`/`hideAll`/overflow removed the toast from state instantly (overflow even `slice`d the oldest off with no animation). A new `leaving` flag drives an animated removal, and a pure `markEvictionOnOverflow` helper (with tests) only counts active toasts toward the limit.
- `Toast`: **safe dismissal races** — if the auto timer, close button, and a swipe collide, the exit animation now plays exactly once and each callback fires at most once (previously a manual dismiss racing the timer double-fired `onDismiss`/`onAutoClose` and stacked two exit animations). A dismissal that starts during the enter spring stops it first instead of fighting it for the same animated values.
- `Toast`: **countdown pauses while held** — pressing and holding a toast freezes its timer and releasing resumes with the remaining time (a toast that expired while held dismisses on release). Previously the timer ran out under the finger mid-swipe and the toast vanished from under the gesture.
- `Toast`: **swipe no longer captures vertical drags** — the responder grants on horizontal-dominant moves only and snaps back on gesture termination, so page scrolls pass through and a stolen swipe can’t leave a toast dragged aside.
- `Toast`: the swipe responder and timers now read the latest `toast`/`onDismiss` through a ref, so an in-flight swipe is no longer cancelled by a stale-render closure when a sibling toast enters or leaves the stack.
- `Sidebar`: the `overlay` drawer now respects the safe area and no longer flickers when opened — the Modal is `statusBarTranslucent` (previously iOS animated the status-bar region when the Modal appeared, which read as a flicker on every trigger), and a new `safeAreaInsets` prop on `Sidebar.Root` pads the overlay drawer away from the status bar / home indicator while its background still bleeds edge-to-edge. Without the prop the default is `StatusBar.currentHeight` on Android (Expo edge-to-edge) and 0 on iOS, keeping the library dependency-free; apps pass `useSafeAreaInsets()` for exact notch/Dynamic Island insets. Docs Safe Area section and the AI Agent example wiring included.

## [0.1.10] - 2026-10-25

### Added
- `Sidebar`: a **unified three-variant model** via `variant?: 'overlay' | 'push' | 'under'` (default `overlay`).
  - `overlay`: the drawer slides in **on top** of a still page through a `Modal` behind a fading dim.
  - `push`: the page slides aside while the drawer rides **on top** of it, with a fading `Sidebar.Backdrop` over the shifted page (Android DrawerLayout style).
  - `under` (new): the drawer is statically anchored beneath the page while the page — rendered on top — slides aside to unmask it, so it genuinely emerges from underneath. No scrim.
  - A fourth variant, `reveal` (Material-style page scale-down), is deferred behind a `TODO(next)` until these three are device-verified.
- `Sidebar`: single-source-of-truth animation (`slide`) with every other channel — page shift and all dims — derived through `Animated.interpolate`, so drags, timings and springs move the whole composition in lockstep on the native driver. Shared momentum-swipe responder (`createSidebarResponderHandlers`) gives all variants drag-to-open/close with velocity projection, and horizontal-dominant capture so swiping across a scrollable page drives the drawer instead of fighting it.
- `Sidebar`: exported pure geometry helpers (`sidebarSlideRange`, `slideProgress`, `progressInterpolation`, `mainShiftFor`, `sidebarBaseLeft`, `projectSwipeSettle`) with a unit test suite.

### Fixed
- `Sidebar`: **runtime crash** (`ReferenceError: Cannot access 'globalHaptics' before initialization`) — a `useMemo` dependency array referenced `globalHaptics` several lines above its `const` declaration, a temporal-dead-zone hit on every render. The hooks are now hoisted above all memo/effect closures that use them.
- `Sidebar`: `push` variant no longer shoves the page off-screen or freezes it — the three previously-competing state machines (a Root swipe-close that never committed state, a `skipAnimationRef` that was never cleared, and two overlapping `PanResponder`s) are collapsed into the one model above, and the page now shifts by exactly the drawer width.
- `Sidebar`: right-anchored drawers no longer animate backwards — the `slide`→progress interpolation now keeps an ascending `inputRange` on both sides so the page shift and dim track the drawer correctly.
- `Sidebar`: the open drawer now rests flush with the screen edge (a stray 40px "peek" offset was clipping the overlay drawer and leaving a gap beside the page).
- `Sidebar`: the `under` drawer is actually visible — the page now slides aside to reveal it instead of staying put and hiding it underneath.
- `Sidebar`: overlay Modal no longer collapses on iOS — `Sidebar.Overlay` is in-flow (`flex: 1`) again instead of absolutely positioned, so the transparent Modal gets a full-screen content area and the dim/drawer anchor correctly (same pattern as `BottomSheet.Overlay`).
- `Sidebar`: overlay swipe-to-open works — while closed the Modal (and with it the only responder) was unmounted, so a page swipe had nowhere to land. `Sidebar.Root` now wraps the page in an invisible gesture layer for the overlay variant, and granting a swipe mounts the Modal mid-drag so the drawer follows the finger.
- `Sidebar`: trigger open → close → re-open no longer dead-ends — native-driver animations never write back to the JS `Animated.Value`, so the second cycle animated from a stale value (zero-length close pop, re-open stuck off-screen). Every button-driven transition now re-anchors the value to its visual start position first and the overlay open waits for the Modal's native tree to mount (the `BottomSheet` 50 ms pattern). A drag that settles back to the same state no longer strands the in-flight flag that makes the next toggle skip its animation.
- `Sidebar`: `Sidebar.Backdrop` disables pointer events while closed, so an invisible full-screen dim can no longer intercept taps meant for the page.
- `Sidebar`: moved the conditional hook out of `Sidebar.Container` (its `PanResponder` was created after an early return for the overlay variant), and dropped two dead required context fields (`slideClosed`/`slideOpen`) that were never provided.
- Demo pages: the sidebar variant demos' header no longer renders the title on top of the back arrow (a nested `row-reverse` + `space-between` row inside `PageHeader` misanchored the title).

### Docs
- Added `docs/components/overlays/sidebar.mdx` (variants, anatomy, API reference, gestures, controlled state) and registered it in the Overlays navigation.

## [0.1.9] - 2026-10-25

### Changed
- `BottomSheet.Scrollable` nested-scroll coordination (iOS sheet model): inside a scroll zone, a **downward** pull while the content is already at the top now hands the gesture over to the sheet mid-gesture — so drag-to-dismiss and lower-snap dragging work directly from a list, while all other in-zone drags keep scrolling normally. The handover is jump-free (the sheet treats the cumulative drag distance at takeover as its origin, not zero), and the at-top check uses instantaneous velocity plus a bounce tolerance, so mixed scroll-then-pull gestures and iOS rubber-band do the right thing.

## [0.1.8] - 2026-10-25

### Added
- `BottomSheet.Scrollable`: a scroll region for use inside `BottomSheet.Content`. The 0.1.7 drag-anywhere steal captured every vertical gesture on the sheet, which would have made a plain `ScrollView` in the content unscrollable — touches starting inside `Scrollable` are now exempt from the gesture steal (they scroll the content), while everything outside the zone keeps sheet-wide dragging. Extends all `ScrollView` props.

## [0.1.7] - 2026-10-25

### Fixed
- `BottomSheet`: drag now works from anywhere on the sheet, not just the handle and inert text areas. Interactive children (`Button`, `BottomSheet.Close`, `TextField`, pressable rows…) claimed the touch on press-down and the sheet never negotiated them off, so gestures starting over controls did nothing. The pan responder now also participates in the capture phase for vertical-dominant moves: a vertical drag steals the gesture from the pressed child (dismissing the press), while a tap without vertical movement still fires `onPress`. Note: avoid embedding a scrollable region directly inside `BottomSheet.Content` — the sheet captures all vertical gestures.

## [0.1.6] - 2026-10-25

### Added
- `BottomSheet`: **functional snap points**. `snapPoints` on `BottomSheet.Root` now actually works with multiple entries — the sheet drags up/down between resting heights, settles on the nearest snap on release (velocity-aware), haptic-feedbacks on snap change, and dismisses when dragged below the smallest snap or flicked down. New `onSnapPointChange?: (index: number) => void` fires whenever the sheet settles (including open). `BottomSheet.Content`'s `snapPoints` prop is a deprecated no-op (snap points are owned by `Root`).

### Fixed
- `BottomSheet`: flicker on re-open after closing via `Overlay` press, `BottomSheet.Close`, or `BottomSheet.Action`. Those paths set `open=false` instantly, leaving `translateY` at the open position, so the Modal's first frame on the next open painted the sheet fully visible before it jumped down and re-animated. Closing is now consistently animated (`requestClose` runs the dismiss spring before unmounting the Modal, matching the swipe path), and `translateY` is reset to the hidden offset whenever the sheet transitions to closed, so even controlled instant-closes re-open cleanly.

## [0.1.5] - 2026-10-25

### Fixed
- `Badge`: runtime crash `Text strings must be rendered within a <Text> component` when given non-string text children (numbers, or mixed arrays like `{count} messages`). Only pure-string children were previously wrapped in `Text`; numbers and arrays containing text primitives are now wrapped too. Element children (e.g. `<Badge><Text/></Badge>`, icon+label arrays) keep rendering as before.

## [0.1.4] - 2026-10-25

### Added
- `FancyList`: new `ListBackend` prop — a swappable virtualization engine (any FlatList-compatible component such as LegendList or FlashList v2) plus `backendProps` for backend-specific options like `estimatedItemSize`. Defaults to `FlatList`, so the library keeps its zero-dependency positioning while apps with very large lists opt into true cell recycling without losing FancyList's styling, dividers, or the `renderItem` contract.

### Fixed
- `Skeleton` pulse no longer interpolates background *colors* (which silently forced JS-thread animation and, with the native driver flag set, risked runtime warnings). It now pulses `opacity` over a static theme-gray fill — visually equivalent, fully native-driver, and it follows `grayColor`/dark mode like before.

### Internal
- Removed the 13 hand-written `React.memo` comparators (Button, Box, Flex, Grid, Inset, Container, and the typography family) in favor of the default shallow prop comparison. Enumerated comparators go stale whenever a prop is added (silent skipped re-renders); the default is equally fast and always correct.
- Package now declares `"sideEffects": false` so web bundlers can tree-shake unused components.
- Performance guide: honest bundle-size section and a new "Rendering Cost Model" section (memo/stability guidance, context semantics, known scale ceilings).

## [0.1.3] - 2026-10-25

### Changed
- **`size` prop unified around numeric canonical.** `TextField`, `TextArea`, `Checkbox`, `CheckboxGroup`, `CheckboxCards`, `Radio`, `RadioGroup`, `RadioCards`, `Switch`, `Slider`, `Accordion`, and `Table` previously accepted *only* string sizes (`size="2"`) while the rest of the library used numbers (`size={2}`). They now accept both (`SizeInput<1 | 2 | 3>`); numeric is the documented canonical form everywhere, and string support will be deprecated in a future release.
- **All `gap` and `padding` props on layout primitives now mean pixels.** `Stack` (incl. `VStack`/`HStack`) previously interpreted `gap`/`padding` as `theme.space` scale indices (so `<Stack gap={3}>` = 12px) while `Flex` and `Grid` treated the same numbers as pixels (`<Flex gap={3}>` = 3px) — identical props, identical types, quadrupled spacing. `Stack` now uses pixels like its siblings; pass pixel values directly (the old scale was 1→4, 2→8, 3→12, 4→16, 5→24, 6→32, 7→40, 8→48, 9→64). `Separator` margin, `Spacer` size, and `Inset` `paddingSize` intentionally remain scale-index APIs. `StackGap` is now an alias for `number`.
- Typography `color` props (`Text`, `Heading`, `Code`, `Em`, `Strong`, `Blockquote`, `Link`, icons) now accept the new `ColorValue` type: a theme color token with autocomplete, or any CSS color string — matching what the runtime already supported. `CheckboxGroup.color` was tightened from `string` to `Color` (it forwards to Checkbox accent tokens).
- `Tooltip` radius props now use the shared `RadiusSize` type instead of inline unions.

### Fixed
- `Skeleton` pulse colors were hardcoded hex values (`#E5E7EB`/`#D1D5DB`) that ignored the theme: it now interpolates between steps 3 and 5 of the active gray ramp, so it follows `grayColor` selection and dark mode like every other component.

## [0.1.2] - 2026-10-25

### Fixed
- `exports` map now points `types` at the real emitted declaration files (`index.d.mts`/`index.d.cts`) instead of the non-existent `index.d.ts`. Consumers using `moduleResolution: node16`/`nodenext` previously resolved no types.
- `FancyList`: relaxed the `T extends object` data constraint (primitives like `string[]` are valid) and guarded the default key extractor so `'id' in item` can no longer throw on primitive items.

### Added
- `Box`: new `flex` prop (maps to React Native's style `flex`), previously silently ignored.

### Internal
- Test toolchain aligned with the versions consumers actually run: `react-native`, `react`, `react-test-renderer`, `@react-native/babel-preset` and `@testing-library/react-native` bumped to match the playground (RN 0.81.5 / React 19.1). This removes the duplicate-React-Native hazard Metro had to work around in 0.1.1.
- New test suites for theme construction (`createTheme`: defaults, scaling, radius multipliers, color config) and color helpers (mode routing, contrast/dark-text rules, variant and high-contrast palettes, hover/active/disabled states). Suite count: 10 → 55 tests.

## [0.1.1] - 2026-10-22

### Changed
- Repositioned the library as "inspired by Radix Themes" rather than a port, clarifying that component APIs are native-first while the theme system and design tokens remain compatible with web Radix Themes.
- Unified all documentation and package references to the canonical package name `radix-native-ui`. The previously documented `@radix-ui/themes-native` was never published to npm and broke installation for new users.
- Fixed root `build:pkg` / `build:radix-native` scripts which filtered on a non-existent package name; they now target `packages/radix-ui-themes-native` directly.
- Migrated the repo to a real pnpm workspace (adds `pnpm-workspace.yaml` and `turbo.json`); the playground app now consumes this package via `workspace:*` instead of yalc. The `build` script now produces the publishable tsdown bundle (CJS + ESM + types).

### Fixed
- Restored the Jest test pipeline, which had been unable to run: renamed `jest.config.js` to `jest.config.cjs` (package is ESM), fixed `transformIgnorePatterns` for the pnpm `.pnpm/` store layout, added `babel.config.cjs` with `@react-native/babel-preset` (pinned to match RN 0.73), removed stale module mocks, and corrected the `useTheme` suite's filename (`.tsx`), imports, and assertions. All 10 tests now pass.

### Added
- `BottomSheet` and `Toast` documented in the overlays component lists (READMEs).
- Migration note clarifying the inspired-by positioning and native-only components.

## [0.1.0-alpha.0] - 2026-02-25

### Added
- Initial alpha release for testing
- Radix Themes components for React Native and Expo
- Full theming system with light/dark mode support
- 30+ UI components including:
  - Layout: Box, Flex, Grid, Container, Inset
  - Typography: Text, Heading, Strong, Em, Code, Kbd, Link
  - Forms: Button, IconButton, TextField, TextArea, Checkbox, Radio, Switch, Select, Slider
  - Data Display: Avatar, Badge, Callout, Card, DataList, Progress, Spinner, Table
  - Navigation: Tabs, TabNav, SegmentedControl
  - Overlays: Dialog, AlertDialog, Popover, Tooltip, DropdownMenu, ContextMenu, Toast, Portal
  - Disclosure: Accordion

### Known Issues
- This is an alpha release for early testing
- Some components may have bugs or missing features
- API may change before stable release
