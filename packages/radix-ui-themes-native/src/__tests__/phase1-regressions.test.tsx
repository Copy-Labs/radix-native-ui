import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import {
  ThemeProvider,
  createTheme,
  getAccentScale,
  getAccentAlphaScale,
  radii,
  typography,
  getDisabledColors,
  getHoverColors,
  getActiveColors,
  getContrast,
  getAccentAlpha,
  Text,
  Heading,
  Link,
  Box,
  Flex,
  Button,
  Badge,
  Card,
  DataList,
  Slot,
  PortalProvider,
  ManagedPortal,
} from '../index';
import { AlertDialog as SimpleAlertDialog } from '../components/overlays/AlertDialog';

describe('Phase 1 theme & color-helper regressions', () => {
  it('getAccentScale and getAccentAlphaScale include red', () => {
    expect(getAccentScale('red')).not.toBeNull();
    expect(getAccentAlphaScale('red')).not.toBeNull();
  });

  it('radii export matches RadiusScale with full === 9999', () => {
    expect(radii.none).toBe(0);
    expect(radii.medium).toBe(8);
    expect(radii.full).toBe(9999);
    expect(radii.thumb).toBe(9999);
  });

  it('typography.fontWeights provides all declared weight keys', () => {
    expect(typography.fontWeights.thin).toBe('200');
    expect(typography.fontWeights.semibold).toBe('600');
    expect(typography.fontWeights.extrabold).toBe('800');
    expect(typography.fontWeights.black).toBe('900');
  });

  it('color helpers route alpha and contrast properly in dark mode', () => {
    const theme = createTheme({ accentColor: 'indigo' });

    expect(getAccentAlpha(theme, 'dark')).toBe(theme.colors.indigo.alpha.dark);
    expect(getDisabledColors(theme, 'dark')).toEqual({
      backgroundColor: theme.colors.gray.alpha.dark['3'],
      textColor: theme.colors.gray.alpha.dark['8'],
    });
    expect(getHoverColors(theme, 'dark', 'soft')?.backgroundColor).toBe(
      theme.colors.indigo.alpha.dark['4']
    );
    expect(getActiveColors(theme, 'dark', 'soft')?.backgroundColor).toBe(
      theme.colors.indigo.alpha.dark['5']
    );
    // Dark solid indigo should get light contrast text, not dark #18181b
    expect(getContrast(theme, 'indigo', 'dark')).not.toBe('#18181b');
  });
});

