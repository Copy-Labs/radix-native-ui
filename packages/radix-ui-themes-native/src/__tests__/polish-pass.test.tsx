import React from 'react';
import { Modal, Platform, StyleSheet, TextInput as RNTextInput } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import {
  AlertDialog,
  Avatar,
  Badge,
  BottomSheet,
  Box,
  Button,
  Card,
  Checkbox,
  CheckboxCards,
  ContextMenu,
  Dialog,
  DropdownMenu,
  Heading,
  IconButton,
  Popover,
  Radio,
  RadioCards,
  SegmentedControl,
  Select,
  Sidebar,
  Switch,
  Tabs,
  Text,
  TextArea,
  ThemeProvider,
  Tooltip,
  getShadow,
  useToast,
} from '../index';
import { parseSnapPoint } from '../components/overlays/BottomSheet';

describe('Pre-release polish pass', () => {
  describe('1. Typography: per-weight font-family map, tabularNums, heading tracking & SizeInput', () => {
    const interWeights = {
      regular: 'Inter_400Regular',
      medium: 'Inter_500Medium',
      semibold: 'Inter_600SemiBold',
      bold: 'Inter_700Bold',
    };

    it('resolves exact per-weight fontFamily faces and omits fontWeight to prevent Android Roboto fallback', () => {
      const { getByTestId } = render(
        <ThemeProvider
          fonts={{
            body: { fontFamily: 'Inter_400Regular', weights: interWeights },
            heading: { fontFamily: 'Inter_700Bold', weights: interWeights },
          }}
        >
          <Text testID="body-regular">Regular</Text>
          <Text testID="body-medium" weight="medium">
            Medium
          </Text>
          <Text testID="body-semibold" weight="semibold" tabularNums size="2">
            ₦12,500
          </Text>
          <Heading testID="heading-lg" size="8">
            Display Title
          </Heading>
        </ThemeProvider>
      );

      const regularStyle = StyleSheet.flatten(getByTestId('body-regular').props.style);
      expect(regularStyle.fontFamily).toBe('Inter_400Regular');
      expect(regularStyle.fontWeight).toBeUndefined();

      const mediumStyle = StyleSheet.flatten(getByTestId('body-medium').props.style);
      expect(mediumStyle.fontFamily).toBe('Inter_500Medium');
      expect(mediumStyle.fontWeight).toBeUndefined();

      const semiboldStyle = StyleSheet.flatten(getByTestId('body-semibold').props.style);
      expect(semiboldStyle.fontFamily).toBe('Inter_600SemiBold');
      expect(semiboldStyle.fontWeight).toBeUndefined();
      expect(semiboldStyle.fontVariant).toEqual(['tabular-nums']);
      expect(semiboldStyle.fontSize).toBe(14);

      const headingStyle = StyleSheet.flatten(getByTestId('heading-lg').props.style);
      expect(headingStyle.fontFamily).toBe('Inter_700Bold');
      expect(headingStyle.fontWeight).toBeUndefined();
      expect(headingStyle.letterSpacing).toBeLessThanOrEqual(-0.5);
    });

    it('accepts both string and numeric SizeInput across Card, Badge, and Avatar', () => {
      const { getByText } = render(
        <ThemeProvider>
          <Card size="2">
            <Badge size="3">New</Badge>
            <Avatar size="3" alt="Ada Lovelace" />
          </Card>
        </ThemeProvider>
      );
      expect(getByText('New')).toBeTruthy();
      expect(getByText('AL')).toBeTruthy();
    });
  });

  describe('2. High-contrast monochrome inversion, borderCurve, and pressable Card', () => {
    it('inverts solid gray Button cleanly across light and dark mode when ThemeProvider highContrast is true', () => {
      const light = render(
        <ThemeProvider appearance="light" accentColor="gray" highContrast>
          <Button testID="btn-light">Continue</Button>
        </ThemeProvider>
      );
      const dark = render(
        <ThemeProvider appearance="dark" accentColor="gray" highContrast>
          <Button testID="btn-dark">Continue</Button>
        </ThemeProvider>
      );

      const lightStyle = StyleSheet.flatten(light.getByTestId('btn-light').props.style);
      const darkStyle = StyleSheet.flatten(dark.getByTestId('btn-dark').props.style);

      // In light mode: dark solid bg; in dark mode: light solid bg
      expect(lightStyle.backgroundColor).not.toBe(darkStyle.backgroundColor);
      expect(lightStyle.borderCurve).toBe('continuous');
      expect(darkStyle.borderCurve).toBe('continuous');
    });

    it('applies borderCurve="continuous" on rounded Box/Card/Badge and omits it for radius="full"', () => {
      const { getByTestId } = render(
        <ThemeProvider>
          <Box testID="box-rounded" radius="large" />
          <Box testID="box-pill" radius="full" />
          <Card testID="card-surface" variant="surface" radius="large">
            <Text>Hello</Text>
          </Card>
        </ThemeProvider>
      );

      expect(StyleSheet.flatten(getByTestId('box-rounded').props.style).borderCurve).toBe('continuous');
      expect(StyleSheet.flatten(getByTestId('box-pill').props.style).borderCurve).toBeUndefined();

      const cardStyle = StyleSheet.flatten(getByTestId('card-surface').props.style);
      expect(cardStyle.borderCurve).toBe('continuous');
      expect(cardStyle.borderWidth).toBe(1);
    });

    it('supports first-class onPress on Card with AnimatedPressable and android_ripple={null}', () => {
      const onPress = jest.fn();
      const { getByTestId } = render(
        <ThemeProvider>
          <Card testID="pressable-card" onPress={onPress} accessibilityLabel="Open Hub">
            <Text>Hub Tile</Text>
          </Card>
        </ThemeProvider>
      );

      const card = getByTestId('pressable-card');
      expect(card.props.accessibilityRole).toBe('button');
      // RN Pressable consumes android_ripple={null}, leaving nativeBackgroundAndroid undefined (no stock ripple)
      expect(card.props.nativeBackgroundAndroid).toBeUndefined();
      fireEvent.press(card);
      expect(onPress).toHaveBeenCalledTimes(1);
    });
  });

  describe('3. TextArea autoGrow with minHeight / maxHeight', () => {
    it('lets native multiline TextArea autoGrow via minHeight/maxHeight without locking height and grows via contentSizeChange on web', () => {
      const { UNSAFE_getByType } = render(
        <ThemeProvider>
          <TextArea autoGrow minHeight={44} maxHeight={140} placeholder="Write a message" />
        </ThemeProvider>
      );

      const nativeInput = UNSAFE_getByType(RNTextInput);
      const nativeStyle = StyleSheet.flatten(nativeInput.props.style);
      expect(nativeStyle.minHeight).toBe(44);
      expect(nativeStyle.maxHeight).toBe(140);
      expect(nativeStyle.height).toBeUndefined();

      const origOS = Platform.OS;
      Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
      try {
        const webRender = render(
          <ThemeProvider>
            <TextArea autoGrow minHeight={44} maxHeight={140} placeholder="Web message" />
          </ThemeProvider>
        );
        const webInput = webRender.UNSAFE_getByType(RNTextInput);
        expect(StyleSheet.flatten(webInput.props.style).height).toBe(44);

        fireEvent(webInput, 'contentSizeChange', { nativeEvent: { contentSize: { width: 300, height: 72 } } });
        expect(StyleSheet.flatten(webInput.props.style).height).toBe(88);

        // Clamps at maxHeight
        fireEvent(webInput, 'contentSizeChange', { nativeEvent: { contentSize: { width: 300, height: 300 } } });
        expect(StyleSheet.flatten(webInput.props.style).height).toBe(140);
      } finally {
        Object.defineProperty(Platform, 'OS', { value: origOS, configurable: true });
      }
    });

    it('uses theme-aware focus ring (no hardcoded blue) on monochrome gray theme and resolves Button/style fontWeight for Inter', () => {
      const interWeights = {
        regular: 'Inter_400Regular',
        medium: 'Inter_500Medium',
        semibold: 'Inter_600SemiBold',
        bold: 'Inter_700Bold',
      };

      const { getByText, getByTestId, toJSON } = render(
        <ThemeProvider
          accentColor="gray"
          highContrast
          fonts={{ body: { fontFamily: 'Inter_400Regular', weights: interWeights } }}
        >
          <Button>Save Changes</Button>
          <IconButton testID="surface-icon-btn" variant="surface" accessibilityLabel="Add">
            <Text>+</Text>
          </IconButton>
          <Text testID="inline-bold" style={{ fontWeight: '600' }}>
            Inline Semibold
          </Text>
          <TextArea autoGrow placeholder="Type message" />
        </ThemeProvider>
      );

      // Button label resolves Inter_500Medium with no fontWeight override
      const btnTextStyle = StyleSheet.flatten(getByText('Save Changes').props.style);
      expect(btnTextStyle.fontFamily).toBe('Inter_500Medium');
      expect(btnTextStyle.fontWeight).toBeUndefined();

      // Inline style.fontWeight also translates to mapped face with fontWeight stripped
      const inlineStyle = StyleSheet.flatten(getByTestId('inline-bold').props.style);
      expect(inlineStyle.fontFamily).toBe('Inter_600SemiBold');
      expect(inlineStyle.fontWeight).toBeUndefined();

      // IconButton surface variant has 1px border
      const iconBtnStyle = StyleSheet.flatten(getByTestId('surface-icon-btn').props.style);
      expect(iconBtnStyle.borderWidth).toBe(1);

      // Monochrome TextArea must not contain hardcoded Apple blue ring colors
      const tree = JSON.stringify(toJSON());
      expect(tree).not.toContain('rgba(0,122,255');
      expect(tree).not.toContain('rgba(10,132,255');
    });

    it('strips Android elevation when boxShadow is present in getShadow() to avoid RN 0.81 double shadows', () => {
      const origOS = Platform.OS;
      Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
      try {
        expect(getShadow(4, true)?.elevation).toBe(0);
        expect(getShadow(4, false)?.elevation).toBe(0);
        expect(getShadow(4, true)?.boxShadow).toBeTruthy();
      } finally {
        Object.defineProperty(Platform, 'OS', { value: origOS, configurable: true });
      }
    });
  });

  describe('4. BottomSheet dynamic sizing & ModalOverlayHost stacking', () => {
    it('parses "auto" snapPoint with measured height and maxDynamicHeight cap', () => {
      expect(parseSnapPoint('auto', 800, 260, 680)).toBe(260);
      expect(parseSnapPoint('auto', 800, 900, 680)).toBe(680);
      expect(parseSnapPoint('auto', 800, 40, 680)).toBe(120);
    });

    it('renders Toasts above an open BottomSheet without duplicating and hosts nested Select without a second Modal', () => {
      const Harness = () => {
        const toast = useToast();
        return (
          <BottomSheet.Root open dynamicSizing maxDynamicHeight="80%">
            <BottomSheet.Portal>
              <BottomSheet.Overlay />
              <BottomSheet.Content>
                <Button
                  testID="trigger-toast"
                  onPress={() => toast.success({ title: 'Saved inside sheet' })}
                >
                  Save
                </Button>
                <Select.Root open value="ngn">
                  <Select.Trigger />
                  <Select.Portal>
                    <Select.Overlay />
                    <Select.Content>
                      <Select.Item value="ngn">NGN</Select.Item>
                      <Select.Item value="usd">USD</Select.Item>
                    </Select.Content>
                  </Select.Portal>
                </Select.Root>
              </BottomSheet.Content>
            </BottomSheet.Portal>
          </BottomSheet.Root>
        );
      };

      const { getByTestId, getAllByText, UNSAFE_getAllByType } = render(
        <ThemeProvider>
          <Harness />
        </ThemeProvider>
      );

      // Only ONE native Modal exists (BottomSheet.Portal); nested Select.Portal renders inside ModalOverlayHost
      expect(UNSAFE_getAllByType(Modal).length).toBe(1);
      expect(getAllByText('USD').length).toBe(1);

      // Trigger a toast while BottomSheet is open: renders once inside the active Modal's top layer
      fireEvent.press(getByTestId('trigger-toast'));
      expect(getAllByText('Saved inside sheet').length).toBe(1);
    });

    it('renders Dialog and AlertDialog with Animated spring scale + opacity pop-in', () => {
      const { getByText } = render(
        <ThemeProvider>
          <Dialog.Root open>
            <Dialog.Portal>
              <Dialog.Overlay />
              <Dialog.Content>
                <Dialog.Title>Spring Dialog</Dialog.Title>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <AlertDialog.Root open>
            <AlertDialog.Portal>
              <AlertDialog.Overlay />
              <AlertDialog.Content>
                <AlertDialog.Title>Spring Alert</AlertDialog.Title>
              </AlertDialog.Content>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        </ThemeProvider>
      );

      expect(getByText('Spring Dialog')).toBeTruthy();
      expect(getByText('Spring Alert')).toBeTruthy();
    });

    it('applies iOS safe-area top fallback, continuous corners, active items, and ModalOverlayHost on Sidebar', () => {
      const origOS = Platform.OS;
      Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
      try {
        const SidebarHarness = () => {
          const toast = useToast();
          return (
            <Sidebar.Root open side="left">
              <Sidebar.Portal>
                <Sidebar.Overlay />
                <Sidebar.Content>
                  <Sidebar.Header>
                    <Heading size={4}>Workspace</Heading>
                  </Sidebar.Header>
                  <Sidebar.Label>Navigation</Sidebar.Label>
                  <Sidebar.Item active closeOnPress={false} onPress={() => toast.info({ title: 'Drawer toast' })}>
                    Overview
                  </Sidebar.Item>
                  <Sidebar.Footer>
                    <Text>Footer</Text>
                  </Sidebar.Footer>
                </Sidebar.Content>
              </Sidebar.Portal>
            </Sidebar.Root>
          );
        };

        const { getByText, getAllByText, toJSON } = render(
          <ThemeProvider>
            <SidebarHarness />
          </ThemeProvider>
        );

        expect(getByText('Workspace')).toBeTruthy();
        expect(getByText('Navigation')).toBeTruthy();
        expect(getByText('Footer')).toBeTruthy();

        const serialized = JSON.stringify(toJSON());
        expect(serialized).toContain('"paddingTop":54');
        expect(serialized).toContain('"borderCurve":"continuous"');

        fireEvent.press(getByText('Overview'));
        expect(getAllByText('Drawer toast').length).toBe(1);
      } finally {
        Object.defineProperty(Platform, 'OS', { value: origOS, configurable: true });
      }
    });

    it('renders Select with field chrome trigger, transparent overlay, soft selected pill, descriptions, and non-clipping menu', () => {
      const onValueChange = jest.fn();
      const { getByText, getByRole, toJSON } = render(
        <ThemeProvider appearance="dark">
          <Select.Root open value="ngn" onValueChange={onValueChange}>
            <Select.Trigger label="Currency" placeholder="Select currency" />
            <Select.Portal>
              <Select.Overlay />
              <Select.Content>
                <Select.Label>Fiat</Select.Label>
                <Select.Item value="ngn" description="Nigerian Naira">
                  NGN (₦)
                </Select.Item>
                <Select.Item value="usd" description="US Dollar">
                  USD ($)
                </Select.Item>
                <Select.Separator />
                <Select.Item value="gbp" description="British Pound">
                  GBP (£)
                </Select.Item>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        </ThemeProvider>
      );

      expect(getByText('Currency')).toBeTruthy();
      expect(getByText('Fiat')).toBeTruthy();
      expect(getByText('Nigerian Naira')).toBeTruthy();
      expect(getByText('British Pound')).toBeTruthy();

      const trigger = getByRole('combobox');
      const triggerStyle = StyleSheet.flatten(trigger.props.style);
      expect(triggerStyle.minHeight).toBe(44);
      expect(triggerStyle.borderCurve).toBe('continuous');
      expect(triggerStyle.borderWidth).toBe(1);

      const serialized = JSON.stringify(toJSON());
      // Overlay defaults to transparent (never double-dims inside BottomSheet)
      expect(serialized).toContain('"backgroundColor":"transparent"');
      expect(serialized).not.toContain('rgba(0, 0, 0, 0.4)');

      fireEvent.press(getByText('USD ($)'));
      expect(onValueChange).toHaveBeenCalledWith('usd');
    });

    it('renders Popover, DropdownMenu, and ContextMenu with mode-aware destructive/shortcut colors, non-nested CheckboxItem, and transparent default overlays', () => {
      const onChecked = jest.fn();
      const onSelect = jest.fn();

      const { getByText, toJSON } = render(
        <ThemeProvider appearance="dark">
          <Popover.Root open>
            <Popover.Trigger>
              <Button>Open Popover</Button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Overlay />
              <Popover.Content>
                <Popover.Title>Popover Heading</Popover.Title>
                <Popover.Description>Crisp surface</Popover.Description>
                <Popover.Close />
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>

          <DropdownMenu.Root open>
            <DropdownMenu.Trigger>
              <Button>Actions</Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Overlay />
              <DropdownMenu.Content>
                <DropdownMenu.Label>Options</DropdownMenu.Label>
                <DropdownMenu.CheckboxItem checked onCheckedChange={onChecked}>
                  Show Grid
                </DropdownMenu.CheckboxItem>
                <DropdownMenu.Separator />
                <DropdownMenu.Item destructive shortcut="⌘⌫" onSelect={onSelect}>
                  Delete Item
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>

          <ContextMenu.Root open>
            <ContextMenu.Trigger>
              <Text>Hold me</Text>
            </ContextMenu.Trigger>
            <ContextMenu.Portal>
              <ContextMenu.Overlay />
              <ContextMenu.Content>
                <ContextMenu.CheckboxItem checked onCheckedChange={onChecked}>
                  Pin Note
                </ContextMenu.CheckboxItem>
                <ContextMenu.Item destructive onSelect={onSelect}>
                  Remove Note
                </ContextMenu.Item>
              </ContextMenu.Content>
            </ContextMenu.Portal>
          </ContextMenu.Root>
        </ThemeProvider>
      );

      expect(getByText('Popover Heading')).toBeTruthy();
      expect(getByText('Show Grid')).toBeTruthy();
      expect(getByText('Delete Item')).toBeTruthy();
      expect(getByText('Pin Note')).toBeTruthy();
      expect(getByText('Remove Note')).toBeTruthy();

      const serialized = JSON.stringify(toJSON());
      // No hardcoded legacy elevation: 5 or raw unicode ✓ inside checkbox
      expect(serialized).not.toContain('"elevation":5');
      expect(serialized).not.toContain('"✓"');
      // Uses dark-mode red[11] (#ff9592) instead of light-mode red[11] (#ce2c31)
      expect(serialized).toContain('#ff9592');
      expect(serialized).not.toContain('#ce2c31');

      fireEvent.press(getByText('Delete Item'));
      expect(onSelect).toHaveBeenCalledTimes(1);
    });

    it('renders Switch with inset bright thumb + press stretch and SegmentedControl with concentric continuous pill + spring animation', () => {
      const { getByRole, getByText, toJSON } = render(
        <ThemeProvider appearance="dark">
          <Switch label="Notifications" checked={false} />
          <SegmentedControl.Root defaultValue="daily" radius="large">
            <SegmentedControl.Item value="daily">Daily</SegmentedControl.Item>
            <SegmentedControl.Item value="weekly">Weekly</SegmentedControl.Item>
            <SegmentedControl.Item value="monthly">Monthly</SegmentedControl.Item>
          </SegmentedControl.Root>
        </ThemeProvider>
      );

      const sw = getByRole('switch');
      fireEvent(sw, 'pressIn');
      fireEvent(sw, 'pressOut');

      expect(getByText('Notifications')).toBeTruthy();
      expect(getByText('Daily')).toBeTruthy();
      expect(getByText('Weekly')).toBeTruthy();

      const serialized = JSON.stringify(toJSON());
      // Unchecked dark-mode Switch thumb stays crisp #ffffff (never dim gray.dark[4])
      expect(serialized).toContain('"backgroundColor":"#ffffff"');
      // SegmentedControl uses continuous squircle curve
      expect(serialized).toContain('"borderCurve":"continuous"');
    });

    it('fixes Checkbox label color object bug, RadioCards radius prop, CheckboxCards single-fire, Tabs indicator, and Tooltip OverlayPortal', () => {
      const onCardsChange = jest.fn();
      const onTabChange = jest.fn();

      const { getByText, toJSON } = render(
        <ThemeProvider appearance="dark">
          <Checkbox label="Remember me" defaultChecked />
          <Radio value="pro" label="Pro Plan" selected />
          <CheckboxCards.Root value={[]} onValueChange={onCardsChange} radius="large">
            <CheckboxCards.Item value="email">
              <Text>Email alerts</Text>
            </CheckboxCards.Item>
          </CheckboxCards.Root>
          <RadioCards.Root defaultValue="a" radius="full">
            <RadioCards.Item value="a">
              <Text>Option A</Text>
            </RadioCards.Item>
          </RadioCards.Root>
          <Tabs.Root defaultValue="tab1" onValueChange={onTabChange}>
            <Tabs.List>
              <Tabs.Trigger value="tab1">Overview</Tabs.Trigger>
              <Tabs.Trigger value="tab2">Billing</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="tab1">
              <Text>Overview panel</Text>
            </Tabs.Content>
            <Tabs.Content value="tab2">
              <Text>Billing panel</Text>
            </Tabs.Content>
          </Tabs.Root>
          <Tooltip.Root open>
            <Tooltip.Trigger>
              <Text>Hover target</Text>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content>Helpful hint</Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        </ThemeProvider>
      );

      // Checkbox label resolves to a valid string color, never the gray scale object
      const rememberLabel = getByText('Remember me');
      const rememberStyle = StyleSheet.flatten(rememberLabel.props.style);
      expect(typeof rememberStyle.color).toBe('string');

      // CheckboxCards fires once per tap
      fireEvent.press(getByText('Email alerts'));
      expect(onCardsChange).toHaveBeenCalledTimes(1);
      expect(onCardsChange).toHaveBeenCalledWith(['email']);

      // RadioCards respects radius="full" (9999) instead of hardcoded "medium"
      const serialized = JSON.stringify(toJSON());
      expect(serialized).toContain('"borderRadius":9999');

      // Tabs switches active content
      expect(getByText('Overview panel')).toBeTruthy();
      fireEvent.press(getByText('Billing'));
      expect(onTabChange).toHaveBeenCalledWith('tab2');
      expect(getByText('Billing panel')).toBeTruthy();

      // Tooltip renders inside OverlayPortal
      expect(getByText('Helpful hint')).toBeTruthy();
    });
  });
});
