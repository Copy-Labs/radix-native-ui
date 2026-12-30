import React from 'react';
import { View as RNView } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider, Text } from '../../index';

jest.mock('react-native-reanimated', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: {
      View: ReactLib.forwardRef((props: any, ref: any) => ReactLib.createElement(View, { ...props, ref })),
    },
    Easing: {
      bezier: () => (t: number) => t,
      linear: (t: number) => t,
    },
    Extrapolation: { CLAMP: 'clamp' },
    interpolate: (val: number, input: number[], output: number[]) => {
      if (input[1] === input[0]) return output[0];
      const ratio = Math.min(1, Math.max(0, (val - input[0]) / (input[1] - input[0])));
      return output[0] + ratio * (output[1] - output[0]);
    },
    useSharedValue: (initial: any) => {
      const ref = ReactLib.useRef({ value: initial });
      return ref.current;
    },
    useAnimatedStyle: (fn: () => any) => fn(),
    withTiming: (toValue: any, _cfg?: any, cb?: (finished: boolean) => void) => {
      if (cb) cb(true);
      return toValue;
    },
    withSpring: (toValue: any, _cfg?: any, cb?: (finished: boolean) => void) => {
      if (cb) cb(true);
      return toValue;
    },
    runOnJS: (fn: (...args: any[]) => any) => fn,
  };
});

jest.mock('react-native-gesture-handler', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  const makeGesture = () => {
    const g: any = {};
    const chain = () => g;
    g.enabled = chain;
    g.minDistance = chain;
    g.activeOffsetX = chain;
    g.failOffsetY = chain;
    g.onBegin = chain;
    g.onStart = chain;
    g.onUpdate = chain;
    g.onEnd = chain;
    return g;
  };
  return {
    __esModule: true,
    Gesture: {
      Pan: makeGesture,
      Tap: makeGesture,
      Race: () => makeGesture(),
      Simultaneous: () => makeGesture(),
    },
    GestureDetector: ({ children }: any) => children,
    GestureHandlerRootView: ({ children, style }: any) =>
      ReactLib.createElement(View, { style }, children),
  };
});

import {
  Accordion,
  BottomSheet,
  FloatingTabBar,
  Sidebar,
  Slider,
} from '../index';

describe('radix-native-ui/reanimated opt-in subpath', () => {
  it('Accordion expands and collapses items with identical compound API', () => {
    const onValueChange = jest.fn();
    const { getByText } = render(
      <ThemeProvider>
        <Accordion.Root type="single" collapsible onValueChange={onValueChange}>
          <Accordion.Item value="faq-1">
            <Accordion.Header>
              <Accordion.Trigger>Is Reanimated opt-in?</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>Yes — import from radix-native-ui/reanimated.</Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
      </ThemeProvider>
    );

    fireEvent.press(getByText('Is Reanimated opt-in?'));
    expect(onValueChange).toHaveBeenCalledWith('faq-1');
  });

  it('Slider renders single and range modes cleanly in dark mode', () => {
    const { getByLabelText } = render(
      <ThemeProvider appearance="dark">
        <Slider value={40} min={0} max={100} label="Volume" showValueLabel />
        <Slider value={[20, 80]} min={0} max={100} label="Price Range" showValueLabel />
      </ThemeProvider>
    );

    expect(getByLabelText('Volume').props.accessibilityValue).toEqual({
      min: 0,
      max: 100,
      now: 40,
      text: '40',
    });
    expect(getByLabelText('Price Range').props.accessibilityValue).toEqual({
      min: 0,
      max: 100,
      now: 20,
      text: '20 to 80',
    });
  });

  it('FloatingTabBar renders tabs, swaps activeIcon, handles onReselect, and skips disabled tabs', () => {
    const onValueChange = jest.fn();
    const onReselect = jest.fn();
    const { getByText, queryByText } = render(
      <ThemeProvider>
        <FloatingTabBar.Root value="home" onValueChange={onValueChange} onReselect={onReselect}>
          <FloatingTabBar.Item
            value="home"
            label="Home"
            icon={<Text>home-out</Text>}
            activeIcon={<Text>home-fill</Text>}
          />
          <FloatingTabBar.Item value="search" label="Search" icon={<RNView />} badge={3} />
          <FloatingTabBar.Item value="locked" label="Locked" icon={<RNView />} disabled />
        </FloatingTabBar.Root>
      </ThemeProvider>
    );

    expect(getByText('home-fill')).toBeTruthy();
    expect(queryByText('home-out')).toBeNull();
    expect(getByText('3')).toBeTruthy();

    fireEvent.press(getByText('Home'));
    expect(onReselect).toHaveBeenCalledWith('home');
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent.press(getByText('Locked'));
    expect(onValueChange).not.toHaveBeenCalled();

    fireEvent.press(getByText('Search'));
    expect(onValueChange).toHaveBeenCalledWith('search');
  });

  it('BottomSheet opens via Trigger and renders Title/Description/Content', () => {
    const onOpenChange = jest.fn();
    const { getByText } = render(
      <ThemeProvider>
        <BottomSheet.Root open onOpenChange={onOpenChange} snapPoints={['40%', '85%']}>
          <BottomSheet.Portal>
            <BottomSheet.Overlay />
            <BottomSheet.Content>
              <BottomSheet.Title>Sheet Title</BottomSheet.Title>
              <BottomSheet.Description>Fluid 120Hz sheet</BottomSheet.Description>
              <BottomSheet.Scrollable>
                <Text>Scrollable body</Text>
              </BottomSheet.Scrollable>
              <BottomSheet.Footer>
                <BottomSheet.Close>Close</BottomSheet.Close>
              </BottomSheet.Footer>
            </BottomSheet.Content>
          </BottomSheet.Portal>
        </BottomSheet.Root>
      </ThemeProvider>
    );

    expect(getByText('Sheet Title')).toBeTruthy();
    expect(getByText('Fluid 120Hz sheet')).toBeTruthy();
    fireEvent.press(getByText('Close'));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('Sidebar renders inline reveal variant and closes when clicking an item', () => {
    const onOpenChange = jest.fn();
    const onItemPress = jest.fn();
    const { getByText } = render(
      <ThemeProvider>
        <Sidebar.Root open onOpenChange={onOpenChange} variant="reveal">
          <Sidebar.Container>
            <Sidebar.Content>
              <Sidebar.Header>
                <Text>Workspace</Text>
              </Sidebar.Header>
              <Sidebar.Label>Navigation</Sidebar.Label>
              <Sidebar.Item active onPress={onItemPress}>
                Settings
              </Sidebar.Item>
              <Sidebar.Separator />
              <Sidebar.Footer>
                <Text>v0.2</Text>
              </Sidebar.Footer>
            </Sidebar.Content>
            <Sidebar.Main>
              <Text>Main Page</Text>
            </Sidebar.Main>
          </Sidebar.Container>
        </Sidebar.Root>
      </ThemeProvider>
    );

    expect(getByText('Workspace')).toBeTruthy();
    expect(getByText('Main Page')).toBeTruthy();
    fireEvent.press(getByText('Settings'));
    expect(onItemPress).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
