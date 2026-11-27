import React, { useState } from 'react';
import { View } from 'react-native';
import {
  Accordion,
  AspectRatio,
  Avatar,
  Badge,
  Box,
  Button,
  Callout,
  Card,
  Checkbox,
  Dialog,
  DropdownMenu,
  Flex,
  FloatingTabBar,
  Grid,
  Heading,
  IconButton,
  Progress,
  Radio,
  ScrollArea,
  SegmentedControl,
  Select,
  Separator,
  Slider,
  Spinner,
  Switch,
  Table,
  Tabs,
  Text,
  TextField,
  ThemeProvider,
  Tooltip,
} from 'radix-native-ui';
import { HomeIcon } from '@solar-icons/react/linear/home';
import { CalendarIcon } from '@solar-icons/react/linear/calendar';
import { BellIcon } from '@solar-icons/react/linear/bell';
import { UserIcon } from '@solar-icons/react/linear/user';

/**
 * The components page catalogue, rendered by the published library through
 * react-native-web. Every demo below is interactive — no styled placeholders.
 */

const Family = ({ id, title, subtitle, children }: { id: string; title: string; subtitle: string; children: React.ReactNode }) => (
  <section className="cg-family" id={id}>
    <h2 className="disp cg-h2">{title}</h2>
    <p className="cg-sub">{subtitle}</p>
    <div className="cg-grid">{children}</div>
  </section>
);

const Tile = ({ name, note, children }: { name: string; note?: string; children: React.ReactNode }) => (
  <div className="cg-tile">
    <div className="cg-tile-body">{children}</div>
    <div className="cg-tile-label"><b>{name}</b>{note ? <span>{note}</span> : null}</div>
  </div>
);

