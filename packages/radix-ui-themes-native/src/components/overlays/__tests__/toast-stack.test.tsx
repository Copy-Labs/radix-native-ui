import React from 'react';
import { Platform, View } from 'react-native';
import { act, render, waitFor } from '@testing-library/react-native';
import { markEvictionOnOverflow, getCollapsedToastMetrics } from '../Toast';
import { ThemeProvider, useToast, type BlurViewAdapterProps } from '../../../index';

interface StackItem {
  id: string;
  leaving?: boolean;
}

const item = (id: string, leaving?: boolean): StackItem =>
  leaving === undefined ? { id } : { id, leaving };

describe('markEvictionOnOverflow', () => {
  it('returns the stack untouched when below the limit', () => {
    const stack = [item('a'), item('b')];
    const result = markEvictionOnOverflow(stack, 3);
    expect(result).toBe(stack);
  });

  it('marks the oldest active toast leaving when at the limit', () => {
    const stack = [item('a'), item('b'), item('c')];
    const result = markEvictionOnOverflow(stack, 3);
    expect(result.map((t) => !!t.leaving)).toEqual([true, false, false]);
    // Immutability: the input array is not mutated.
    expect(stack[0].leaving).toBeUndefined();
  });

  it('does not count already-leaving toasts towards the limit', () => {
    // 'a' is animating out, so only b/c are active — no second eviction.
    const stack = [item('a', true), item('b'), item('c')];
    const result = markEvictionOnOverflow(stack, 3);
    expect(result).toBe(stack);
  });

  it('evicts the next-oldest when a leaving toast is already in the stack', () => {
    const stack = [item('a', true), item('b'), item('c'), item('d')];
    const result = markEvictionOnOverflow(stack, 3);
    expect(result.map((t) => !!t.leaving)).toEqual([true, true, false, false]);
  });

  it('returns the stack untouched when every toast is already leaving', () => {
    const stack = [item('a', true), item('b', true)];
    const result = markEvictionOnOverflow(stack, 1);
    expect(result).toBe(stack);
  });

  it('evicts from an empty-ish stack gracefully', () => {
    expect(markEvictionOnOverflow([], 3)).toEqual([]);
  });
});

describe('getCollapsedToastMetrics', () => {
  it('fans bottom toasts upward and top toasts downward with progressive depth scale', () => {
    expect(getCollapsedToastMetrics(0, 'bottom')).toEqual({
      scale: 1,
      offsetY: 0,
      opacity: 1,
      zIndex: 30,
    });
    expect(getCollapsedToastMetrics(1, 'bottom')).toEqual({
      scale: 0.94,
      offsetY: -10,
      opacity: 0.88,
      zIndex: 20,
    });
    expect(getCollapsedToastMetrics(2, 'top')).toEqual({
      scale: 0.88,
      offsetY: 20,
      opacity: 0.72,
      zIndex: 10,
    });
    expect(getCollapsedToastMetrics(3, 'top').opacity).toBe(0);
  });
});

describe('Toast controller enhancements (id dedup, promise, per-toast material)', () => {
  const MockBlurView: React.FC<BlurViewAdapterProps> = (props) => (
    <View testID="toast-mock-blur" style={props.style} />
  );

  it('deduplicates active toasts with the same id and honors per-toast material', () => {
    const origOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    let controller!: ReturnType<typeof useToast>;

    const Harness = () => {
      controller = useToast();
      return null;
    };

    try {
      const { getAllByText, getByTestId, queryByText } = render(
        <ThemeProvider surfaces={{ blurComponent: MockBlurView }}>
          <Harness />
        </ThemeProvider>
      );

      act(() => {
        controller.success({ id: 'sync', title: 'Syncing v1', material: 'blur' });
      });
      expect(getAllByText('Syncing v1')).toHaveLength(1);
      expect(getByTestId('toast-mock-blur')).toBeTruthy();

      act(() => {
        controller.success({ id: 'sync', title: 'Syncing v2', material: 'blur' });
      });
      expect(queryByText('Syncing v1')).toBeNull();
      expect(getAllByText('Syncing v2')).toHaveLength(1);
    } finally {
      Object.defineProperty(Platform, 'OS', { value: origOS, configurable: true });
    }
  });

  it('morphs toast.promise from loading to success in-place', async () => {
    let controller!: ReturnType<typeof useToast>;
    const Harness = () => {
      controller = useToast();
      return null;
    };

    const { getByText } = render(
      <ThemeProvider>
        <Harness />
      </ThemeProvider>
    );

    let resolveTask!: (v: string) => void;
    const pending = new Promise<string>((r) => {
      resolveTask = r;
    });

    let promiseResult!: Promise<string>;
    act(() => {
      promiseResult = controller.promise(pending, {
        loading: 'Uploading invoice…',
        success: (name) => `Uploaded ${name}`,
        error: 'Upload failed',
      });
    });

    expect(getByText('Uploading invoice…')).toBeTruthy();

    await act(async () => {
      resolveTask('Q4.pdf');
      await promiseResult;
    });

    await waitFor(() => {
      expect(getByText('Uploaded Q4.pdf')).toBeTruthy();
    });
  });
});
