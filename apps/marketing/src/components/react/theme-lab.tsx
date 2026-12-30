import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  Badge,
  Button,
  Card,
  Flex,
  Heading,
  Progress,
  SegmentedControl,
  Slider,
  Switch,
  Text,
  ThemeProvider,
  useTheme,
  type Color,
  type SliderValue,
} from 'radix-native-ui';
import { PaletteIcon } from '@solar-icons/react/linear/palette';
import { SettingsIcon } from '@solar-icons/react/linear/settings';
import { SunIcon } from '@solar-icons/react/linear/sun';

/**
 * A shadcn-style theme studio: controls in a quiet rail, one curated preview
 * centred on a soft grid. Every colour and size still comes from ThemeProvider.
 */

const ACCENTS: Color[] = [
  'indigo', 'violet', 'purple', 'pink', 'crimson', 'red', 'tomato', 'orange',
  'amber', 'yellow', 'lime', 'grass', 'teal', 'cyan', 'blue', 'sky',
];

type GrayColor = 'mauve' | 'olive' | 'sage' | 'sand' | 'slate' | 'gray';
type Radius = 'none' | 'small' | 'medium' | 'large' | 'full';

const first = (v: SliderValue): number => (Array.isArray(v) ? Number(v[0]) : Number(v));

const Controls = ({
  accent, setAccent, gray, setGray, radius, setRadius, scaling, setScaling, dark, setDark,
}: {
  accent: Color; setAccent: (c: Color) => void;
  gray: GrayColor; setGray: (g: GrayColor) => void;
  radius: Radius; setRadius: (r: Radius) => void;
  scaling: number; setScaling: (n: number) => void;
  dark: boolean; setDark: (b: boolean) => void;
}) => {
  const theme = useTheme();
  const colors = theme.colors as unknown as Record<string, Record<string, string>>;

  return (
    <View style={{ width: 232, flexShrink: 0, padding: 18, borderRightWidth: 1, borderRightColor: dark ? 'rgba(255,255,255,0.12)' : 'rgba(120,120,140,0.16)' }}>
      <Flex direction="row" align="center" gap={8} style={{ marginBottom: 18 }}>
        <SettingsIcon size={16} color="currentColor" />
        <Text size={2} weight="bold">Customise</Text>
      </Flex>

      <Flex direction="column" gap={8}>
        <Flex direction="row" align="center" gap={6}>
          <PaletteIcon size={13} color="currentColor" />
          <Text size={1} color="gray">Accent</Text>
        </Flex>
        <Flex direction="row" gap={7} style={{ flexWrap: 'wrap' }}>
          {ACCENTS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setAccent(c)}
              accessibilityRole="radio"
              accessibilityState={{ selected: accent === c }}
              style={{
                width: 22, height: 22, borderRadius: 11,
                backgroundColor: colors[c]?.[9] || '#6366f1',
                borderWidth: accent === c ? 2 : 0,
                borderColor: '#fff',
                opacity: accent === c ? 1 : 0.82,
              }}
            />
          ))}
        </Flex>
      </Flex>

      <View style={{ height: 18 }} />

      <Flex direction="column" gap={8}>
        <Text size={1} color="gray">Gray scale</Text>
        <SegmentedControl.Root value={gray} onValueChange={(v) => setGray(v as GrayColor)} size={1}>
          <SegmentedControl.Item value="mauve">Mauve</SegmentedControl.Item>
          <SegmentedControl.Item value="slate">Slate</SegmentedControl.Item>
          <SegmentedControl.Item value="gray">Gray</SegmentedControl.Item>
        </SegmentedControl.Root>
      </Flex>

      <View style={{ height: 14 }} />

      <Flex direction="column" gap={8}>
        <Text size={1} color="gray">Radius</Text>
        <SegmentedControl.Root value={radius} onValueChange={(v) => setRadius(v as Radius)} size={1}>
          <SegmentedControl.Item value="small">S</SegmentedControl.Item>
          <SegmentedControl.Item value="medium">M</SegmentedControl.Item>
          <SegmentedControl.Item value="large">L</SegmentedControl.Item>
        </SegmentedControl.Root>
      </Flex>

      <View style={{ height: 14 }} />

      <Flex direction="column" gap={6}>
        <Text size={1} color="gray">Scaling · {scaling.toFixed(2)}×</Text>
        <Slider min={0.8} max={1.3} step={0.05} defaultValue={1} onValueChange={(v) => setScaling(first(v))} />
      </Flex>

      <View style={{ height: 14 }} />

      <Flex direction="row" align="center" gap={8}>
        <Switch size={1} checked={dark} onCheckedChange={setDark} />
        <SunIcon size={14} color="currentColor" />
        <Text size={2}>{dark ? 'Dark' : 'Light'} mode</Text>
      </Flex>
    </View>
  );
};

const Preview = () => (
  <Flex direction="column" gap={14} style={{ width: '100%', maxWidth: 340 }}>
    <Flex direction="row" align="center" justify="space-between">
      <Heading size={5}>Settings</Heading>
      <Badge size={1} variant="soft">LIVE</Badge>
    </Flex>
    <Card size={3} variant="surface">
      <Flex direction="column" gap={10}>
        <Text size={2}>Everything follows one provider.</Text>
        <Text size={1} color="gray">Accent, radius and scale are read from context.</Text>
        <Progress value={64} size={2} />
      </Flex>
    </Card>
    <Flex direction="row" gap={8}>
      <Button size={2}>Primary</Button>
      <Button size={2} variant="soft">Secondary</Button>
      <Button size={2} variant="outline">Outline</Button>
    </Flex>
    <Flex direction="row" align="center" gap={8}>
      <Switch size={1} defaultChecked />
      <Text size={2}>Notifications</Text>
    </Flex>
  </Flex>
);

const ThemeLab = () => {
  const [accent, setAccent] = useState<Color>('indigo');
  const [gray, setGray] = useState<GrayColor>('mauve');
  const [radius, setRadius] = useState<Radius>('medium');
  const [scaling, setScaling] = useState(1);
  const [dark, setDark] = useState(false);

  return (
    <ThemeProvider accentColor={accent} grayColor={gray} radius={radius} scaling={scaling} appearance={dark ? 'dark' : 'light'}>
      <View style={{ flexDirection: 'row', minHeight: 420, width: '100%', overflow: 'hidden', borderRadius: 12, backgroundColor: dark ? '#141414' : '#ffffff' }}>
        <Controls
          accent={accent} setAccent={setAccent}
          gray={gray} setGray={setGray}
          radius={radius} setRadius={setRadius}
          scaling={scaling} setScaling={setScaling}
          dark={dark} setDark={setDark}
        />
        <Flex
          direction="column"
          align="center"
          justify="center"
          style={{
            flex: 1,
            padding: 24,
            backgroundColor: dark ? 'rgba(255,255,255,0.035)' : 'rgba(120,120,140,0.04)',
          }}
        >
          <Preview />
        </Flex>
      </View>
    </ThemeProvider>
  );
};

export default ThemeLab;
