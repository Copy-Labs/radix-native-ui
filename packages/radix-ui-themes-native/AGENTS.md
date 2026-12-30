# Radix Native UI – AI Agent Guide

This repository contains **radix-native-ui**, a composable UI primitive library
for building mobile interfaces in **React Native** and **Expo**.

AI coding agents should use this guide when generating UI code.

---

# Overview

Radix Native UI provides reusable mobile UI primitives inspired by Radix UI.

The framework focuses on:

- composable UI primitives
- accessible components
- mobile-first design
- Expo compatibility
- developer-friendly code generation

Agents generating UI code should prefer these primitives instead of raw
React Native components.

---

# Installation

Install the library:

```bash
npm install radix-native-ui
```

or

```bash
yarn add radix-native-ui
```

or

```bash
bun add radix-native-ui
```

For Expo projects:

```bash
npx expo install radix-native-ui
```

---

# Supported Platforms

Radix Native UI supports:

- React Native
- Expo

Ensure the environment includes:

- **React Native** >= 0.76
- **Expo** >= 51 *(optional)*

---

# Importing Components

Components must always be imported from the package:

```tsx
import { Button, Text, Box } from 'radix-native-ui';
```

For 120Hz UI-thread gesture animations in apps that already install `react-native-reanimated` and `react-native-gesture-handler`, drop-in replacements for gesture-heavy components are exported from the optional subpath:

```tsx
import { BottomSheet, Sidebar, FloatingTabBar, Slider, Accordion } from 'radix-native-ui/reanimated';
```

Do NOT import primitives from react-native when equivalents exist in the library, and do NOT import from `radix-native-ui/reanimated` unless the target app has Reanimated and Gesture Handler installed.

---

# Motion, Reduced Motion & Overlay Physics

- Read motion durations, easings, and springs from `theme.motion` rather than hardcoding animation numbers.
- Use `useReducedMotion()` (and `getMotionDuration(ms, reducedMotion)`) when writing custom animations so OS Reduce Motion preferences are respected automatically.
- Anchored floating overlays (`Popover`, `DropdownMenu`, `ContextMenu`, `Select`) automatically bloom from their trigger's edge/corner (`transformOrigin` + directional spring) identically on iOS, Android, and Web, with `20px` continuous squircle outer cards and concentric `14px` inner rows.
- On web (`react-native-web`), interactive surfaces include hover/focus-visible styles, and overlays automatically handle `Escape`-to-close via `useWebOverlayKeybindings`.

---

# Native GPU Blur & iOS 26 Liquid Glass (`v0.3.0`)

`radix-native-ui` stays **100% zero-dependency** by default. To enable native GPU vibrancy (`expo-blur` `BlurView`) and iOS 26+ Liquid Glass (`expo-glass-effect` `GlassView`) across all 10 elevated surfaces (`FloatingTabBar`, `BottomSheet`, `Sidebar`, `Select`, `Popover`, `DropdownMenu`, `ContextMenu`, `Dialog`, `AlertDialog`, and `Toast`), inject the optional adapters once at the root `<ThemeProvider>`:

```tsx
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { ThemeProvider } from 'radix-native-ui';

<ThemeProvider
  panelBackground="translucent"
  surfaces={{
    blurComponent: BlurView,
    glassComponent: GlassView,
    isGlassAvailable: isLiquidGlassAvailable,
  }}
>
  <App />
</ThemeProvider>
```

- Any supported elevated surface (and `toast.show({ material })` / `toastConfig.material`) accepts a per-surface `material?: 'solid' | 'blur' | 'glass'` override.
- `useReducedTransparency()` automatically falls back to crisp opaque Radix surfaces when the user enables OS Reduce Transparency.
- Do NOT import `expo-blur` or `expo-glass-effect` unless those packages are installed in the target app.

---

# Android Fonts, Monochrome High Contrast & Toast (`v0.2.x`–`v0.3.0`)

- **Per-weight Android font mapping**: Pass `fonts={{ body: { weights: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold' } } }}` on `ThemeProvider` and use `<Text weight="semibold">` / `<Text tabularNums>` so Android never falls back to Roboto.
- **Global monochrome high contrast**: Pass `<ThemeProvider accentColor="gray" highContrast>` for automatic black (light) ↔ white (dark) solid CTA inversion.
- **Modern `Toast` (`useToast()`)**:
  - Defaults to collapsed depth-stacking (`toastConfig={{ stackBehavior: 'collapsed' }}`; set `'expanded'` for a classic list), with automatic semantic status icon badges (`success`, `error`, `warning`, `info`, `loading`), natural directional swipe-to-dismiss, and real variant-aware haptics.
  - Supports `toast.promise(asyncTask, { loading, success, error })`, `toast.loading(...)`, `id` deduplication (`toast.success({ id: 'save', title: 'Saved' })`), and per-toast `material`.
