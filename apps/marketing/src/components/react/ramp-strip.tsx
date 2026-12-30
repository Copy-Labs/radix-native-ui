import React from 'react';
import { View } from 'react-native';
import {
  Flex,
  Text,
  ThemeProvider,
  getColorScale,
  useTheme,
  type Color,
} from 'radix-native-ui';
import { useSiteAppearance } from './use-site-appearance';

/**
 * The accent ramp, read out of a live theme.
 *
 * The scale panel next to it lists space, type and radius as numbers; this is the
 * same claim for color, and it is the graphic the whole page is built from. Both
 * schemes are drawn from `theme.colors` rather than the page's CSS custom
 * properties, so what is on screen is the table the library ships — including the
 * fact that steps 1–3 are near-white in light mode and near-black in dark.
 */

/* `as const` keeps these literal keys: `getColorScale` returns the union of the
   light and dark tables, and only the literal step numbers index both members. */
const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

const RampRow = ({ mode, label }: { mode: 'light' | 'dark'; label: string }) => {
  const theme = useTheme();
  const scale = getColorScale(theme, theme.accentColor as Color, mode);

  return (
    <Flex align="center" gap={2}>
      <Text size={1} color="gray" style={{ width: 38 }}>
        {label}
      </Text>
      <Flex gap={1} style={{ flex: 1 }}>
        {STEPS.map((step) => (
          <View
            key={step}
            style={{
              flex: 1,
              height: 40,
              backgroundColor: scale[step],
              borderRadius: 2,
            }}
          />
        ))}
      </Flex>
    </Flex>
  );
};

const RampStrip = () => {
  /* The provider only has to resolve the accent and gray scale; `useTheme` inside
     the rows reads the same context the components do. */
  const appearance = useSiteAppearance();

  return (
    <ThemeProvider accentColor="indigo" grayColor="mauve" appearance={appearance}>
      <Flex direction="column" gap={2}>
        <RampRow mode="light" label="light" />
        <RampRow mode="dark" label="dark" />
        <Flex gap={1} style={{ paddingInlineStart: 46 }}>
          {STEPS.map((step) => (
            <Text key={step} size={1} color="gray" style={{ flex: 1, textAlign: 'center' }}>
              {step}
            </Text>
          ))}
        </Flex>
      </Flex>
    </ThemeProvider>
  );
};

export default RampStrip;
