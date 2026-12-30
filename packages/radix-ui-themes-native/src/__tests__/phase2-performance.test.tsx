import React, { useState } from 'react';
import { Animated } from 'react-native';
import { render, fireEvent, act } from '@testing-library/react-native';
import {
  ThemeProvider,
  useTheme,
  useThemeMode,
  useToast,
  useThemeActions,
  View,
  Text,
  Box,
  Button,
  Skeleton,
  Progress,
  Slider,
  FancyList,
} from '../index';

describe('Phase 2 performance regressions', () => {
  it('showing and hiding toasts causes ZERO re-renders in ThemeContext and useToast consumers', () => {
    let themeConsumerRenders = 0;
    let toastCallerRenders = 0;
    let triggerToast: (() => string) | null = null;
    let hideAll: (() => void) | null = null;

    const ThemeConsumer = React.memo(() => {
      themeConsumerRenders += 1;
      const theme = useTheme();
      const mode = useThemeMode();
      return (
        <Box>
          <Text>
            {theme.accentColor}-{mode}
          </Text>
        </Box>
      );
    });

    const ToastCaller = React.memo(() => {
      toastCallerRenders += 1;
      const toast = useToast();
      triggerToast = () => toast.show({ title: 'Saved!', duration: 0 });
      hideAll = () => toast.hideAll();
      return <Button onPress={() => triggerToast?.()}>Notify</Button>;
    });

    const { getByText } = render(
      <ThemeProvider>
        <ThemeConsumer />
        <ToastCaller />
      </ThemeProvider>
    );

    expect(themeConsumerRenders).toBe(1);
    expect(toastCallerRenders).toBe(1);

    act(() => {
      triggerToast?.();
    });

    expect(getByText('Saved!')).toBeTruthy();
    expect(themeConsumerRenders).toBe(1);
    expect(toastCallerRenders).toBe(1);

    act(() => {
      hideAll?.();
    });

    expect(themeConsumerRenders).toBe(1);
    expect(toastCallerRenders).toBe(1);
  });

  it('re-rendering ThemeProvider with unchanged props preserves theme reference and causes 0 child re-renders', () => {
    let childRenders = 0;
    const seenThemes: unknown[] = [];

    const Consumer = React.memo(() => {
      childRenders += 1;
      seenThemes.push(useTheme());
      return <Text>Stable</Text>;
    });

    const Host = () => {
      const [count, setCount] = useState(0);
      return (
        <ThemeProvider accentColor="indigo">
          <Consumer />
          <Button onPress={() => setCount((c) => c + 1)}>Bump {count}</Button>
        </ThemeProvider>
      );
    };

    const { getByRole } = render(<Host />);
    expect(childRenders).toBe(1);

    fireEvent.press(getByRole('button'));
    expect(childRenders).toBe(1);
    expect(seenThemes).toHaveLength(1);
  });

  it('primitive View does not subscribe to ThemeContext when mode toggles', () => {
    let viewWrapperRenders = 0;

    const MemoView = React.memo(() => {
      viewWrapperRenders += 1;
      return <View testID="plain-view" />;
    });

    const ModeToggler = () => {
      const { toggleMode } = useThemeActions();
      return <Button onPress={toggleMode}>Toggle</Button>;
    };

    const { getByRole } = render(
      <ThemeProvider appearance="light">
        <MemoView />
        <ModeToggler />
      </ThemeProvider>
    );

    expect(viewWrapperRenders).toBe(1);
    fireEvent.press(getByRole('button'));
    expect(viewWrapperRenders).toBe(1);
  });

  it('nested ThemeProvider shares the root ToastViewport instead of duplicating it', () => {
    let showNested: (() => void) | null = null;

    const NestedTrigger = () => {
      const toast = useToast();
      showNested = () => toast.show({ title: 'From dark section', duration: 0 });
      return null;
    };

    const { getAllByText } = render(
      <ThemeProvider appearance="light">
        <ThemeProvider appearance="dark">
          <NestedTrigger />
        </ThemeProvider>
      </ThemeProvider>
    );

    act(() => {
      showNested?.();
    });

    expect(getAllByText('From dark section')).toHaveLength(1);
  });

  it('Skeleton does not start Animated.loop when loading={false}', () => {
    const loopSpy = jest.spyOn(Animated, 'loop');

    render(
      <ThemeProvider>
        <Skeleton loading={false}>
          <Text>Loaded content</Text>
        </Skeleton>
      </ThemeProvider>
    );

    expect(loopSpy).not.toHaveBeenCalled();

    render(
      <ThemeProvider>
        <Skeleton loading={true}>
          <Text>Loading content</Text>
        </Skeleton>
      </ThemeProvider>
    );

    expect(loopSpy).toHaveBeenCalledTimes(1);
    loopSpy.mockRestore();
  });

  it('Progress guards max={0} without NaN and animates with useNativeDriver: true', () => {
    const timingSpy = jest.spyOn(Animated, 'timing');

    const { toJSON } = render(
      <ThemeProvider>
        <Progress value={50} max={0} />
      </ThemeProvider>
    );

    expect(JSON.stringify(toJSON())).not.toContain('NaN');
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ useNativeDriver: true })
    );
    timingSpy.mockRestore();
  });

  it('FancyList passes a stable ItemSeparatorComponent identity across re-renders', () => {
    const capturedSeparators: unknown[] = [];

    const SpyBackend = (props: any) => {
      capturedSeparators.push(props.ItemSeparatorComponent);
      return null;
    };

    const data = [{ id: '1' }, { id: '2' }];
    const renderItem = ({ item }: { item: { id: string } }) => <Text>{item.id}</Text>;

    const { rerender } = render(
      <ThemeProvider>
        <FancyList data={data} renderItem={renderItem} ListBackend={SpyBackend} />
      </ThemeProvider>
    );

    rerender(
      <ThemeProvider>
        <FancyList data={data} renderItem={renderItem} ListBackend={SpyBackend} />
      </ThemeProvider>
    );

    expect(capturedSeparators).toHaveLength(2);
    expect(capturedSeparators[0]).toBe(capturedSeparators[1]);
  });

  it('Slider does not re-trigger Animated.spring when parent re-renders with the same controlled value', () => {
    const springSpy = jest.spyOn(Animated, 'spring');

    const { rerender } = render(
      <ThemeProvider>
        <Slider value={40} min={0} max={100} />
      </ThemeProvider>
    );

    const callsAfterMount = springSpy.mock.calls.length;

    rerender(
      <ThemeProvider>
        <Slider value={40} min={0} max={100} />
      </ThemeProvider>
    );

    expect(springSpy.mock.calls.length).toBe(callsAfterMount);
    springSpy.mockRestore();
  });
});
