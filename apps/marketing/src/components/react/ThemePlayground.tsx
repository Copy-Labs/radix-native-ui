import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  Accordion,
  AspectRatio,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Checkbox,
  Code,
  Container,
  Dialog,
  DropdownMenu,
  Em,
  Flex,
  FloatingTabBar,
  Grid,
  Heading,
  Inset,
  Kbd,
  Link,
  Popover,
  Progress,
  Radio,
  ScrollArea,
  SegmentedControl,
  Select,
  Separator,
  Skeleton,
  Spinner,
  Strong,
  Switch,
  TabNav,
  Table,
  Tabs,
  Text,
  TextArea,
  TextField,
  ThemeProvider,
  Tooltip,
  useTheme,
  useThemeMode,
  useToast,
  type Color,
  type RadiusSize,
} from 'radix-native-ui';
import { Glyph } from './glyph';

/**
 * The theming page's live playground.
 *
 * This is one React island: the side controls and every sample card share a
 * single piece of state and a single real `ThemeProvider`. Clicking a swatch or
 * a segment re-renders the provider, so the samples are not recoloured by CSS
 * `:has()` selectors — they read the new tokens out of context exactly as a
 * shipped app would. All of the sample UI below is the published library
 * running through `react-native-web`, not markup dressed up to look like it.
 */

type GrayColor = 'mauve' | 'olive' | 'sage' | 'sand' | 'slate' | 'gray';
type Appearance = 'light' | 'dark';

/* The ported template's typography, applied through the primitives' own style
   props so the library remains the thing rendering the text. */
const DISPLAY_FONT = { fontFamily: "'Bricolage Grotesque', system-ui, sans-serif" };
const MONO_FONT = { fontFamily: "'JetBrains Mono', monospace" };

const ACCENTS: { value: Color; label: string; hex: string }[] = [
  { value: 'violet', label: 'Violet', hex: '#6E56CF' },
  { value: 'indigo', label: 'Indigo', hex: '#3E63DD' },
  { value: 'blue', label: 'Blue', hex: '#0D74CE' },
  { value: 'cyan', label: 'Cyan', hex: '#00749E' },
  { value: 'teal', label: 'Teal', hex: '#0B7A6C' },
  { value: 'green', label: 'Green', hex: '#218358' },
  { value: 'orange', label: 'Orange', hex: '#BD4B00' },
  { value: 'tomato', label: 'Tomato', hex: '#CA3214' },
  { value: 'crimson', label: 'Crimson', hex: '#CB1D63' },
  { value: 'plum', label: 'Plum', hex: '#A144AF' },
  { value: 'bronze', label: 'Bronze', hex: '#7C6A5B' },
  { value: 'purple', label: 'Purple', hex: '#8E4EC6' },
];

const GRAYS: { value: GrayColor; label: string; bg: string; line: string }[] = [
  { value: 'gray', label: 'Gray', bg: '#F5F5F5', line: '#E3E3E3' },
  { value: 'slate', label: 'Slate', bg: '#F3F5F9', line: '#DFE4EE' },
  { value: 'mauve', label: 'Mauve', bg: '#F2F5F8', line: '#DCE3EB' },
  { value: 'sage', label: 'Sage', bg: '#F2F6F4', line: '#DCE6E0' },
  { value: 'olive', label: 'Olive', bg: '#F4F6F1', line: '#E1E6DA' },
  { value: 'sand', label: 'Sand', bg: '#F7F5F0', line: '#E8E3D8' },
];

interface ControlsProps {
  accentColor: Color;
  setAccentColor: (c: Color) => void;
  grayColor: GrayColor;
  setGrayColor: (g: GrayColor) => void;
  radius: RadiusSize;
  setRadius: (r: RadiusSize) => void;
  scaling: number;
  setScaling: (n: number) => void;
  appearance: Appearance;
  setAppearance: (a: Appearance) => void;
}

