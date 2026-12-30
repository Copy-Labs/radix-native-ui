import React from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import {
  AlertDialog,
  BottomSheet,
  Dialog,
  FloatingTabBar,
  Popover,
  Select,
  Sidebar,
  SurfaceBackdrop,
  Text,
  ThemeProvider,
  resolveSurfaceMaterial,
  type BlurViewAdapterProps,
  type GlassViewAdapterProps,
} from '../index';

const MockBlurView: React.FC<BlurViewAdapterProps> = (props) => (
  <View testID="mock-blur-view" accessibilityHint={String(props.tint ?? '')} style={props.style} />
);

const MockGlassView: React.FC<GlassViewAdapterProps> = (props) => (
  <View
    testID="mock-glass-view"
    accessibilityHint={`${props.glassEffectStyle ?? ''}:${props.isInteractive ? 'interactive' : 'static'}`}
    style={props.style}
  />
);

describe('Opt-in Native GPU Blur & iOS 26 Liquid Glass surfaces', () => {
  describe('resolveSurfaceMaterial pure matrix', () => {
    it('defaults to solid when panelBackground is solid and no per-component override is set', () => {
      expect(
        resolveSurfaceMaterial({
          panelBackground: 'solid',
          surfaces: { blurComponent: MockBlurView, glassComponent: MockGlassView },
          platform: 'ios',
          reducedTransparency: false,
        })
      ).toBe('solid');
    });

    it('prefers glass on iOS when panelBackground is translucent and glassComponent is available', () => {
      expect(
        resolveSurfaceMaterial({
          panelBackground: 'translucent',
          surfaces: {
            blurComponent: MockBlurView,
            glassComponent: MockGlassView,
            isGlassAvailable: () => true,
          },
          platform: 'ios',
          reducedTransparency: false,
        })
      ).toBe('glass');
    });

    it('degrades glass -> blur on iOS when isGlassAvailable returns false, and on Android when blurComponent is provided', () => {
      expect(
        resolveSurfaceMaterial({
          panelBackground: 'translucent',
          surfaces: {
            blurComponent: MockBlurView,
            glassComponent: MockGlassView,
            isGlassAvailable: () => false,
          },
          platform: 'ios',
          reducedTransparency: false,
        })
      ).toBe('blur');

      expect(
        resolveSurfaceMaterial({
          panelBackground: 'translucent',
          surfaces: { blurComponent: MockBlurView, glassComponent: MockGlassView },
          platform: 'android',
          reducedTransparency: false,
        })
      ).toBe('blur');
    });

    it('degrades cleanly to solid when no native adapter is installed on iOS/Android, but enables blur on web', () => {
      expect(
        resolveSurfaceMaterial({
          panelBackground: 'translucent',
          platform: 'ios',
          reducedTransparency: false,
        })
      ).toBe('solid');

      expect(
        resolveSurfaceMaterial({
          panelBackground: 'translucent',
          platform: 'web',
          reducedTransparency: false,
        })
      ).toBe('blur');
    });

    it('forces solid whenever OS Reduce Transparency is enabled', () => {
      expect(
        resolveSurfaceMaterial({
          material: 'glass',
          panelBackground: 'translucent',
          surfaces: { blurComponent: MockBlurView, glassComponent: MockGlassView },
          platform: 'ios',
          reducedTransparency: true,
        })
      ).toBe('solid');
    });
  });

  describe('ThemeProvider surfaces integration across elevated components', () => {
    it('renders GlassView on iOS across FloatingTabBar, BottomSheet, Sidebar, and Dialog when opted in', () => {
      const origOS = Platform.OS;
      Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
      try {
        const { getAllByTestId } = render(
          <ThemeProvider
            panelBackground="translucent"
            surfaces={{
              blurComponent: MockBlurView,
              glassComponent: MockGlassView,
              isGlassAvailable: true,
            }}
          >
            <FloatingTabBar.Root value="home" onValueChange={() => {}}>
              <FloatingTabBar.Item value="home" label="Home" icon={<View />} />
            </FloatingTabBar.Root>
            <BottomSheet.Root open>
              <BottomSheet.Portal>
                <BottomSheet.Overlay />
                <BottomSheet.Content>
                  <Text>Sheet</Text>
                </BottomSheet.Content>
              </BottomSheet.Portal>
            </BottomSheet.Root>
            <Sidebar.Root open>
              <Sidebar.Portal>
                <Sidebar.Overlay />
                <Sidebar.Content>
                  <Text>Drawer</Text>
                </Sidebar.Content>
              </Sidebar.Portal>
            </Sidebar.Root>
            <Dialog.Root open>
              <Dialog.Portal>
                <Dialog.Overlay />
                <Dialog.Content>
                  <Text>Dialog</Text>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </ThemeProvider>
        );

        const glassLayers = getAllByTestId('mock-glass-view');
        expect(glassLayers.length).toBe(4);
        // FloatingTabBar enables interactive Liquid Glass shimmer without a backing BlurView
        expect(glassLayers[0].props.accessibilityHint).toBe('regular:interactive');
        // Content-bearing modal overlays (BottomSheet, Sidebar, Dialog) pair GlassView with a
        // backing BlurView so underlying window text stays frosted across iOS Modal boundaries.
        expect(getAllByTestId('mock-blur-view').length).toBe(3);
      } finally {
        Object.defineProperty(Platform, 'OS', { value: origOS, configurable: true });
      }
    });

    it('honors per-component material overrides (blur / solid) and degrades when Reduce Transparency is on', async () => {
      const origOS = Platform.OS;
      Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
      try {
        const { getByTestId, queryByTestId } = render(
          <ThemeProvider
            panelBackground="translucent"
            surfaces={{
              blurComponent: MockBlurView,
              glassComponent: MockGlassView,
              isGlassAvailable: true,
            }}
          >
            <Select.Root open value="ngn">
              <Select.Trigger />
              <Select.Portal>
                <Select.Overlay />
                <Select.Content material="blur">
                  <Select.Item value="ngn">NGN</Select.Item>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
            <Popover.Root open>
              <Popover.Trigger>
                <View />
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Overlay />
                <Popover.Content material="solid">
                  <Text>Solid Popover</Text>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </ThemeProvider>
        );

        expect(getByTestId('mock-blur-view')).toBeTruthy();
        expect(queryByTestId('mock-glass-view')).toBeNull();

        // Reduce Transparency forces solid fallback
        const spy = jest
          .spyOn(AccessibilityInfo, 'isReduceTransparencyEnabled')
          .mockResolvedValue(true);
        const rtRender = render(
          <ThemeProvider
            panelBackground="translucent"
            surfaces={{ blurComponent: MockBlurView, glassComponent: MockGlassView }}
          >
            <SurfaceBackdrop borderRadius={16} />
          </ThemeProvider>
        );
        await waitFor(() => {
          expect(rtRender.queryByTestId('mock-glass-view')).toBeNull();
          expect(rtRender.queryByTestId('mock-blur-view')).toBeNull();
        });
        spy.mockRestore();
      } finally {
        Object.defineProperty(Platform, 'OS', { value: origOS, configurable: true });
      }
    });

    it('invokes AlertDialog.Cancel onPress and supports Dialog.Footer & AlertDialog.Footer', () => {
      const onCancel = jest.fn();
      const onOpenChange = jest.fn();

      const { getByText } = render(
        <ThemeProvider>
          <AlertDialog.Root open onOpenChange={onOpenChange}>
            <AlertDialog.Portal>
              <AlertDialog.Overlay />
              <AlertDialog.Content>
                <AlertDialog.Title>Delete?</AlertDialog.Title>
                <AlertDialog.Footer>
                  <AlertDialog.Cancel onPress={onCancel}>Keep It</AlertDialog.Cancel>
                  <AlertDialog.Action color="red">Delete</AlertDialog.Action>
                </AlertDialog.Footer>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog.Root>
          <Dialog.Root open>
            <Dialog.Portal>
              <Dialog.Overlay />
              <Dialog.Content>
                <Dialog.Title>Rename</Dialog.Title>
                <Dialog.Footer>
                  <Dialog.Close>Dismiss</Dialog.Close>
                  <Dialog.Action>Save</Dialog.Action>
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </ThemeProvider>
      );

      fireEvent.press(getByText('Keep It'));
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(getByText('Dismiss')).toBeTruthy();
      expect(getByText('Save')).toBeTruthy();
    });
  });
});
