import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import {
  Avatar,
  Accordion,
  Badge,
  Blockquote,
  Button,
  Callout,
  Card,
  Checkbox,
  Code,
  DataList,
  Em,
  Flex,
  Heading,
  Inset,
  Kbd,
  Link,
  Progress,
  SegmentedControl,
  Select,
  Separator,
  Skeleton,
  Slider,
  Strong,
  Switch,
  Tabs,
  Table,
  Text,
  TextArea,
  TextField,
  ThemeProvider,
  useThemeColors,
  useToast,
  type Color,
} from 'radix-native-ui';
import { Glyph } from './glyph';
import { prefersReducedMotion, useSiteAppearance } from './use-site-appearance';

/**
 * One island, many demos.
 *
 * Everything below is the *published* `radix-native-ui` package rendering through
 * react-native-web — this is the same component tree a consumer ships on device,
 * not a styled re-creation of it. Keeping the screens in one module means the site
 * hydrates a single shared chunk instead of one per island.
 *
 * There is deliberately no component catalogue here. The docs list every
 * primitive and the playground runs them all; a launch page only has to answer
 * what the library looks like once it is assembled.
 */
export type DemoKind =
  | 'typography'
  | 'account'
  | 'selection'
  | 'settings'
  | 'insights'
  | 'profile'
  | 'auto'
  | 'snippet'
  | 'faq';

export interface DemoProps {
  kind: DemoKind;
  accentColor?: Color;
  grayColor?: 'mauve' | 'olive' | 'sage' | 'sand' | 'slate' | 'gray';
  radius?: 'none' | 'small' | 'medium' | 'large' | 'full';
  scaling?: number;
  appearance?: 'light' | 'dark' | 'inherit';
  /**
   * Paint the island's own background from the theme. Needed where a demo is
   * pinned to a scheme that differs from the page around it — dark text on a
   * white panel is not a dark mode, it is a bug.
   */
  surface?: boolean;
}

/* ------------------------------------------------------------------ panels -- */

const Typography = () => (
  <Flex direction="column" gap={10}>
    <Heading size={6}>Heading 6</Heading>
    <Text size={3}>
      Body text at <Code>size=3</Code>, the default reading size.
    </Text>
    <Text size={2} color="gray">
      Secondary text in gray, used for captions and metadata.
    </Text>
    <Text>
      <Strong>Bold</Strong>, <Em>emphasis</Em>, <Code>inline code</Code> and a{' '}
      <Link href="#">link</Link> — plus <Kbd>⌘</Kbd> <Kbd>K</Kbd> for shortcuts.
    </Text>
    <Blockquote>“Inspired by Radix Themes, built for React Native.”</Blockquote>
    <Flex gap={6} wrap="wrap">
      <Text size={1} color="indigo">
        size 1
      </Text>
      <Text size={2} color="blue">
        size 2
      </Text>
      <Text size={4} color="crimson">
        size 4
      </Text>
      <Text size={5} color="grass">
        size 5
      </Text>
    </Flex>
  </Flex>
);

/*
  The "With radix-native-ui" half of the comparison. Same screen as
  `raw-panel.tsx`, same content, so the two columns are directly comparable and
  nothing is stacked in the library's favour except the code it takes to write.
*/
const Account = () => {
  const [name, setName] = useState('Susan Kare');
  const [email, setEmail] = useState('susan@apple.com');
  return (
    <Card size={3} variant="surface">
      <Flex direction="column" gap={12}>
        <Flex direction="row" align="center" gap={10}>
          <Avatar variant="soft" fallback="SK" size={2} radius="full" />
          <Flex direction="column" style={{ flex: 1 }}>
            <Heading size={4}>Susan Kare</Heading>
            <Text size={1} color="gray">
              Design lead · 12 projects
            </Text>
          </Flex>
          <Badge variant="soft" color="amber" size={1}>
            Pro
          </Badge>
        </Flex>

        {/* Size 1 controls: the point of this column is the code, so the card is
            staged at roughly the same scale as the hand-rolled one beside it
            rather than at the 44px touch target a real screen would use. */}
        <TextField.Root label="Display name" size={1} value={name} onChangeText={setName} />
        <TextField.Root
          label="Email"
          size={1}
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />

        <Flex direction="row" align="center" justify="space-between">
          <Text size={2}>Email me product updates</Text>
          <Switch defaultChecked size={1} />
        </Flex>

        <Flex direction="column" gap={4}>
          <Flex direction="row" justify="space-between">
            <Text size={1} color="gray">
              Storage
            </Text>
            <Text size={1} color="gray">
              78%
            </Text>
          </Flex>
          <Progress value={78} size={1} />
        </Flex>

        <Flex direction="row" gap={8}>
          <Button size={1} style={{ flex: 1 }}>
            <Button.Icon>
              <Glyph name="✓" />
            </Button.Icon>
            Save changes
          </Button>
          <Button size={1} variant="ghost" color="gray">
            Cancel
          </Button>
        </Flex>
      </Flex>
    </Card>
  );
};