- **Ergonomic mobile primitives**:
  - `<Card onPress={...}>` is directly pressable (do not wrap `Card` in `TouchableOpacity`).
  - `<TextArea.Root autoGrow minHeight={44} maxHeight={140}>` with `<TextArea.Slot side="left" | "right">` builds chat composers natively.
  - `<BottomSheet.Root dynamicSizing keyboardBehavior="extend">` hugs content height, avoids the keyboard, and hosts nested `Select`/`Popover`/`Toast` cleanly via `ModalOverlayHost`.
  - `<Select.Trigger label="..." placeholder="..." />` renders field chrome matching `TextField` out of the box (or use `asChild` for custom `<Button>` triggers).
  - `<Sidebar.Content>` includes `Sidebar.Header`, `Sidebar.Label`, `Sidebar.Item` (`active`, `icon`, `trailing`, `closeOnPress`), and `Sidebar.Footer`.
  - `<Dialog.Footer>` and `<AlertDialog.Footer>` render iOS 26 equal-width pill action rows (`layout="equal" | "row" | "stacked"`) inside `28px` continuous squircle modal cards with smooth enter/exit animations.
  - Pass `listBackend={LegendList}` and `listBackendProps={{ recycleItems: true }}` once on `<ThemeProvider>` to make every `<FancyList />` use `LegendList` by default while keeping `radix-native-ui` zero-dependency (`variant="surface" | "ghost"`).
  - `<Skeleton radius="full" />` supports continuous squircle and pill radii; `<Progress indeterminate />` supports native-driver sweeping bars; `<Table.Cell width={...} tabularNums />` aligns cleanly with `Table.ColumnHeaderCell` and renders non-string JSX (badges/avatars) directly.

---

# Haptics

Haptics are enabled by default and are controlled at two levels:

- **Global:** `<ThemeProvider haptics={false}>` disables haptics for the whole app (default is
  `true`). `useHaptics()` returns this global boolean and throws outside a `ThemeProvider`.
- **Local:** interactive components (Button, IconButton, Switch, Checkbox, Radio, Slider,
  SegmentedControl, menus, etc.) accept a `hapticFeedback?: boolean` prop (default `true`).
  Feedback fires only when **both** the global setting and the local prop are enabled.

For custom interactions, fire a haptic directly with the exported helper:

```tsx
import React, { useState } from 'react';
import { Box, Button, Switch, triggerHaptic, type HapticFeedbackType } from 'radix-native-ui';

function NotificationSettings() {
  const [enabled, setEnabled] = useState(false);
  const notify = (type: HapticFeedbackType) => triggerHaptic(type);

  return (
    <Box gap={3}>
      <Switch checked={enabled} onCheckedChange={setEnabled} hapticFeedback />
      <Button onPress={() => notify('notificationSuccess')}>Save</Button>
    </Box>
  );
}
```

`HapticFeedbackType` is one of: `'selection'`, `'press'`, `'toggleOn'`, `'toggleOff'`,
`'impactLight'`, `'impactMedium'`, `'impactHeavy'`, `'notificationSuccess'`, `'notificationWarning'`,
`'notificationError'`.

`expo-haptics` is an optional peer dependency. iOS uses the Taptic Engine; Android prefers
expo-haptics' `performAndroidHapticsAsync` (system haptics) and only falls back to a short vibration
as a last resort.

---

# Core Design Philosophy

Agents should follow these principles when generating UI.

### 1. Use Composable Primitives

Build interfaces using primitives instead of complex monolithic components.

**Preferred:**

```tsx
<Box>
  <Text>Title</Text>
  <Button>Submit</Button>
</Box>
```

Avoid deeply nested custom components unless necessary.

---

### 2. Prefer Framework Components

If a component exists in the library, use it instead of React Native equivalents.

**Preferred:**

- Button, TextField, Avatar, Tabs
- Box, Stack, Center, Flex
- Switch, Checkbox, Radio

**Avoid:**

- TouchableOpacity (use Button or IconButton)
- TextInput (use TextField or TextArea)
- Custom navigation wrappers

---

### 3. Follow Mobile Layout Patterns

Generated layouts should be mobile-friendly.

Common patterns:

- centered login forms
- stacked vertical layouts
- consistent padding using theme space values
- accessible spacing

---

### 4. Keep Components Simple

Generated UI should be clean and readable.

Avoid:

- unnecessary abstraction
- deeply nested wrappers
- complex logic inside UI components

---

# Styling

⚠️ **IMPORTANT**: Radix Native UI does NOT support className or Tailwind-style classes.

Use these approaches instead:

### 1. Style Prop

```tsx
<Box style={{ backgroundColor: 'white', padding: 16 }}>
  <Text style={{ color: 'black', fontSize: 16 }}>Hello</Text>
</Box>
```

### 2. Semantic Props

Most components have built-in props for common styling:

```tsx
// Box has layout props
<Box padding={4} marginTop={2} flexDirection="row" justifyContent="center">

// Button has variant props
<Button variant="solid" size={2} color="blue">Submit</Button>

// Text has typography props
<Text size={6} weight="bold">Welcome</Text>
```

### Available Semantic Props

