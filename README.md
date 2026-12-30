<p align="center">
  <img
    src="https://media-staging.myafrib.com/studio/images/2026-12/fca23d2f-bb6e-4c6b-8294-eb3964cb41e1.jpg"
    alt="Copy Native UI"
    width="100%"
  />
</p>

# Copy Native UI (`radix-native-ui`)

[![npm version](https://img.shields.io/npm/v/radix-native-ui.svg)](https://www.npmjs.com/package/radix-native-ui)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

**A React Native component library inspired by the [Radix Themes](https://www.radix-ui.com/themes) design system - Open-source, optimized for fast development, easy maintenance, and accessibility.**

This library brings the beautiful look and theming model of Radix Themes to React Native and Expo applications, with a native-first API: the theme system (accent colors, gray scales, radius, scaling) is deliberately compatible with web Radix Themes, while components are designed idiomatically for React Native.

---

## Demo

📺 [Watch the demo on YouTube](https://youtube.com/shorts/sIvz3d_pAoo?feature=share)

---

## Installation

```bash
npm install radix-native-ui
# or
yarn add radix-native-ui
# or
pnpm add radix-native-ui
```

## Peer Dependencies

This package requires:

```bash
npm install react react-native
```

- `react` >= 18
- `react-native` >= 0.76
- `expo` >= 51 *(optional)*
- `expo-haptics` >= 12.0.0 *(optional — enables Taptic Engine on iOS and native Android haptics)*
- `expo-blur` >= 14.0.0 *(optional — enables native GPU backdrop blur via `ThemeProvider surfaces`)*
- `expo-glass-effect` >= 0.1.0 *(optional — enables iOS 26+ Liquid Glass via `ThemeProvider surfaces`)*
- `react-native-reanimated` >= 3.10.0 *(optional — only needed if you import from `radix-native-ui/reanimated`)*
- `react-native-gesture-handler` >= 2.16.0 *(optional — only needed if you import gesture components from `radix-native-ui/reanimated`)*

---

## Quick Start

Wrap your app with the `ThemeProvider` to enable theming:

```tsx
import { ThemeProvider } from 'radix-native-ui';

export default function App() {
  return (
    <ThemeProvider>
      {/* Your app content */}
    </ThemeProvider>
  );
}
```

Now you can use any of the components:

```tsx
import { Button, Text, Flex, Card } from 'radix-native-ui';

function Example() {
  return (
    <Card>
      <Flex direction="column" gap={3}>
        <Heading size={4}>Welcome</Heading>
        <Text>Build beautiful mobile apps with Radix Themes Native.</Text>
        <Button onPress={() => console.log('Pressed!')}>Get Started</Button>
      </Flex>
    </Card>
  );
}
```

---

## Available Components

### Layout

| Component | Description |
|-----------|-------------|
| `Box` | Primitive container with styling props |
| `Flex` | Flexbox layout component |
| `Grid` | Grid layout component |
| `Container` | Responsive container with max-width |
| `Inset` | Consistent padding component |

### Typography

| Component | Description |
|-----------|-------------|
| `Text` | Versatile text with size, weight, color props |
| `Heading` | Semantic heading component |
| `Strong` | Bold text styling |
| `Em` | Italic text styling |
| `Code` | Inline code styling |
| `Kbd` | Keyboard shortcut styling |
| `Link` | Pressable link component |
| `Blockquote` | Quote block styling |

### Forms

| Component | Description |
|-----------|-------------|
| `Button` | Interactive button with variants (classic, solid, soft, outline, ghost) |
| `IconButton` | Button optimized for icons |
| `TextField` | Text input component |
| `TextArea` | Multi-line text input |
| `Checkbox` | Checkbox component |
| `CheckboxGroup` | Group of checkboxes |
| `CheckboxCards` | Card-style checkbox selection |
| `Radio` | Radio button component |
| `RadioGroup` | Group of radio buttons |
| `RadioCards` | Card-style radio selection |
| `Switch` | Toggle switch component |
| `Select` | Dropdown select component |
| `Slider` | Range slider component |

### Data Display

| Component | Description |
|-----------|-------------|
| `Avatar` | User avatar with image and fallback |
| `Badge` | Status badge component |
| `Callout` | Highlighted message block |
| `Card` | Card container component |
| `DataList` | Key-value list component |
| `FancyList` | Enhanced list with styling |
| `Progress` | Progress bar component |
| `Skeleton` | Theme-aware pulsing loading placeholder |
| `Spinner` | Loading indicator |
| `Table` | Data table component |

### Navigation

| Component | Description |
|-----------|-------------|
| `Tabs` | Tab navigation component |
| `TabNav` | Tab navigation with router support |
| `SegmentedControl` | iOS-style segmented control |
| `FloatingTabBar` | Floating, elevated bottom tab bar with animated active pill |

### Overlays

| Component | Description |
|-----------|-------------|
| `Dialog` | Modal dialog component |
| `AlertDialog` | Confirmation dialog |
| `Popover` | Anchored overlay with arrow |
| `Tooltip` | Tooltip component |
| `DropdownMenu` | Dropdown menu with keyboard navigation |
| `ContextMenu` | Long-press context menu |
| `Toast` | Brief notification messages |
| `BottomSheet` | Native slide-up sheet with gesture dismissal |
| `Sidebar` | Swipeable navigation drawer (`overlay`, `push`, `under`, `reveal`) |
| `Portal` | Render content at root level |

### Disclosure

| Component | Description |
|-----------|-------------|
| `Accordion` | Expandable content sections |

### Utilities

| Component | Description |
|-----------|-------------|
| `AspectRatio` | Maintain aspect ratio container |
| `ScrollArea` | Custom scrollable area |
| `VisuallyHidden` | Accessible hidden content |
| `Slot` | Merge props onto child element |

---

## Theming

### Theme Provider Options

```tsx
<ThemeProvider
  appearance="light"     // 'light' | 'dark' | 'inherit' (preferred; `mode` is deprecated)
  forcedMode="dark"      // Force specific mode (overrides device settings)
  accentColor="indigo"   // Accent color for components
  grayColor="mauve"      // Gray scale variant
  radius="medium"        // Border radius scale
  scaling={1}            // Scale factor for all sizes (1 = 100%)
  haptics={true}         // Global haptic feedback switch (default: true)
>
  {children}
</ThemeProvider>
```

### Using Theme Hooks

```tsx
import { useTheme, useThemeMode, useThemeActions, useHaptics } from 'radix-native-ui';

function MyComponent() {
  const theme = useTheme();
  const mode = useThemeMode();
  const { setMode, toggleMode } = useThemeActions();
  const hapticsEnabled = useHaptics();

  return (
    <Button onPress={toggleMode}>
      Switch to {mode === 'light' ? 'dark' : 'light'} mode ({hapticsEnabled ? 'haptics on' : 'haptics off'})
    </Button>
  );
}
```

### Haptics

Components provide haptic feedback by default. Disable it globally with `<ThemeProvider haptics={false}>`, or locally per component with `hapticFeedback={false}`. Fire your own haptic with `triggerHaptic`:

```tsx
import { triggerHaptic, Button } from 'radix-native-ui';

<Button onPress={() => triggerHaptic('notificationSuccess')}>Save</Button>
```

Available types: `selection`, `press`, `toggleOn`, `toggleOff`, `impactLight`, `impactMedium`, `impactHeavy`, `notificationSuccess`, `notificationWarning`, `notificationError`. On iOS these use the Taptic Engine; on Android they use the system haptic engine via `expo-haptics`, falling back to a short vibration only when that module is unavailable. See the [Haptics guide](./docs/guides/haptics.mdx) for details.

### Motion & Opt-in UI-Thread Reanimated

All motion timings and springs are driven by `theme.motion` and automatically respect the OS Reduce Motion setting via `useReducedMotion()`.

By default, importing from `'radix-native-ui'` uses React Native's built-in `Animated` API with **zero runtime dependencies**. For 120Hz UI-thread gesture physics (sheet dragging, drawer swipes, pill scrubbing, and slider scrubbing without JS-thread lag), switch individual imports to the optional subpath:

```tsx
import { BottomSheet, Sidebar, FloatingTabBar, Slider, Accordion } from 'radix-native-ui/reanimated';
```

All 5 components share identical props and anatomy with the default exports. Apps that never import from `radix-native-ui/reanimated` pay zero bundle cost and do not need Reanimated or Gesture Handler installed. See the [Motion & Reanimated guide](./docs/guides/motion.mdx).

### Available Accent Colors

`amber`, `blue`, `bronze`, `brown`, `crimson`, `cyan`, `gold`, `grass`, `green`, `indigo`, `iris`, `jade`, `lime`, `mint`, `orange`, `pink`, `plum`, `purple`, `red`, `ruby`, `sky`, `teal`, `tomato`, `violet`, `yellow`

### Gray Scale Variants

`gray`, `mauve`, `olive`, `sage`, `sand`, `slate`

---

## Component Examples

### Button Variants

```tsx
<Button variant="classic">Classic</Button>
<Button variant="solid">Solid</Button>
<Button variant="soft">Soft</Button>
<Button variant="outline">Outline</Button>
<Button variant="ghost">Ghost</Button>
```

### Form Controls

```tsx
<Checkbox checked={checked} onCheckedChange={setChecked} />

<Switch checked={enabled} onCheckedChange={setEnabled} />

<RadioGroup value={value} onValueChange={setValue}>
  <Radio value="option1">Option 1</Radio>
  <Radio value="option2">Option 2</Radio>
</RadioGroup>

<Select value={selected} onValueChange={setSelected}>
  <SelectTrigger />
  <SelectContent>
    <SelectItem value="a">Option A</SelectItem>
    <SelectItem value="b">Option B</SelectItem>
  </SelectContent>
</Select>
```

### Layout with Flex

```tsx
<Flex direction="row" align="center" justify="between" gap={3}>
  <Text>Left</Text>
  <Text>Right</Text>
</Flex>
```

---

## Migrating from Web Radix Themes

> [!NOTE]
> `radix-native-ui` is **inspired by** Radix Themes, not a strict API-parity port. The theme system and design tokens are compatible, but component APIs follow React Native conventions and some components (like `BottomSheet` and `TabNav`) exist only here.

### Key Differences

| Web | React Native |
|-----|--------------|
| `onClick` | `onPress` |
| CSS properties | StyleSheet props |
| CSS variables | Theme context values |
| `css` prop | Direct style props |

### Example Migration

```tsx
// Web Radix Themes
<Box css={{ p: '$4', bg: '$gray2' }}>
  <Button onClick={handleClick}>Click</Button>
</Box>

// Radix Themes Native
<Box padding={4} backgroundColor="gray.2">
  <Button onPress={handlePress}>Click</Button>
</Box>
```

---

## Monorepo Structure

```
radix-native-ui/
├── packages/
│   └── radix-ui-themes-native/    # Main component library (published as radix-native-ui)
│       ├── src/
│       │   ├── components/        # All UI components
│       │   ├── theme/             # Theme system and provider
│       │   └── hooks/             # Custom hooks
│       └── package.json
├── apps/
│   └── playground-native/         # Demo/Playground app (Expo)
└── package.json                   # Monorepo root
```

---

## Development

This repo is a pnpm workspace (`pnpm-workspace.yaml` + Turborepo).

```bash
# Install all workspace dependencies (run at the repo root)
pnpm install

# Build the library
pnpm build:radix-native

# Watch the library (tsdown --watch) while running the playground
pnpm dev

# Run the playground app (resolves radix-native-ui via the workspace link)
cd apps/playground-native && pnpm start
```

> [!NOTE]
> The playground consumes the library directly through the workspace (`"radix-native-ui": "workspace:*"`) — no yalc needed. yalc scripts in the library package (`yalc:publish`, `yalc:push`, `yalc:watch`) are kept for consuming an unreleased build from **external** projects (e.g. other apps outside this repo).

---

## Documentation

For the full documentation, see the [Mintlify docs](./docs) or [`packages/radix-ui-themes-native/docs/component-api.md`](./packages/radix-ui-themes-native/docs/component-api.md) for the detailed component API reference.

For the original Radix Themes documentation, visit [radix-ui.com/themes/docs](https://radix-ui.com/themes/docs).

---

## Acknowledgments

This project is inspired by the amazing [Radix Themes](https://www.radix-ui.com/themes) library by the [WorkOS](https://workos.com) team. It adopts their design system and theming model, with a native-first React Native API. 

Special thanks to the original Radix UI team:
- Benoît Grélard ([@benoitgrelard](https://twitter.com/benoitgrelard))
- Vlad Moroz ([@vladyslavmoroz](https://twitter.com/vladyslavmoroz))
- Andy Hook ([@Andy_Hook](https://twitter.com/Andy_Hook))
- Lucas Motta ([@elmotta](https://twitter.com/elmotta))

---

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## License

Licensed under the MIT License, Copyright [Copy-Labs](https://github.com/Copy-Labs) &copy; 2026-present.

See [LICENSE](./LICENSE) for more information.