const Selection = () => {
  const [fruit, setFruit] = useState('apple');
  return (
    <Flex direction="column" gap={14}>
      <SegmentedControl.Root defaultValue="option1" size={2}>
        <SegmentedControl.Item value="option1">Day</SegmentedControl.Item>
        <SegmentedControl.Item value="option2">Week</SegmentedControl.Item>
        <SegmentedControl.Item value="option3">Month</SegmentedControl.Item>
      </SegmentedControl.Root>

      <Select.Root value={fruit} onValueChange={setFruit} variant="outline">
        <Select.Trigger asChild>
          <Button variant="outline" size={2} style={{ justifyContent: 'space-between' }}>
            {/* Button.Label is not decoration: a Button given an arbitrary element
                as its child treats it as an icon slot and renders only that
                child's children, so a bare Select.Value disappears. */}
            <Button.Label>
              <Select.Value placeholder="Pick a fruit" />
            </Button.Label>
          </Button>
        </Select.Trigger>
        <Select.Portal>
          <Select.Overlay />
          <Select.Content sideOffset={6}>
            <Select.Item value="apple">Apple</Select.Item>
            <Select.Item value="banana">Banana</Select.Item>
            <Select.Item value="carrot">Carrot</Select.Item>
            <Select.Separator />
            <Select.Item value="avocado" disabled>
              Avocado (disabled)
            </Select.Item>
          </Select.Content>
        </Select.Portal>
      </Select.Root>

      <Flex direction="column" gap={8}>
        <Checkbox defaultChecked label="Agree to terms" />
        <Checkbox color="green" label="Email me product updates" />
      </Flex>
    </Flex>
  );
};

/* ------------------------------------------------------------------ screens -- */

/*
  The showcase: three assembled screens instead of a catalogue. Each is a screen
  somebody could be looking at in a real app, staged the way it ships — real
  touch targets, real state, one theme context for the whole tree — and the phone
  shell around it is the only thing the page contributes.

  All three share the hero's stage: a fixed 596 layout-pixel column, top-aligned
  content, and a spacer that eats the slack so nothing on a screen is ever
  stretched to fill it.
*/
const Screen = ({ children }: { children: React.ReactNode }) => (
  <View style={{ height: 596, width: '100%', position: 'relative', overflow: 'hidden' }}>
    <Flex direction="column" style={{ flex: 1 }} gap={0}>
      {children}
      <View style={{ flex: 1 }} />
    </Flex>
  </View>
);

const Settings = () => {
  const [name, setName] = useState('Susan Kare');
  const [email, setEmail] = useState('susan@apple.com');
  const [currency, setCurrency] = useState('usd');
  const [push, setPush] = useState(true);

  return (
    <Screen>
      <Inset clip="padding-box" p={4}>
        <Flex direction="row" align="center" gap={10}>
          <Avatar variant="soft" fallback="SK" size={3} radius="full" />
          <Flex direction="column" style={{ flex: 1 }}>
            <Heading size={4}>Account</Heading>
            <Text size={1} color="gray">
              Free plan · renews in 12 days
            </Text>
          </Flex>
          <Badge size={1} variant="soft" color="grass">
            Verified
          </Badge>
        </Flex>
      </Inset>

      <Flex direction="column" gap={8} style={{ paddingHorizontal: 16 }}>
        <TextField.Root label="Display name" size={2} value={name} onChangeText={setName} />
        <TextField.Root
          label="Email"
          size={2}
          value={email}
          keyboardType="email-address"
          onChangeText={setEmail}
        >
          <TextField.Slot side="right">
            <Text size={2} color="grass">
              ✓
            </Text>
          </TextField.Slot>
        </TextField.Root>
        <TextArea label="Bio" placeholder="A line about you" size={2} rows={2} />
        <Flex direction="column" gap={4}>
          <Text size={2} color="gray">
            Billing currency
          </Text>
          <Select.Root value={currency} onValueChange={setCurrency}>
            <Select.Trigger asChild>
              <Button
                variant="surface"
                color="gray"
                size={2}
                style={{ justifyContent: 'space-between' }}
              >
                {/* Button.Label is not decoration: a Button given an arbitrary element
                    as its child treats it as an icon slot, so a bare Select.Value
                    would render nothing. */}
                <Button.Label>
                  <Select.Value placeholder="Choose a currency" />
                </Button.Label>
                <Button.Icon>
                  <Glyph name="⌄" />
                </Button.Icon>
              </Button>
            </Select.Trigger>
            <Select.Portal>
              <Select.Overlay />
              <Select.Content sideOffset={6}>
                <Select.Item value="usd">USD</Select.Item>
                <Select.Item value="eur">EUR</Select.Item>
                <Select.Item value="gbp">GBP</Select.Item>
                <Select.Item value="jpy">JPY</Select.Item>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        </Flex>

        <Separator />

        <Flex direction="row" align="center" justify="space-between" gap={8}>
          <Text size={2}>Push notifications</Text>
          <Switch size={2} checked={push} onCheckedChange={setPush} />
        </Flex>
        <Slider defaultValue={72} label="Alert volume" showValueLabel />

        <Flex direction="row" gap={8}>
          <Button size={2} color="indigo" style={{ flex: 1 }}>
            <Button.Icon>
              <Glyph name="✓" />
            </Button.Icon>
            Save
          </Button>
          <Button size={2} variant="ghost" color="gray">
            Cancel
          </Button>
        </Flex>
      </Flex>
    </Screen>
  );
};