/** A circular swatch is a real pressable with radio semantics, not a CSS label hack. */
const Swatch = ({
  color,
  borderColor,
  label,
  selected,
  onPress,
}: {
  color: string;
  borderColor?: string;
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="radio"
    accessibilityState={{ selected }}
    accessibilityLabel={label}
    style={{
      width: 42,
      height: 42,
      borderRadius: 21,
      borderWidth: selected ? 3 : 3,
      borderColor: selected ? '#1A2238' : 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <View
      style={{
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: color,
        borderWidth: borderColor ? 2 : 0,
        borderColor: borderColor ?? 'transparent',
      }}
    />
  </Pressable>
);

const Controls = ({
  accentColor,
  setAccentColor,
  grayColor,
  setGrayColor,
  radius,
  setRadius,
  scaling,
  setScaling,
  appearance,
  setAppearance,
}: ControlsProps) => {
  const theme = useTheme();
  const colors = theme.colors as unknown as Record<string, Record<string, string>>;

  return (
    <aside className="side">
      <div>
        <h1 className="disp" style={{ margin: '0 0 6px', fontSize: 34, lineHeight: 1, fontWeight: 800 }}>
          Theming
        </h1>
        <p style={{ margin: 0, fontSize: 14, color: 'var(--muted)' }}>
          Change a setting and every component on the right follows.
        </p>
      </div>

      <fieldset className="ctl">
        <legend>Accent color</legend>
        <div className="row">
          {ACCENTS.map((accent) => (
            <Swatch
              key={accent.value}
              label={accent.label}
              color={colors[accent.value]?.[9] ?? accent.hex}
              selected={accentColor === accent.value}
              onPress={() => setAccentColor(accent.value)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="ctl">
        <legend>Gray scale</legend>
        <div className="row">
          {GRAYS.map((gray) => (
            <Swatch
              key={gray.label}
              label={gray.label}
              color={gray.bg}
              borderColor={gray.line}
              selected={grayColor === gray.value}
              onPress={() => setGrayColor(gray.value)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="ctl">
        <legend>Radius</legend>
        <SegmentedControl.Root
          value={radius}
          onValueChange={(v) => setRadius(v as RadiusSize)}
          size={1}
          hapticFeedback={false}
        >
          <SegmentedControl.Item value="small">Sharp</SegmentedControl.Item>
          <SegmentedControl.Item value="medium">Soft</SegmentedControl.Item>
          <SegmentedControl.Item value="large">Round</SegmentedControl.Item>
          <SegmentedControl.Item value="full">Pill</SegmentedControl.Item>
        </SegmentedControl.Root>
      </fieldset>

      <fieldset className="ctl">
        <legend>Scaling</legend>
        <SegmentedControl.Root
          value={String(scaling)}
          onValueChange={(v) => setScaling(Number(v))}
          size={1}
          hapticFeedback={false}
        >
          <SegmentedControl.Item value="0.9">90%</SegmentedControl.Item>
          <SegmentedControl.Item value="1">100%</SegmentedControl.Item>
          <SegmentedControl.Item value="1.1">110%</SegmentedControl.Item>
        </SegmentedControl.Root>
      </fieldset>

      <fieldset className="ctl">
        <legend>Appearance</legend>
        <SegmentedControl.Root
          value={appearance}
          onValueChange={(v) => setAppearance(v as Appearance)}
          size={1}
          hapticFeedback={false}
        >
          <SegmentedControl.Item value="light">Light</SegmentedControl.Item>
          <SegmentedControl.Item value="dark">Dark</SegmentedControl.Item>
        </SegmentedControl.Root>
      </fieldset>

      <a
        href="https://github.com/Copy-Labs/radix-native-ui/blob/main/docs/api-reference/theme-provider.mdx"
        style={{ fontSize: 14, fontWeight: 600, color: '#4B3BA0', textDecoration: 'underline', textUnderlineOffset: 3 }}
      >
        ThemeProvider reference
      </a>
    </aside>
  );
};

/** Every card is a real library Card, so theme radius and mode flow into it. */
const DemoCard = ({ label, children }: { label: string; children: React.ReactNode }) => {
  const { radius } = useTheme();
  return (
    <div className="pc">
      <Card
        radius={radius}
        variant="surface"
        size={3}
        style={{ boxShadow: '0 1px 2px rgba(26,34,56,.08)' } as never}
      >
        {children}
      </Card>
      <p className="cap">{label}</p>
    </div>
  );
};

const AccountSettings = () => {
  const toast = useToast();
  const [email, setEmail] = useState('ada@example.com');
  const [updates, setUpdates] = useState(true);
  const [twoStep, setTwoStep] = useState(false);
  const [profile] = useState(72);

  return (
    <Flex direction="column" gap={12}>
      <Flex direction="row" align="center" justify="space-between" wrap="wrap" gap={8}>
        <Heading size={5} style={DISPLAY_FONT}>Account settings</Heading>
        <Badge size={1} variant="soft">Pro</Badge>
      </Flex>
      <Text size={2} color="gray">Manage how you sign in and what we email you.</Text>
      <TextField.Root label="Email" size={1} value={email} onChangeText={setEmail} />
      <Flex direction="row" align="center" justify="space-between" gap={8}>
        <Text size={2}>Product updates</Text>
        <Switch size={1} checked={updates} onCheckedChange={setUpdates} hapticFeedback={false} />
      </Flex>
      <Flex direction="row" align="center" justify="space-between" gap={8}>
        <Text size={2}>Two-step sign in</Text>
        <Switch size={1} checked={twoStep} onCheckedChange={setTwoStep} hapticFeedback={false} />
      </Flex>
      <Flex direction="column" gap={4}>
        <Flex direction="row" justify="space-between">
          <Text size={1} color="gray">Profile</Text>
          <Text size={1} color="gray">{profile}%</Text>
        </Flex>
        <Progress value={profile} size={1} />
      </Flex>
      <Flex direction="row" gap={8} wrap="wrap">
        <Button
          size={1}
          style={{ flex: 1 }}
          onPress={() => toast.success({ title: 'Changes saved', description: 'Your account is up to date.' })}
        >
          Save changes
        </Button>
        <Button size={1} variant="outline" color="gray" style={{ flex: 1 }}>
          Cancel
        </Button>
      </Flex>
    </Flex>
  );
};

const Typography = () => (
  <Flex direction="column" gap={10}>
    <Heading size={6} style={DISPLAY_FONT}>Build beautiful apps</Heading>
    <Text size={3}>
      Body text sits in a calm scale. <Strong>Strong</Strong> and <Em>Em</Em> add emphasis, and{' '}
      <Code style={MONO_FONT}>Code</Code> sits inline.
    </Text>
    <Flex direction="row" align="center" gap={8} wrap="wrap">
      <Kbd style={MONO_FONT}>Cmd</Kbd>
      <Kbd style={MONO_FONT}>K</Kbd>
      <Link href="https://copylabs.mintlify.site/getting-started/introduction.md">Read the docs</Link>
    </Flex>
  </Flex>
);

const Buttons = () => {
  const toast = useToast();
  return (
    <Flex direction="row" gap={8} wrap="wrap">
      <Button size={1} onPress={() => toast.info({ title: 'Solid pressed' })}>Solid</Button>
      <Button size={1} variant="soft" onPress={() => toast.info({ title: 'Soft pressed' })}>Soft</Button>
      <Button size={1} variant="outline" onPress={() => toast.info({ title: 'Outline pressed' })}>Outline</Button>
      <Button size={1} variant="ghost" onPress={() => toast.info({ title: 'Ghost pressed' })}>Ghost</Button>
    </Flex>
  );
};

const FormControls = () => {
  const [name, setName] = useState('Ada Kone');
  const [plan, setPlan] = useState('team');
  const [done, setDone] = useState(true);
  const [billing, setBilling] = useState('monthly');
  const [notify, setNotify] = useState(false);

  return (
    <Flex direction="column" gap={12}>
      <TextField.Root label="Name" size={1} value={name} onChangeText={setName} />
      <Flex direction="column" gap={4}>
        <Text size={1} color="gray">Plan</Text>
        <Select.Root value={plan} onValueChange={setPlan}>
          <Select.Trigger asChild>
            <Button variant="outline" size={1} style={{ justifyContent: 'space-between' }}>
              <Button.Label><Select.Value placeholder="Choose a plan" /></Button.Label>
              <Button.Icon><Glyph name="⌄" /></Button.Icon>
            </Button>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content>
              <Select.Item value="team">Team</Select.Item>
              <Select.Item value="pro">Pro</Select.Item>
              <Select.Item value="enterprise">Enterprise</Select.Item>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </Flex>
      <Flex direction="row" gap={14} wrap="wrap">
        <Checkbox size={1} label="Done" checked={done} onCheckedChange={setDone} hapticFeedback={false} />
        <Checkbox size={1} label="To do" checked={!done} onCheckedChange={(v) => setDone(!v)} hapticFeedback={false} />
      </Flex>
      <Flex direction="row" gap={14} wrap="wrap">
        <Radio size={1} label="Monthly" value="monthly" selected={billing === 'monthly'} onSelect={setBilling} hapticFeedback={false} />
        <Radio size={1} label="Yearly" value="yearly" selected={billing === 'yearly'} onSelect={setBilling} hapticFeedback={false} />
      </Flex>
      <Flex direction="row" align="center" justify="space-between" gap={8}>
        <Text size={2}>Email alerts</Text>
        <Switch size={1} checked={notify} onCheckedChange={setNotify} hapticFeedback={false} />
      </Flex>
      <TextArea label="Notes" placeholder="A line about you" size={1} rows={2} />
    </Flex>
  );
};

const AvatarsAndBadges = () => (
  <Flex direction="column" gap={12}>
    <Flex direction="row" gap={10} wrap="wrap">
      <Avatar size={2} radius="medium" variant="solid" fallback="AK" />
      <Avatar size={2} radius="medium" variant="soft" fallback="JO" />
      <Avatar size={2} radius="medium" variant="solid" color="gray" fallback="TB" />
    </Flex>
    <Flex direction="row" gap={8} wrap="wrap">
      <Badge size={1} variant="solid">New</Badge>
      <Badge size={1} variant="soft">Draft</Badge>
      <Badge size={1} variant="outline">Beta</Badge>
    </Flex>
  </Flex>
);

const ProgressAndSpinner = () => (
  <Flex direction="column" gap={14}>
    <Flex direction="column" gap={4}>
      <Flex direction="row" justify="space-between">
        <Text size={1} color="gray">Upload</Text>
        <Text size={1} color="gray">48%</Text>
      </Flex>
      <Progress value={48} size={1} />
    </Flex>
    <Flex direction="row" align="center" gap={8}>
      <Spinner size="small" />
      <Text size={2} color="gray">Syncing…</Text>
    </Flex>
    <Flex direction="column" gap={4}>
      <Text size={1} color="gray">Loading changelog…</Text>
      <Skeleton width={180} height={10} />
      <Skeleton width={120} height={10} />
    </Flex>
  </Flex>
);

const TableDemo = () => (
  <Table.Root size={1}>
    <Table.Header>
      <Table.Row>
        <Table.ColumnHeaderCell>Name</Table.ColumnHeaderCell>
        <Table.ColumnHeaderCell>Role</Table.ColumnHeaderCell>
        <Table.ColumnHeaderCell>Status</Table.ColumnHeaderCell>
      </Table.Row>
    </Table.Header>
    <Table.Body>
      <Table.Row>
        <Table.Cell>Ada K.</Table.Cell>
        <Table.Cell>Design</Table.Cell>
        <Table.Cell>Active</Table.Cell>
      </Table.Row>
      <Table.Row>
        <Table.Cell>Jo O.</Table.Cell>
        <Table.Cell>Mobile</Table.Cell>
        <Table.Cell>Away</Table.Cell>
      </Table.Row>
    </Table.Body>
  </Table.Root>
);

const Navigation = () => {
  const [active, setActive] = useState('account');
  const [tab, setTab] = useState('team');
  const [segment, setSegment] = useState('day');
  const [bar, setBar] = useState('home');

  return (
    <Flex direction="column" gap={14}>
      <TabNav active={active} onActiveChange={setActive}>
        <TabNav.Item value="account">Account</TabNav.Item>
        <TabNav.Item value="billing">Billing</TabNav.Item>
        <TabNav.Item value="team">Team</TabNav.Item>
      </TabNav>
      <Tabs.Root value={tab} onValueChange={setTab}>
        <Tabs.List>
          <Tabs.Trigger value="team">Team</Tabs.Trigger>
          <Tabs.Trigger value="notes">Notes</Tabs.Trigger>
          <Tabs.Trigger value="files">Files</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="team"><Text size={2} color="gray" style={{ paddingTop: 8 }}>Three teammates.</Text></Tabs.Content>
        <Tabs.Content value="notes"><Text size={2} color="gray" style={{ paddingTop: 8 }}>Two open reviews.</Text></Tabs.Content>
        <Tabs.Content value="files"><Text size={2} color="gray" style={{ paddingTop: 8 }}>38 files · 12.4 MB.</Text></Tabs.Content>
      </Tabs.Root>
      <SegmentedControl.Root value={segment} onValueChange={setSegment} size={1} hapticFeedback={false}>
        <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
        <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
        <SegmentedControl.Item value="month">Month</SegmentedControl.Item>
      </SegmentedControl.Root>
      <FloatingTabBar.Root
        variant="pill"
        size={1}
        inset={0}
        dragToSelect={false}
        hapticFeedback={false}
        value={bar}
        onValueChange={setBar}
      >
        <FloatingTabBar.Item value="home" label="Home" icon={<Glyph name="⌂" />} />
        <FloatingTabBar.Item value="search" label="Search" icon={<Glyph name="⌕" />} />
        <FloatingTabBar.Item value="me" label="Me" icon={<Glyph name="☺" />} />
      </FloatingTabBar.Root>
    </Flex>
  );
};

const DialogDemo = () => (
  <Flex direction="column" gap={12}>
    <Card size={1} variant="ghost" radius="medium" style={{ borderWidth: 1, borderColor: 'rgba(120,120,140,.25)' } as never}>
      <Flex direction="column" gap={8}>
        <Heading size={4} style={DISPLAY_FONT}>Delete project?</Heading>
        <Text size={2} color="gray">This cannot be undone.</Text>
        <Flex direction="row" justify="flex-end" gap={8}>
          <Button size={1} variant="soft">Cancel</Button>
          <Button size={1}>Delete</Button>
        </Flex>
      </Flex>
    </Card>
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button size={1} variant="outline" color="gray">Open a real dialog</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content>
          <Dialog.Title>Delete project?</Dialog.Title>
          <Dialog.Description>This cannot be undone.</Dialog.Description>
          <Flex direction="row" justify="flex-end" gap={8} style={{ marginTop: 16 }}>
            <Dialog.Close asChild><Button size={1} variant="soft">Cancel</Button></Dialog.Close>
            <Dialog.Action size={1}>Delete</Dialog.Action>
          </Flex>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </Flex>
);

const Overlays = () => (
  <Flex direction="column" align="flex-start" gap={12}>
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button size={1} variant="soft">Actions</Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content>
          <DropdownMenu.Item>Edit</DropdownMenu.Item>
          <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
          <DropdownMenu.Separator />
          <DropdownMenu.Item color="red">Delete</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
    <Tooltip content="Add to favorites">
      <Button size={1} variant="outline">Favorite</Button>
    </Tooltip>
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button size={1} variant="outline">Share this theme</Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content>
          <Popover.Title>Share this theme</Popover.Title>
          <Popover.Description>Anyone with the link can view.</Popover.Description>
          <Button size={1} style={{ marginTop: 12 }}>Copy link</Button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  </Flex>
);

const ToastDemo = () => {
  const toast = useToast();
  return (
    <Flex direction="row" align="center" justify="space-between" gap={8} wrap="wrap">
      <Text size={2}>Changes saved</Text>
      <Button
        size={1}
        variant="soft"
        onPress={() =>
          toast.success({
            title: 'Changes saved',
            description: 'Your theme is live everywhere.',
            action: { label: 'Undo', onPress: () => toast.info({ title: 'Undone' }) },
          })
        }
      >
        Show toast
      </Button>
    </Flex>
  );
};

const FAQ = [
  { id: 'what', q: 'What is Radix Themes Native?', a: 'A React Native component library inspired by Radix Themes.' },
  { id: 'expo', q: 'Does it work with Expo?', a: 'Yes — install it with npx expo install and start composing.' },
  { id: 'free', q: 'Is it free?', a: 'MIT licensed and free for personal and commercial use.' },
];

const AccordionDemo = () => (
  <Accordion.Root type="single" collapsible defaultValue="what">
    {FAQ.map((item) => (
      <Accordion.Item key={item.id} value={item.id}>
        <Accordion.Header>
          <Accordion.Trigger>{item.q}</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content><Text size={2} color="gray">{item.a}</Text></Accordion.Content>
      </Accordion.Item>
    ))}
  </Accordion.Root>
);

const tile = (flex: number) => ({
  flex,
  minHeight: 38,
  backgroundColor: 'rgba(110,86,207,.12)',
  borderWidth: 1.5,
  borderColor: '#6E56CF',
  borderRadius: 8,
});

const LayoutDemo = () => (
  <Flex direction="column" gap={12}>
    <Box style={{ borderWidth: 1.5, borderColor: 'rgba(120,120,140,.4)', borderStyle: 'dashed', borderRadius: 8, padding: 10 } as never}>
      <Flex direction="row" gap={8} wrap="nowrap">
        <Box style={tile(1) as never} />
        <Box style={tile(2) as never} />
        <Box style={tile(1) as never} />
      </Flex>
    </Box>
    <Container style={{ width: '100%' }}>
      <Grid columns={3} gap={6}>
        <Box style={tile(1) as never} />
        <Box style={tile(1) as never} />
        <Box style={tile(1) as never} />
      </Grid>
    </Container>
    <Inset clip="padding-box">
      <Flex direction="row" align="center" justify="space-between" gap={8}>
        <Text size={2}>Card with Inset</Text>
        <Badge size={1} variant="soft">Inset</Badge>
      </Flex>
    </Inset>
  </Flex>
);

const Utilities = () => {
  const { colors } = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const scale = isDark ? colors.gray.dark : colors.gray;
  const line = isDark ? scale[6] : 'rgba(120,120,140,.3)';
  const tint = isDark ? scale[2] : 'rgba(110,86,207,.1)';

  return (
    <Flex direction="column" gap={12}>
      <AspectRatio ratio={16 / 9}>
        <Flex align="center" justify="center" style={{ width: '100%', height: '100%', backgroundColor: tint, borderWidth: 1.5, borderColor: '#6E56CF', borderRadius: 8 } as never}>
          <Text size={2} style={{ color: scale[11] }}>16 : 9</Text>
        </Flex>
      </AspectRatio>
      <ScrollArea style={{ height: 104, backgroundColor: isDark ? scale[2] : '#fff', borderWidth: 1, borderColor: line, borderRadius: 8, paddingHorizontal: 12 } as never}>
        {['Item one', 'Item two', 'Item three', 'Item four', 'Item five'].map((item, i) => (
          <React.Fragment key={item}>
            {i > 0 && <Separator />}
            <Text size={2} style={{ paddingVertical: 6 }}>{item}</Text>
          </React.Fragment>
        ))}
      </ScrollArea>
    </Flex>
  );
};

const Shell = ({ controls }: { controls: ControlsProps }) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const accent = theme.colors[theme.accentColor] as unknown as Record<string, string> & { dark: Record<string, string> };
  const accent9 = isDark ? accent.dark?.[9] ?? accent[9] : accent[9];
  const gray = theme.colors.gray;
  const grayScale = isDark ? gray.dark : gray;

  const vars = {
    '--canvas': isDark
      ? `color-mix(in srgb, ${accent9} 20%, ${grayScale[1]})`
      : `color-mix(in srgb, ${accent9} 16%, #fff)`,
    '--fg': isDark ? grayScale[12] : '#1A2238',
    '--muted': isDark ? grayScale[11] : '#5B6275',
    '--sc': String(theme.scaling),
  } as React.CSSProperties;

  return (
    <div className="app" style={vars}>
      {/*
        The control rail is part of the page's light chrome (the template keeps
        it white in every mode). A nested provider holds it at light while still
        reading the same accent/gray/radius/scale the outer provider owns.
      */}
      <ThemeProvider
        appearance="light"
        accentColor={theme.accentColor}
        grayColor={theme.grayColor}
        radius={theme.radius}
        scaling={theme.scaling}
        haptics={false}
      >
        <Controls {...controls} />
      </ThemeProvider>
      <div className="cv">
        <DemoCard label="Card · Heading · Text · TextField · Switch · Progress · Button · Badge">
          <AccountSettings />
        </DemoCard>
        <DemoCard label="Heading · Text · Strong · Em · Code · Kbd · Link">
          <Typography />
        </DemoCard>
        <DemoCard label="Button">
          <Buttons />
        </DemoCard>
        <DemoCard label="TextField · TextArea · Select · Checkbox · Radio · Switch">
          <FormControls />
        </DemoCard>
        <DemoCard label="Avatar · Badge">
          <AvatarsAndBadges />
        </DemoCard>
        <DemoCard label="Progress · Spinner · Skeleton">
          <ProgressAndSpinner />
        </DemoCard>
        <DemoCard label="Table">
          <TableDemo />
        </DemoCard>
        <DemoCard label="Tabs · TabNav · SegmentedControl · FloatingTabBar">
          <Navigation />
        </DemoCard>
        <DemoCard label="Dialog · Card">
          <DialogDemo />
        </DemoCard>
        <DemoCard label="DropdownMenu · Tooltip · Popover">
          <Overlays />
        </DemoCard>
        <DemoCard label="Toast">
          <ToastDemo />
        </DemoCard>
        <DemoCard label="Accordion">
          <AccordionDemo />
        </DemoCard>
        <DemoCard label="Box · Flex · Grid · Container · Inset">
          <LayoutDemo />
        </DemoCard>
        <DemoCard label="AspectRatio · ScrollArea · Separator">
          <Utilities />
        </DemoCard>
      </div>
    </div>
  );
};

const ThemePlayground = () => {
  const [accentColor, setAccentColor] = useState<Color>('violet');
  const [grayColor, setGrayColor] = useState<GrayColor>('gray');
  const [radius, setRadius] = useState<RadiusSize>('medium');
  const [scaling, setScaling] = useState(1);
  const [appearance, setAppearance] = useState<Appearance>('light');

  const controls: ControlsProps = {
    accentColor, setAccentColor,
    grayColor, setGrayColor,
    radius, setRadius,
    scaling, setScaling,
    appearance, setAppearance,
  };

  return (
    <ThemeProvider
      accentColor={accentColor}
      grayColor={grayColor}
      radius={radius}
      scaling={scaling}
      appearance={appearance}
      haptics={false}
    >
      <Shell controls={controls} />
    </ThemeProvider>
  );
};

export default ThemePlayground;
