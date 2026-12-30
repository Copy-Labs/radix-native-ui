import React from 'react';
import { PanResponder, Text as RNText, View, type PanResponderCallbacks } from 'react-native';
import { act, render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '../../../theme/ThemeProvider';
import { FloatingTabBar } from '../FloatingTabBar';

const MockIcon = ({ name, color }: { name: string; color?: string }) => (
  <RNText testID={`icon-${name}`} style={{ color }}>
    {name}
  </RNText>
);

describe('FloatingTabBar component behavior', () => {
  it('swaps icon -> activeIcon, calls onValueChange only on change, and calls onReselect on active tap', () => {
    const onValueChange = jest.fn();
    const onReselect = jest.fn();

    const { getByTestId, queryByTestId } = render(
      <ThemeProvider>
        <FloatingTabBar.Root
          value="home"
          onValueChange={onValueChange}
          onReselect={onReselect}
          testID="tab-bar"
        >
          <FloatingTabBar.Item
            value="home"
            label="Home"
            icon={<MockIcon name="home-outline" />}
            activeIcon={<MockIcon name="home-filled" />}
            testID="tab-home"
          />
          <FloatingTabBar.Item
            value="search"
            label="Search"
            icon={<MockIcon name="search-outline" />}
            activeIcon={<MockIcon name="search-filled" />}
            testID="tab-search"
          />
          <FloatingTabBar.Item
            value="pro"
            label="Pro"
            icon={<MockIcon name="lock" />}
            disabled
            testID="tab-pro"
          />
        </FloatingTabBar.Root>
      </ThemeProvider>
    );

    expect(getByTestId('tab-bar').props.accessibilityRole).toBe('tablist');

    // Home is active -> renders activeIcon; Search is inactive -> renders icon
    expect(getByTestId('icon-home-filled')).toBeTruthy();
    expect(queryByTestId('icon-home-outline')).toBeNull();
    expect(getByTestId('icon-search-outline')).toBeTruthy();

    // Tapping already-active tab fires onReselect, NOT onValueChange
    fireEvent.press(getByTestId('tab-home'));
    expect(onReselect).toHaveBeenCalledWith('home');
    expect(onValueChange).not.toHaveBeenCalled();

    // Tapping another enabled tab fires onValueChange
    fireEvent.press(getByTestId('tab-search'));
    expect(onValueChange).toHaveBeenCalledWith('search');

    // Disabled tab exposes disabled accessibilityState and does not trigger selection
    const proTab = getByTestId('tab-pro');
    expect(proTab.props.accessibilityState).toEqual({ selected: false, disabled: true });
    fireEvent.press(proTab);
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it('omits label nodes in icons variant and wraps in pointerEvents="box-none" when floating', () => {
    const { queryByText, UNSAFE_getAllByType } = render(
      <ThemeProvider>
        <FloatingTabBar.Root defaultValue="home" variant="icons" floating bottomOffset={24}>
          <FloatingTabBar.Item
            value="home"
            label="Home"
            icon={<MockIcon name="home" />}
          />
          <FloatingTabBar.Item
            value="search"
            icon={<MockIcon name="search" />}
          />
        </FloatingTabBar.Root>
      </ThemeProvider>
    );

    const boxNoneWrappers = UNSAFE_getAllByType(View).filter(
      (v) => v.props.pointerEvents === 'box-none'
    );
    expect(boxNoneWrappers.length).toBeGreaterThan(0);
    expect(queryByText('Home')).toBeNull();
  });

  it('commits enabled tab on drag release and skips disabled tabs without NaN', () => {
    let latestCallbacks: PanResponderCallbacks | null = null;
    const origCreate = PanResponder.create.bind(PanResponder);
    const spy = jest.spyOn(PanResponder, 'create').mockImplementation((config) => {
      latestCallbacks = config;
      return origCreate(config);
    });

    const onValueChange = jest.fn();

    const { getByTestId } = render(
      <ThemeProvider>
        <FloatingTabBar.Root value="home" onValueChange={onValueChange}>
          <FloatingTabBar.Item value="home" label="Home" icon={<MockIcon name="h" />} testID="t0" />
          <FloatingTabBar.Item value="locked" label="Locked" icon={<MockIcon name="l" />} disabled testID="t1" />
          <FloatingTabBar.Item value="inbox" label="Inbox" icon={<MockIcon name="i" />} testID="t2" />
        </FloatingTabBar.Root>
      </ThemeProvider>
    );

    // Simulate item layout measurements (3 tabs x 80px -> centers 40, 120, 200)
    fireEvent(getByTestId('t0'), 'layout', { nativeEvent: { layout: { x: 0, width: 80, y: 0, height: 52 } } });
    fireEvent(getByTestId('t1'), 'layout', { nativeEvent: { layout: { x: 80, width: 80, y: 0, height: 52 } } });
    fireEvent(getByTestId('t2'), 'layout', { nativeEvent: { layout: { x: 160, width: 80, y: 0, height: 52 } } });

    expect(latestCallbacks).toBeTruthy();

    const makeGestureState = (dx: number, dy = 0) => ({
      stateID: 1,
      moveX: 0,
      moveY: 0,
      x0: 40,
      y0: 26,
      dx,
      dy,
      vx: 0.5,
      vy: 0,
      numberActiveTouches: 1,
      _accountsForMovesUpTo: 0,
    });

    const dummyEvt = {} as any;

    // Horizontal gesture should be captured; vertical gesture should not
    expect(latestCallbacks!.onMoveShouldSetPanResponder?.(dummyEvt, makeGestureState(20, 0))).toBe(true);
    expect(latestCallbacks!.onMoveShouldSetPanResponder?.(dummyEvt, makeGestureState(2, 24))).toBe(false);

    // Drag from home (center 40) onto disabled tab 'locked' (+80 -> x=120) and release: must NOT commit
    act(() => {
      latestCallbacks!.onPanResponderGrant?.(dummyEvt, makeGestureState(0));
      latestCallbacks!.onPanResponderMove?.(dummyEvt, makeGestureState(80));
      latestCallbacks!.onPanResponderRelease?.(dummyEvt, makeGestureState(80));
    });
    expect(onValueChange).not.toHaveBeenCalled();

    // Drag from home (center 40) onto enabled tab 'inbox' (+160 -> x=200) and release: MUST commit 'inbox'
    act(() => {
      latestCallbacks!.onPanResponderGrant?.(dummyEvt, makeGestureState(0));
      latestCallbacks!.onPanResponderMove?.(dummyEvt, makeGestureState(160));
      latestCallbacks!.onPanResponderRelease?.(dummyEvt, makeGestureState(160));
    });
    expect(onValueChange).toHaveBeenCalledWith('inbox');

    spy.mockRestore();
  });
});