/*
  Numbers are the package's own — the same facts the hero manifest prints — so
  this screen is a real dashboard rather than invented analytics.
*/
const Insights = () => (
  <Screen>
    <Inset clip="padding-box" p={4}>
      <Flex direction="row" align="center" justify="space-between" gap={8}>
        <Flex direction="column">
          <Heading size={4}>radix-native-ui</Heading>
          <Text size={1} color="gray">
            Last 30 days
          </Text>
        </Flex>
        <Badge size={1} variant="outline" color="gray">
          v0.1.11
        </Badge>
      </Flex>
    </Inset>

    <Flex direction="column" gap={12} style={{ paddingHorizontal: 16 }}>
      <SegmentedControl.Root defaultValue="week" size={2}>
        <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
        <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
        <SegmentedControl.Item value="month">Month</SegmentedControl.Item>
      </SegmentedControl.Root>

      <Card size={3}>
        <Flex direction="column" gap={6}>
          <Text size={1} color="gray">
            Weekly downloads
          </Text>
          <Flex direction="row" align="flex-end" justify="space-between">
            <Heading size={8}>4,182</Heading>
            <Badge size={1} variant="soft" color="grass">
              +18%
            </Badge>
          </Flex>
          <Progress value={64} size={2} />
        </Flex>
      </Card>

      <DataList.Root size={2} orientation="horizontal">
        <DataList.Item>
          <DataList.Label>Runtime deps</DataList.Label>
          <DataList.Value>0</DataList.Value>
        </DataList.Item>
        <DataList.Item>
          <DataList.Label>Unit tests</DataList.Label>
          <DataList.Value>95 passing</DataList.Value>
        </DataList.Item>
        <DataList.Item>
          <DataList.Label>License</DataList.Label>
          <DataList.Value>MIT</DataList.Value>
        </DataList.Item>
      </DataList.Root>

      <Table.Root size={2}>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell>Release</Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell align="right">Size</Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.Cell>0.1.11</Table.Cell>
            <Table.Cell align="right">412 KB</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell>0.1.10</Table.Cell>
            <Table.Cell align="right">408 KB</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell>0.1.9</Table.Cell>
            <Table.Cell align="right">401 KB</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>

      <Flex direction="column" gap={6}>
        <Text size={1} color="gray">
          Loading changelog…
        </Text>
        <Skeleton width={220} height={12} />
        <Skeleton width={140} height={12} />
      </Flex>
    </Flex>
  </Screen>
);

const Teammates = [
  { initials: 'JD', name: 'Jordan Deleon', role: 'Design', color: 'crimson' },
  { initials: 'AB', name: 'Amara Bello', role: 'Engineering', color: 'indigo' },
  { initials: 'MK', name: 'Mira Kato', role: 'Product', color: 'grass' },
] as const;

