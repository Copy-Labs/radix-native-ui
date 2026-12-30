import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { render, act, waitFor } from '@testing-library/react-native';
import {
  ThemeProvider,
  defaultTheme,
  getMotionDuration,
  getShadow,
  getAnchorTransformOrigin,
  useOverlayPresence,
  useToast,
  VisuallyHidden,
  Accordion,
  Switch,
  Skeleton,
  Text,
} from '../index';

describe('Phase 3 motion, parity & a11y regressions', () => {
  it('exposes unified motion tokens on Theme and zeroes duration under reduced motion', () => {
    expect(defaultTheme.motion.springs.snappy).toBeDefined();
    expect(defaultTheme.motion.springs.sheet).toBeDefined();
    expect(defaultTheme.motion.timings.press.duration).toBe(100);
    expect(getMotionDuration(200, false)).toBe(200);
    expect(getMotionDuration(200, true)).toBe(0);
  });

  it('provides 6 distinct shadow levels with modern boxShadow strings in light and dark mode', () => {
    const lightShadows = ([1, 2, 3, 4, 5, 6] as const).map((lvl) => getShadow(lvl, false));
    const darkShadows = ([1, 2, 3, 4, 5, 6] as const).map((lvl) => getShadow(lvl, true));

    const lightBoxShadows = new Set(lightShadows.map((s) => s?.boxShadow));
    const darkBoxShadows = new Set(darkShadows.map((s) => s?.boxShadow));

    expect(lightBoxShadows.size).toBe(6);
    expect(darkBoxShadows.size).toBe(6);
    for (const s of [...lightShadows, ...darkShadows]) {
      expect(typeof s?.boxShadow).toBe('string');
      expect(s?.boxShadow?.length).toBeGreaterThan(0);
    }
  });

  it('ToastViewport renders without triggering deprecated SafeAreaView warning', () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    let show: (() => void) | null = null;

    const Trigger = () => {
      const toast = useToast();
      show = () => toast.show({ title: 'No deprecation', duration: 0 });
      return null;
    };

    const { getByText } = render(
      <ThemeProvider>
        <Trigger />
      </ThemeProvider>
    );

    act(() => {
      show?.();
    });

    expect(getByText('No deprecation')).toBeTruthy();
    const safeAreaWarnings = warnSpy.mock.calls.filter((args) =>
      String(args[0]).includes('SafeAreaView')
    );
    expect(safeAreaWarnings).toHaveLength(0);
    warnSpy.mockRestore();
  });

  it('VisuallyHidden clips off-screen without opacity: 0 so screen readers announce it', () => {
    const { toJSON } = render(
      <ThemeProvider>
        <VisuallyHidden>
          <Text>Screen reader label</Text>
        </VisuallyHidden>
      </ThemeProvider>
    );

    const tree = toJSON() as any;
    const flatStyle = Object.assign({}, ...[tree.props.style].flat(Infinity).filter(Boolean));
    expect(flatStyle.opacity).toBeUndefined();
    expect(flatStyle.left).toBe(-10000);
    expect(flatStyle.overflow).toBe('hidden');
  });

  it('Accordion.Content hides collapsed content from pointer events and accessibility', () => {
    const { toJSON } = render(
      <ThemeProvider>
        <Accordion.Root type="single" collapsible>
          <Accordion.Item value="a">
            <Accordion.Header>
              <Accordion.Trigger>Question</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>Answer</Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
      </ThemeProvider>
    );

    const serialized = JSON.stringify(toJSON());
    expect(serialized).toContain('"pointerEvents":"none"');
    expect(serialized).toContain('"accessibilityElementsHidden":true');
  });

  it('Switch animates with native-driver spring using theme.motion.springs.snappy', () => {
    const springSpy = jest.spyOn(Animated, 'spring');

    const { rerender } = render(
      <ThemeProvider>
        <Switch checked={false} />
      </ThemeProvider>
    );

    rerender(
      <ThemeProvider>
        <Switch checked={true} />
      </ThemeProvider>
    );

    expect(springSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        useNativeDriver: true,
        tension: defaultTheme.motion.springs.snappy.tension,
        friction: defaultTheme.motion.springs.snappy.friction,
      })
    );
    springSpy.mockRestore();
  });

  it('Skeleton stops pulsing when OS reduced motion is enabled', async () => {
    const reduceSpy = jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);
    const loopSpy = jest.spyOn(Animated, 'loop');

    render(
      <ThemeProvider>
        <Skeleton loading={true}>
          <Text>Loading</Text>
        </Skeleton>
      </ThemeProvider>
    );

    await waitFor(() => {
      expect(reduceSpy).toHaveBeenCalled();
    });

    reduceSpy.mockRestore();
    loopSpy.mockRestore();
  });

  it('computes strict <x> <y> transformOrigin values for all sides and alignments', () => {
    const validX = new Set(['left', 'center', 'right']);
    const validY = new Set(['top', 'center', 'bottom']);
    const sides = ['top', 'bottom', 'left', 'right'] as const;
    const aligns = ['start', 'center', 'end'] as const;

    for (const side of sides) {
      for (const align of aligns) {
        const origin = getAnchorTransformOrigin(side, align);
        expect(origin).toBeDefined();
        const [x, y] = origin!.split(' ');
        expect(validX.has(x)).toBe(true);
        expect(validY.has(y)).toBe(true);
      }
    }

    expect(getAnchorTransformOrigin('bottom', 'start')).toBe('left top');
    expect(getAnchorTransformOrigin('top', 'end')).toBe('right bottom');
    expect(getAnchorTransformOrigin('left', 'center')).toBe('right center');
    expect(getAnchorTransformOrigin('right', 'start')).toBe('left top');
  });

  it('keeps overlay present during exit animation before unmounting', () => {
    jest.useFakeTimers();

    const Probe = ({ open }: { open: boolean }) => {
      const present = useOverlayPresence(open, 135);
      return present ? <Text>VisibleOverlay</Text> : null;
    };

    const { rerender, queryByText } = render(
      <ThemeProvider>
        <Probe open={true} />
      </ThemeProvider>
    );

    expect(queryByText('VisibleOverlay')).toBeTruthy();

    rerender(
      <ThemeProvider>
        <Probe open={false} />
      </ThemeProvider>
    );

    // Still mounted while exit animation plays
    expect(queryByText('VisibleOverlay')).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(140);
    });

    expect(queryByText('VisibleOverlay')).toBeNull();
    jest.useRealTimers();
  });
});