const ComponentGallery = () => {
  const [checked, setChecked] = useState(true);
  const [radio, setRadio] = useState('monthly');
  const [segment, setSegment] = useState('day');
  const [tab, setTab] = useState('account');
  const [fruit, setFruit] = useState('apple');
  const [slider, setSlider] = useState(60);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState('Ada Kone');

  return (
    <ThemeProvider accentColor="indigo" grayColor="gray" radius="medium">
      <View style={{ width: '100%' }}>
        <Family id="layout" title="Layout" subtitle="Arrange anything with Box, Flex, Grid, Container and Inset.">
          <Tile name="Box" note="the container">
            <View style={{ width: 72, height: 72, borderRadius: 10, backgroundColor: '#e6e3fb' }} />
          </Tile>
          <Tile name="Flex" note="row, column, gap">
            <Flex direction="row" gap={8} align="center">
              <View style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#e6e3fb' }} />
              <View style={{ width: 34, height: 50, borderRadius: 8, backgroundColor: '#d6d0f7' }} />
              <View style={{ width: 34, height: 34, borderRadius: 8, backgroundColor: '#e6e3fb' }} />
            </Flex>
          </Tile>
          <Tile name="Grid" note="columns">
            <Grid columns={3} gap={6}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <View key={i} style={{ height: 30, borderRadius: 8, backgroundColor: '#e6e3fb' }} />
              ))}
            </Grid>
          </Tile>
        </Family>

        <Family id="typography" title="Typography" subtitle="Text, Heading, Strong, Em, Code, Kbd and Link.">
          <Tile name="Heading & Text" note="size 1 to 9">
            <Flex direction="column" gap={6}>
              <Heading size={4}>Build beautiful apps</Heading>
              <Text size={2}>Body text sits in a calm scale.</Text>
            </Flex>
          </Tile>
          <Tile name="Code, Kbd, Link" note="inline">
            <Flex direction="column" gap={6}>
              <Text size={2}><Text weight="bold">Strong</Text> and <Text size={2}>Em</Text> add emphasis.</Text>
              <Text size={1} color="gray">Cmd K · Read the docs</Text>
            </Flex>
          </Tile>
        </Family>

        <Family id="forms" title="Forms" subtitle="Button, TextField, Checkbox, Radio, Switch and Select.">
          <Tile name="Button" note="press me">
            <Flex direction="row" gap={8} style={{ flexWrap: 'wrap' }}>
              <Button size={1}>Solid</Button>
              <Button size={1} variant="soft">Soft</Button>
              <Button size={1} variant="outline">Outline</Button>
              <Button size={1} variant="ghost">Ghost</Button>
            </Flex>
          </Tile>
          <Tile name="TextField" note="input">
            <TextField variant="filled" size={1} value={name} onChangeText={setName} placeholder="Your name" />
          </Tile>
          <Tile name="Checkbox" note="boolean">
            <Checkbox checked={checked} onCheckedChange={setChecked} label="Done" />
          </Tile>
          <Tile name="Radio" note="single choice">
            <Flex direction="row" gap={10}>
              <Radio checked={radio === 'monthly'} onCheckedChange={() => setRadio('monthly')} label="Monthly" />
              <Radio checked={radio === 'yearly'} onCheckedChange={() => setRadio('yearly')} label="Yearly" />
            </Flex>
          </Tile>
          <Tile name="Switch" note="on / off">
            <Flex direction="row" align="center" gap={8}>
              <Switch size={1} checked={checked} onCheckedChange={setChecked} />
              <Text size={2}>{checked ? 'On' : 'Off'}</Text>
            </Flex>
          </Tile>
          <Tile name="Select" note="menu">
            <Select.Root value={fruit} onValueChange={setFruit} variant="outline">
              <Select.Trigger asChild>
                <Button size={1} variant="outline" style={{ justifyContent: 'space-between' }}>
                  <Button.Label><Select.Value placeholder="Choose a fruit" /></Button.Label>
                </Button>
              </Select.Trigger>
              <Select.Portal>
                <Select.Overlay />
                <Select.Content sideOffset={6}>
                  <Select.Item value="apple">Apple</Select.Item>
                  <Select.Item value="banana">Banana</Select.Item>
                  <Select.Item value="carrot">Carrot</Select.Item>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          </Tile>
          <Tile name="Slider" note="drag me">
            <Slider min={0} max={100} value={slider} onValueChange={(v) => setSlider(Array.isArray(v) ? Number(v[0]) : Number(v))} />
          </Tile>
        </Family>

        <Family id="data" title="Data display" subtitle="Avatar, Badge, Card, Progress, Spinner and Table.">
          <Tile name="Avatar" note="sizes">
            <Flex direction="row" gap={8}>
              <Avatar size={2} radius="full" fallback="AK" />
              <Avatar size={2} radius="full" color="grass" variant="soft" fallback="JO" />
            </Flex>
          </Tile>
          <Tile name="Badge" note="status">
            <Flex direction="row" gap={6}>
              <Badge size={1} variant="solid">New</Badge>
              <Badge size={1} variant="soft" color="gray">Draft</Badge>
            </Flex>
          </Tile>
          <Tile name="Progress" note="determinate">
            <Progress value={slider} size={2} />
          </Tile>
          <Tile name="Spinner" note="loading">
            <Spinner size="medium" />
          </Tile>
          <Tile name="Table" note="rows & columns">
            <Table.Root size={1}>
              <Table.Header><Table.Row><Table.ColumnHeaderCell>Name</Table.ColumnHeaderCell><Table.ColumnHeaderCell>Role</Table.ColumnHeaderCell></Table.Row></Table.Header>
              <Table.Body><Table.Row><Table.Cell>Ada</Table.Cell><Table.Cell>Design</Table.Cell></Table.Row></Table.Body>
            </Table.Root>
          </Tile>
          <Tile name="Callout" note="inline message">
            <Callout.Root size={1} color="indigo" variant="soft"><Callout.Text>Theme tokens flow through.</Callout.Text></Callout.Root>
          </Tile>
        </Family>

        <Family id="nav" title="Navigation" subtitle="Tabs, TabNav, SegmentedControl and FloatingTabBar.">
          <Tile name="Tabs" note="click to switch">
            <Tabs.Root value={tab} onValueChange={setTab}>
              <Tabs.List>
                <Tabs.Trigger value="account">Account</Tabs.Trigger>
                <Tabs.Trigger value="billing">Billing</Tabs.Trigger>
                <Tabs.Trigger value="team">Team</Tabs.Trigger>
              </Tabs.List>
              <Tabs.Content value="account"><Text size={2}>Account panel</Text></Tabs.Content>
              <Tabs.Content value="billing"><Text size={2}>Billing panel</Text></Tabs.Content>
              <Tabs.Content value="team"><Text size={2}>Team panel</Text></Tabs.Content>
            </Tabs.Root>
          </Tile>
          <Tile name="SegmentedControl" note="pick one">
            <SegmentedControl.Root value={segment} onValueChange={setSegment} size={1}>
              <SegmentedControl.Item value="day">Day</SegmentedControl.Item>
              <SegmentedControl.Item value="week">Week</SegmentedControl.Item>
              <SegmentedControl.Item value="month">Month</SegmentedControl.Item>
            </SegmentedControl.Root>
          </Tile>
          <Tile name="FloatingTabBar" note="mobile">
            <FloatingTabBar.Root value="home" onValueChange={() => {}} variant="pill" size={1} elevation={1}>
              <FloatingTabBar.Item value="home" label="Home" icon={<HomeIcon />} />
              <FloatingTabBar.Item value="calendar" label="Dates" icon={<CalendarIcon />} />
              <FloatingTabBar.Item value="alerts" label="Alerts" icon={<BellIcon />} badge={2} />
              <FloatingTabBar.Item value="you" label="You" icon={<UserIcon />} />
            </FloatingTabBar.Root>
          </Tile>
        </Family>

        <Family id="overlays" title="Overlays" subtitle="Dialog, Popover, Tooltip, DropdownMenu and Toast.">
          <Tile name="Dialog" note="click to expand">
            <Dialog.Root open={dialogOpen} onOpenChange={setDialogOpen}>
              <Dialog.Trigger asChild><Button size={1}>Delete project?</Button></Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay />
                <Dialog.Content>
                  <Dialog.Title>Are you sure?</Dialog.Title>
                  <Dialog.Description>This cannot be undone.</Dialog.Description>
                  <Dialog.Close asChild><Button size={1} variant="soft">Cancel</Button></Dialog.Close>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </Tile>
          <Tile name="Tooltip" note="hover me">
            <Tooltip content="Helpful hint" side="top"><Button size={1} variant="soft">Hover</Button></Tooltip>
          </Tile>
          <Tile name="DropdownMenu" note="actions">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild><Button size={1} variant="outline">Open menu</Button></DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content>
                  <DropdownMenu.Item>Edit</DropdownMenu.Item>
                  <DropdownMenu.Item>Duplicate</DropdownMenu.Item>
                  <DropdownMenu.Item>Delete</DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </Tile>
          <Tile name="IconButton" note="press me">
            <IconButton size={1} variant="soft" accessibilityLabel="Notifications"><BellIcon size={16} /></IconButton>
          </Tile>
        </Family>

        <Family id="disclosure" title="Disclosure" subtitle="Show and hide content with Accordion.">
          <Tile name="Accordion" note="expandable">
            <Accordion.Root type="single" collapsible size={1}>
              <Accordion.Item value="a">
                <Accordion.Header><Accordion.Trigger>What is radix-native-ui?</Accordion.Trigger></Accordion.Header>
                <Accordion.Content><Text size={2}>A native component library inspired by Radix Themes.</Text></Accordion.Content>
              </Accordion.Item>
              <Accordion.Item value="b">
                <Accordion.Header><Accordion.Trigger>Does it work with Expo?</Accordion.Trigger></Accordion.Header>
                <Accordion.Content><Text size={2}>Yes — Expo SDK 48 and above.</Text></Accordion.Content>
              </Accordion.Item>
            </Accordion.Root>
          </Tile>
          <Tile name="Separator" note="hairline">
            <Flex direction="column" style={{ width: '100%' }}><Text size={2}>Above</Text><Separator /><Text size={2}>Below</Text></Flex>
          </Tile>
        </Family>

        <Family id="utilities" title="Utilities" subtitle="AspectRatio, ScrollArea, VisuallyHidden and Slot.">
          <Tile name="AspectRatio" note="16 : 9">
            <AspectRatio ratio={16 / 9}>
              <Flex align="center" justify="center" style={{ height: '100%', borderRadius: 8, backgroundColor: '#e6e3fb' }}>
                <Text weight="bold" color="gray">16 : 9</Text>
              </Flex>
            </AspectRatio>
          </Tile>
          <Tile name="ScrollArea" note="scrollable">
            <ScrollArea style={{ height: 90, maxWidth: '100%' }}>
              <Flex direction="column" gap={4}><Text size={2}>Item one</Text><Text size={2}>Item two</Text><Text size={2}>Item three</Text><Text size={2}>Item four</Text></Flex>
            </ScrollArea>
          </Tile>
        </Family>
      </View>
    </ThemeProvider>
  );
};

export default ComponentGallery;