const Profile = () => (
  <Screen>
    <Inset clip="padding-box" p={4}>
      <Flex direction="column" align="center" gap={8}>
        <Avatar size={6} radius="full" fallback="SK" variant="soft" />
        <Flex direction="column" align="center" gap={2}>
          <Heading size={5}>Susan Kare</Heading>
          <Text size={1} color="gray">
            Design lead · New York
          </Text>
        </Flex>
        <Flex direction="row" gap={6}>
          <Badge size={1} variant="soft" color="amber">
            Pro
          </Badge>
          <Badge size={1} variant="outline" color="gray">
            12 projects
          </Badge>
        </Flex>
      </Flex>
    </Inset>

    <Flex direction="column" gap={12} style={{ paddingHorizontal: 16 }}>
      <Tabs.Root defaultValue="team">
        <Tabs.List>
          <Tabs.Trigger value="team">Team</Tabs.Trigger>
          <Tabs.Trigger value="notes">Notes</Tabs.Trigger>
          <Tabs.Trigger value="files">Files</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="team">
          <Flex direction="column" gap={10} style={{ paddingTop: 12 }}>
            {Teammates.map((person) => (
              <Flex key={person.initials} direction="row" align="center" gap={10}>
                <Avatar size={3} radius="full" variant="solid" color={person.color} fallback={person.initials} />
                <Flex direction="column" style={{ flex: 1 }}>
                  <Text size={2}>{person.name}</Text>
                  <Text size={1} color="gray">
                    {person.role}
                  </Text>
                </Flex>
                <Button size={1} variant="ghost" color="gray">
                  Message
                </Button>
              </Flex>
            ))}
          </Flex>
        </Tabs.Content>
        <Tabs.Content value="notes">
          <Text size={2} color="gray" style={{ paddingTop: 12 }}>
            Two open reviews, both due Friday.
          </Text>
        </Tabs.Content>
        <Tabs.Content value="files">
          <Text size={2} color="gray" style={{ paddingTop: 12 }}>
            38 files · 12.4 MB
          </Text>
        </Tabs.Content>
      </Tabs.Root>

      <Callout.Root color="indigo" variant="soft" size={2}>
        <Callout.Icon>
          <Text size={2}>☆</Text>
        </Callout.Icon>
        <Callout.Text>Susan invited you to the Design System project.</Callout.Text>
      </Callout.Root>

      <Flex direction="row" gap={8}>
        <Button size={2} color="indigo" style={{ flex: 1 }}>
          Follow
        </Button>
        <Button size={2} variant="outline" color="gray" style={{ flex: 1 }}>
          Share profile
        </Button>
      </Flex>
    </Flex>
  </Screen>
);

/*
  A demo that runs itself. `client:visible` hydrates this island the first time the
  panel scrolls into view, so a mount effect *is* the scroll trigger — no observer
  and no scroll listener of our own. Everything the sequence touches is a real
  component state change: the progress bar animates, the segmented pill slides,
  the switch flips, the toast fires through the provider's viewport.
*/
const Auto = () => {
  const toast = useToast();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [upload, setUpload] = useState(0);
  const [view, setView] = useState('day');
  const [synced, setSynced] = useState(false);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const at = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  };

  const run = () => {
    clearTimers();
    setUpload(0);
    setView('day');
    setSynced(false);
    at(120, () => setUpload(18));
    at(700, () => setUpload(47));
    at(950, () => setView('week'));
    at(1400, () => setUpload(72));
    at(1750, () => setSynced(true));
    at(2150, () => setUpload(100));
    at(2550, () =>
      toast.success({
        title: 'Upload complete',
        description: '12 files synced to the workspace.',
      }),
    );
  };

  useEffect(() => {
    if (prefersReducedMotion()) {
      setUpload(100);
      setView('week');
      setSynced(true);
    } else {
      run();
    }
    return clearTimers;
  }, []);

  return (
    <Flex direction="column" gap={12}>
      <Flex direction="row" align="center" justify="space-between">
        <Text size={2}>{synced ? 'Synced just now' : 'Syncing workspace…'}</Text>
        <Badge variant="outline" color={synced ? 'grass' : 'amber'} size={1}>
          {upload}%
        </Badge>
      </Flex>
      <Progress value={upload} size={2} color={synced ? 'grass' : 'indigo'} />
      <SegmentedControl.Root value={view} onValueChange={setView} size={2}>
        <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
        <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
        <SegmentedControl.Item value="month">Month</SegmentedControl.Item>
      </SegmentedControl.Root>
      <Flex direction="row" align="center" justify="space-between" gap={8}>
        <Text size={2}>Auto-sync over cellular</Text>
        <Switch size={2} checked={synced} onCheckedChange={setSynced} />
      </Flex>
      <Button size={1} variant="ghost" color="gray" onPress={run}>
        <Button.Icon>
          <Glyph name="↻" />
        </Button.Icon>
        Run it again
      </Button>
    </Flex>
  );
};