describe('Phase 1 component runtime & dark-mode regressions', () => {
  it('Text resolves Radix color tokens in dark mode and honors lineHeight/letterSpacing/truncate', () => {
    const theme = createTheme();
    const { getByText } = render(
      <ThemeProvider appearance="dark">
        <Text color="blue" lineHeight={30} letterSpacing={1.5} truncate>
          Dark mode blue
        </Text>
      </ThemeProvider>
    );

    const node = getByText('Dark mode blue');
    expect(node.props.numberOfLines).toBe(1);
    const flatStyle = Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean));
    expect(flatStyle.color).toBe(theme.colors.blue.dark[11]);
    expect(flatStyle.lineHeight).toBe(30);
    expect(flatStyle.letterSpacing).toBe(1.5);
  });

  it('Heading resolves Radix tokens in dark mode and sets accessibilityRole="header"', () => {
    const theme = createTheme();
    const { getByRole } = render(
      <ThemeProvider appearance="dark">
        <Heading color="crimson" truncate>
          Section Title
        </Heading>
      </ThemeProvider>
    );

    const heading = getByRole('header');
    expect(heading.props.numberOfLines).toBe(1);
    const flatStyle = Object.assign({}, ...[heading.props.style].flat(Infinity).filter(Boolean));
    expect(flatStyle.color).toBe(theme.colors.crimson.dark[11]);
  });

  it('Link wraps string children in Text and opens href via Linking.openURL', () => {
    const openURLSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
    const { getByRole, getByText } = render(
      <ThemeProvider>
        <Link href="https://example.com">Visit docs</Link>
      </ThemeProvider>
    );

    expect(getByText('Visit docs')).toBeTruthy();
    fireEvent.press(getByRole('link'));
    expect(openURLSpy).toHaveBeenCalledWith('https://example.com');
    openURLSpy.mockRestore();
  });

  it('Box and Flex apply backgroundColor when provided and Flex honors flexShrink={0}', () => {
    const { getByTestId } = render(
      <ThemeProvider>
        <Box testID="box-bg" backgroundColor="#123456" />
        <Flex testID="flex-bg" backgroundColor="#654321" flexShrink={0} />
      </ThemeProvider>
    );

    const boxStyle = Object.assign({}, ...[getByTestId('box-bg').props.style].flat(Infinity).filter(Boolean));
    const flexStyle = Object.assign({}, ...[getByTestId('flex-bg').props.style].flat(Infinity).filter(Boolean));
    expect(boxStyle.backgroundColor).toBe('#123456');
    expect(flexStyle.backgroundColor).toBe('#654321');
    expect(flexStyle.flexShrink).toBe(0);
  });

  it('Button preserves arbitrary element children and disables interaction while loading', () => {
    const onPress = jest.fn();
    const { getByText, getByRole } = render(
      <ThemeProvider>
        <Button onPress={onPress}>
          <Badge>New</Badge>
          Save
        </Button>
      </ThemeProvider>
    );
    expect(getByText('New')).toBeTruthy();
    expect(getByText('Save')).toBeTruthy();

    const loadingRender = render(
      <ThemeProvider>
        <Button loading onPress={onPress}>
          Saving
        </Button>
      </ThemeProvider>
    );
    const btn = loadingRender.getByRole('button');
    expect(btn.props.accessibilityState).toEqual({ disabled: true, busy: true });
    fireEvent.press(btn);
    expect(onPress).not.toHaveBeenCalled();
    expect(getByRole('button')).toBeTruthy();
  });

  it('Card inherits theme.radius when radius prop is omitted', () => {
    const { getByTestId } = render(
      <ThemeProvider radius="none">
        <Card testID="card-none">
          <Text>Flat</Text>
        </Card>
      </ThemeProvider>
    );
    const style = Object.assign({}, ...[getByTestId('card-none').props.style].flat(Infinity).filter(Boolean));
    expect(style.borderRadius).toBe(0);
  });

  it('DataList.Item maps start/end to flex-start/flex-end for Yoga', () => {
    const { toJSON } = render(
      <ThemeProvider>
        <DataList.Root orientation="horizontal">
          <DataList.Item align="end">
            <DataList.Label>Key</DataList.Label>
            <DataList.Value>Val</DataList.Value>
          </DataList.Item>
        </DataList.Root>
      </ThemeProvider>
    );
    const serialized = JSON.stringify(toJSON());
    expect(serialized).toContain('"alignItems":"flex-end"');
    expect(serialized).not.toContain('"alignItems":"end"');
  });

  it('Slot composes both child and slot event handlers', () => {
    const calls: string[] = [];
    const { getByTestId } = render(
      <Slot onPress={() => calls.push('slot')}>
        <Pressable testID="slot-child" onPress={() => calls.push('child')}>
          <View />
        </Pressable>
      </Slot>
    );
    fireEvent.press(getByTestId('slot-child'));
    expect(calls).toEqual(['child', 'slot']);
  });

  it('PortalProvider + ManagedPortal mounts cleanly without an infinite loop', () => {
    const { getByText } = render(
      <ThemeProvider>
        <PortalProvider>
          <ManagedPortal name="demo" visible>
            <Text>Portal Content</Text>
          </ManagedPortal>
        </PortalProvider>
      </ThemeProvider>
    );
    expect(getByText('Portal Content')).toBeTruthy();
  });

  it('AlertDialog maps primary and destructive action colors without crashing', () => {
    const onAction = jest.fn();
    const { getByText } = render(
      <ThemeProvider>
        <SimpleAlertDialog
          open
          title="Delete item?"
          description="Cannot be undone."
          action={{ label: 'Delete', color: 'destructive', onPress: onAction }}
        />
      </ThemeProvider>
    );
    expect(getByText('Delete item?')).toBeTruthy();
    expect(getByText('Delete')).toBeTruthy();
  });
});