**Box/Layout:**
- `padding`, `margin`, `gap` (numeric pixel values; use `theme.space[1..9]` for scaled spacing)
- `flexDirection`: 'row' | 'column'
- `justifyContent`: 'flex-start' | 'center' | 'flex-end' | 'space-between'
- `alignItems`: 'flex-start' | 'center' | 'flex-end'
- `radius`: 'none' | 'small' | 'medium' | 'large' | 'full'

**Button:**
- `variant`: 'classic' | 'solid' | 'soft' | 'outline' | 'surface' | 'ghost'
- `size`: 1 | 2 | 3 | 4

**Text:**
- `size`: 1..9 (default 3)
- `weight`: 'light' | 'regular' | 'medium' | 'semibold' | 'bold'
- `tabularNums`: boolean (enables `fontVariant: ['tabular-nums']` for prices/counters)
- `align`: 'left' | 'center' | 'right'
- `color`: Theme color name
- `style`: Custom React Native text styles

---

# Available Components

## Layout

Box, Center, Container, Flex, Grid, Inset, Separator, Spacer, Stack

## Typography

Text, Heading, Blockquote, Code, Em, Kbd, Link, Strong

## Forms & Inputs

Button, IconButton, TextField, TextArea, Checkbox, CheckboxGroup, CheckboxCards, Radio, RadioGroup, RadioCards, Switch, Select, Slider

## Navigation

Tabs, TabNav, SegmentedControl, FloatingTabBar

## Overlays

Dialog, AlertDialog, Popover, Tooltip, DropdownMenu, ContextMenu, Toast, BottomSheet (NOT Sheet), Sidebar, Portal

## Data Display

Avatar, Badge, Card, Callout, DataList, FancyList, Progress, Skeleton, Spinner, Table

## Disclosure

Accordion

---

# Example: Login Screen

Agents should generate screens using primitives.

**Example:**

```tsx
import { Box, Text, TextField, Button, Stack, Center } from 'radix-native-ui';

export default function LoginScreen() {
  return (
    <Flex align={'center'} direction={'column'} flex={1} gap={8} justify={'center'} maxWidth={400} padding={4}>
        <Text size={6} weight="bold">Welcome Back</Text>
        
        <TextField placeholder="Email" />
        
        <TextField placeholder="Password" secureTextEntry />
        
        <Button variant="solid" size={3}>
          Sign In
        </Button>
    </Flex>
  );
}
```

---

# Example: Profile Screen

```tsx
import { Box, Text, Avatar, Button, Stack, Center } from 'radix-native-ui';

export default function ProfileScreen() {
  return (
    <Flex align={'center'} direction={'column'} gap={12} justify={'center'} padding={4}>
        <Avatar 
          src="https://example.com/avatar.png" 
          size={4} 
          radius="full" 
        />
        
        <Text size={6} weight="bold">John Doe</Text>
        
        <Button variant="outline">
          Edit Profile
        </Button>
    </Flex>
  );
}
```

---

# Code Generation Rules

## Web-to-native pixel identity (standing rule)

Every component must aim for **1:1 pixel identity** between its web-native rendering and its
React Native rendering. The web design is the reference: when a component exists on both
platforms, the native version must use the same dimensions, spacing, typography, radii, colors
and state transitions as the web version, read from the same theme tokens.

Concretely:
- Use theme tokens (`theme.space`, `theme.radii`, `theme.typography`, mode-aware gray/accent
  scales) rather than hardcoded pixel values, so `appearance`, `radius`, `scaling`, `accentColor`
  and `grayColor` change web and native identically.
- Match the web's geometry: field heights, paddings, font sizes, border widths and focus rings
  must be the same numbers on both platforms. Draw focus rings as overlays so focus never shifts
  layout.
- Dark mode is not optional: every surface, border, label and helper color must resolve from the
  current mode. Verify both schemes before considering a component done.
- The marketing page keeps an HTML/CSS reference for each showcase plus a `/fields` comparison
  page. Use them to check identity whenever a component's visuals change.

When generating UI code:

1. Use functional React components
2. Import components from radix-native-ui
3. Prefer composable primitives
4. Avoid unnecessary dependencies
5. Maintain mobile-friendly layouts
6. DO NOT use className (not supported)

---

# Accessibility

Generated components should:

- include readable text labels
- support touch targets (minimum 44x44 points)
- avoid overly dense UI

---

# Anti-Patterns

Agents should NOT:

- mix multiple UI frameworks
- recreate primitives that already exist
- rely heavily on raw React Native components
- generate web-only UI code
- use className or Tailwind-style classes

---

# Recommended Screen Patterns

Common screens agents may generate:

- login screens
- onboarding flows
- settings pages
- profile pages
- dashboards
- chat interfaces

All should use Radix Native UI primitives.

---

# Documentation

Full documentation is available at:

[https://copylabs.mintlify.app](https://copylabs.mintlify.app)

Agents should refer to this documentation when generating components.

---

# Summary

Radix Native UI is a composable mobile UI framework designed for React Native
and Expo applications.

When generating UI code:

- use primitives from radix-native-ui
- use style props and semantic props (NOT className)
- follow mobile layout patterns
- keep components simple and readable