/*
  The FAQ is the product: `Accordion` in single collapsible mode, themed by the
  same provider as everything else. Other launch pages draw a chevron and animate
  a div; this one has no bespoke markup at all.
*/
const FAQ_ITEMS: { id: string; q: string; a: string }[] = [
  {
    id: 'radix',
    q: 'Is this a port of Radix Themes?',
    a: 'No. It takes the design tokens and the API shape from the web library and rebuilds them for React Native, with no shared code and no web shim. Not affiliated with or endorsed by Radix.',
  },
  {
    id: 'deps',
    q: 'How does it stay dependency-free?',
    a: 'Gestures are built on React Native\u2019s own PanResponder and animations on the built-in Animated API. Haptics use the native engine on each platform via expo-haptics (Android system haptics, iOS Taptic Engine), falling back to a short Vibration only when it is missing. The published manifest declares no dependencies — only peers.',
  },
  {
    id: 'state',
    q: 'Controlled or uncontrolled?',
    a: 'Both, per component: value / onValueChange beside defaultValue, checked / onCheckedChange beside defaultChecked, and asChild when you want to style an existing element.',
  },
  {
    id: 'web',
    q: 'Does it render on web?',
    a: 'This page is the proof — every screen here is the npm package going through react-native-web. It is still native-first: on web, gestures use pointer events and haptic calls are silent.',
  },
  {
    id: 'dark',
    q: 'What about dark mode?',
    a: 'ThemeProvider takes appearance light, dark or inherit, and every color step has a dark ramp. Flip the Theme button in the nav: these answers, the demos and the phone above all recompute through the library.',
  },
  {
    id: 'box',
    q: 'What is in the box?',
    a: '50+ components across typography, layout, forms, selection, overlays, navigation, data display and disclosure — plus the theme hooks, 95 unit tests, a full playground app and per-component docs.',
  },
];

const Faq = () => (
  <Accordion.Root type="single" collapsible defaultValue="radix">
    {FAQ_ITEMS.map((item) => (
      <Accordion.Item key={item.id} value={item.id}>
        <Accordion.Header>
          <Accordion.Trigger>{item.q}</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content>
          <Text size={2} color="gray">
            {item.a}
          </Text>
        </Accordion.Content>
      </Accordion.Item>
    ))}
  </Accordion.Root>
);

/*
  The install section promises "this is what the components in the snippet above
  produce", so this tree mirrors that code string element for element —
  Card > Flex > Text + Button. Anything else beside the snippet would make the
  sentence under it false.
*/
const Snippet = () => (
  <Card size={3}>
    <Flex direction="column" gap={12}>
      <Text size={2} color="gray">
        Design tokens that travel from web to native.
      </Text>
      <Button color="indigo">Get started</Button>
    </Flex>
  </Card>
);

const panels: Record<DemoKind, () => React.JSX.Element> = {
  typography: Typography,
  account: Account,
  selection: Selection,
  settings: Settings,
  insights: Insights,
  profile: Profile,
  auto: Auto,
  snippet: Snippet,
  faq: Faq,
};

/* ----------------------------------------------------------------- island -- */

/*
  A surface that comes from the theme rather than from the page. Used by the
  pinned light/dark pair: `appearance="dark"` swaps the ramps the components paint
  with, but the CSS panel behind them still follows the *page*, so without this the
  dark half would be light-gray text on white.
*/
const ThemedSurface = ({ children }: { children: React.ReactNode }) => {
  const { background } = useThemeColors();
  return (
    <View style={{ backgroundColor: background, borderRadius: 12, padding: 14 }}>
      {children}
    </View>
  );
};

const DemoIsland = ({ kind, appearance, surface, ...theme }: DemoProps) => {
  const Panel = panels[kind];
  const siteAppearance = useSiteAppearance();
  /*
    Islands follow the page's scheme by default, which is what makes the day/night
    button a genuine re-theme rather than a CSS trick. A demo that owns its scheme —
    the pinned light/dark pair in the theming section — passes `appearance` and wins.
    ThemeProvider owns the toast viewport (it renders one internally), so the toast
    demos need no extra mounting here.
  */
  return (
    <ThemeProvider appearance={appearance ?? siteAppearance} {...theme}>
      {surface ? (
        <ThemedSurface>
          <Panel />
        </ThemedSurface>
      ) : (
        <Panel />
      )}
    </ThemeProvider>
  );
};

export default DemoIsland;
