import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import {
  AlertDialog,
  Badge,
  Box,
  Button,
  Card,
  ContextMenu,
  Dialog,
  DropdownMenu,
  Flex,
  Heading,
  IconButton,
  Popover,
  SegmentedControl,
  Select,
  Separator,
  Switch,
  Text,
  TextArea,
  TextField,
  ThemeProvider,
  useToast,
  type SurfaceConfig,
  type SurfaceMaterial,
} from 'radix-native-ui';
import {
  Accordion as ReanimatedAccordion,
  BottomSheet as ReanimatedBottomSheet,
  FloatingTabBar as ReanimatedFloatingTabBar,
  Sidebar as ReanimatedSidebar,
  Slider as ReanimatedSlider,
} from 'radix-native-ui/reanimated';
import { PageBody, PageContainer, PageHeader } from '@/components/PageSection';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function ReanimatedPolishShowcase() {
  const insets = useSafeAreaInsets();
  const toast = useToast();

  // Opt-in Surface Material state (v0.3.0: Solid / GPU Blur / iOS 26 Liquid Glass)
  const glassSupported = useMemo(() => {
    try {
      return isLiquidGlassAvailable();
    } catch {
      return false;
    }
  }, []);
  const [surfaceMode, setSurfaceMode] = useState<SurfaceMaterial>(
    glassSupported ? 'glass' : 'blur'
  );
  const surfaceConfig = useMemo<SurfaceConfig>(
    () => ({
      defaultMaterial: surfaceMode,
      blurComponent: BlurView,
      glassComponent: GlassView,
      isGlassAvailable: isLiquidGlassAvailable,
    }),
    [surfaceMode]
  );

  // FloatingTabBar state
  const [tab, setTab] = useState('home');
  const [reselects, setReselects] = useState(0);

  // Slider state
  const [volume, setVolume] = useState(64);
  const [budget, setBudget] = useState<[number, number]>([25000, 145000]);

  // Dynamic BottomSheet + Keyboard + Nested Select state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [currency, setCurrency] = useState('ngn');
  const [taskTitle, setTaskTitle] = useState('');

  // AutoGrow Chat Composer state
  const [message, setMessage] = useState('');

  // Pressable Card counter
  const [cardTaps, setCardTaps] = useState(0);

  // Reanimated Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('overview');

  // Tactile Controls & Floating Overlays showcase state
  const [notificationsOn, setNotificationsOn] = useState(true);
  const [hapticsOn, setHapticsOn] = useState(false);
  const [cadence, setCadence] = useState('weekly');
  const [showGrid, setShowGrid] = useState(true);
  const [pinnedNote, setPinnedNote] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [workspaceName, setWorkspaceName] = useState('AFriB Mobile');

  return (
    <PageContainer>
      <PageHeader showBackButton>
        <Flex align="center" justify="space-between" style={{ flex: 1 }}>
          <Box>
            <Heading size={6}>Reanimated &amp; Polish</Heading>
            <Text color="gray" size={2}>
              120Hz motion, GPU Blur &amp; iOS 26 Liquid Glass
            </Text>
          </Box>
          <ThemeToggle />
        </Flex>
      </PageHeader>
      <ThemeProvider
        panelBackground={surfaceMode === 'solid' ? 'solid' : 'translucent'}
        surfaces={surfaceConfig}
      >
        <PageBody>
          <View style={{ flex: 1 }}>
            <ScrollView
              contentContainerStyle={{
                padding: 16,
                gap: 20,
                paddingBottom: 120 + insets.bottom,
              }}
            >
              {/* 0. Surface Material Live Switcher (Solid / GPU Blur / iOS 26 Liquid Glass) */}
              <Card variant="surface" radius="large">
                <Flex direction="column" gap={12}>
                  <Flex align="center" justify="space-between" gap={8}>
                    <Heading size={4} style={{ flexShrink: 1 }}>
                      Surface Material
                    </Heading>
                    <Badge color={glassSupported ? 'jade' : 'indigo'} size={1}>
                      {glassSupported ? 'iOS 26 Liquid Glass' : 'GPU Blur Ready'}
                    </Badge>
                  </Flex>
                  <Text color="gray" size={2}>
                    Switch live between opaque Radix tokens, native expo-blur, and iOS 26
                    expo-glass-effect across the floating dock, BottomSheet, Sidebar, Select,
                    Popover, and Menus.
                  </Text>
                  <SegmentedControl.Root
                    value={surfaceMode}
                    onValueChange={(v) => setSurfaceMode(v as SurfaceMaterial)}
                    radius="medium"
                  >
                    <SegmentedControl.Item value="solid">Solid</SegmentedControl.Item>
                    <SegmentedControl.Item value="blur">Blur</SegmentedControl.Item>
                    <SegmentedControl.Item value="glass">Glass</SegmentedControl.Item>
                  </SegmentedControl.Root>

                  {/* Vibrant color tiles so blur & glass refraction are unmistakable */}
                  <Flex direction="row" gap={8} style={{ paddingTop: 4 }}>
                    <View
                      style={{
                        flex: 1,
                        height: 36,
                        borderRadius: 12,
                        borderCurve: 'continuous',
                        backgroundColor: '#3E63DD',
                      }}
                    />
                    <View
                      style={{
                        flex: 1,
                        height: 36,
                        borderRadius: 12,
                        borderCurve: 'continuous',
                        backgroundColor: '#29A383',
                      }}
                    />
                    <View
                      style={{
                        flex: 1,
                        height: 36,
                        borderRadius: 12,
                        borderCurve: 'continuous',
                        backgroundColor: '#E5484D',
                      }}
                    />
                    <View
                      style={{
                        flex: 1,
                        height: 36,
                        borderRadius: 12,
                        borderCurve: 'continuous',
                        backgroundColor: '#F76B15',
                      }}
                    />
                    <View
                      style={{
                        flex: 1,
                        height: 36,
                        borderRadius: 12,
                        borderCurve: 'continuous',
                        backgroundColor: '#8E4EC6',
                      }}
                    />
                  </Flex>
                </Flex>
              </Card>

              {/* 1. Reanimated FloatingTabBar over a colorful backdrop */}
              <Card variant="surface" radius="large">
                <Flex direction="column" gap={12}>
                  <Flex align="center" justify="space-between">
                    <Heading size={4}>120Hz FloatingTabBar</Heading>
                    <Badge color="indigo" size={1}>
                      reselects: {reselects}x
                    </Badge>
                  </Flex>
                  <Text color="gray" size={2}>
                    Press and scrub horizontally across tabs — plus scroll this page to watch
                    content refract live through the pinned dock at the bottom.
                  </Text>
                  <View
                    style={{
                      borderRadius: 20,
                      borderCurve: 'continuous',
                      overflow: 'hidden',
                      padding: 12,
                    }}
                  >
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        flexDirection: 'row',
                      }}
                    >
                      <View style={{ flex: 1, backgroundColor: '#5B5BD6' }} />
                      <View style={{ flex: 1, backgroundColor: '#00A2C7' }} />
                      <View style={{ flex: 1, backgroundColor: '#30A46C' }} />
                      <View style={{ flex: 1, backgroundColor: '#F76B15' }} />
                    </View>
                    <ReanimatedFloatingTabBar.Root
                      value={tab}
                      onValueChange={setTab}
                      onReselect={() => setReselects((c) => c + 1)}
                      inset={0}
                    >
                      <ReanimatedFloatingTabBar.Item
                        value="home"
                        label="Home"
                        icon={<Ionicons name="home-outline" />}
                        activeIcon={<Ionicons name="home" />}
                      />
                      <ReanimatedFloatingTabBar.Item
                        value="explore"
                        label="Explore"
                        icon={<Ionicons name="compass-outline" />}
                        activeIcon={<Ionicons name="compass" />}
                      />
                      <ReanimatedFloatingTabBar.Item
                        value="inbox"
                        label="Inbox"
                        icon={<Ionicons name="mail-outline" />}
                        activeIcon={<Ionicons name="mail" />}
                        badge={5}
                      />
                      <ReanimatedFloatingTabBar.Item
                        value="pro"
                        label="Locked"
                        icon={<Ionicons name="lock-closed-outline" />}
                        disabled
                      />
                    </ReanimatedFloatingTabBar.Root>
                  </View>
                </Flex>
              </Card>

          {/* 2. Dynamic BottomSheet + Keyboard + Nested Select + Toast */}
          <Card variant="surface" radius="large">
            <Flex direction="column" gap={12}>
              <Flex align="center" justify="space-between" gap={8}>
                <Heading size={4} style={{ flexShrink: 1 }}>
                  Dynamic BottomSheet + ModalOverlayHost
                </Heading>
                <Badge color="jade" size={1}>
                  120Hz + Stacking
                </Badge>
              </Flex>
              <Text color="gray" size={2}>
                Hugs content height (dynamicSizing), shifts above the keyboard when typing, hosts
                a nested Select without a second native Modal, and shows Toasts above the sheet.
              </Text>

              <Button onPress={() => setSheetOpen(true)}>Open Dynamic Form Sheet</Button>

              <ReanimatedBottomSheet.Root
                open={sheetOpen}
                onOpenChange={setSheetOpen}
                dynamicSizing
                maxDynamicHeight="85%"
                safeAreaInsets={{ top: insets.top, bottom: insets.bottom }}
              >
                <ReanimatedBottomSheet.Portal>
                  <ReanimatedBottomSheet.Overlay />
                  <ReanimatedBottomSheet.Content>
                    <Flex direction="column" gap={14} paddingVertical={8}>
                      <ReanimatedBottomSheet.Title>New Payment Task</ReanimatedBottomSheet.Title>
                      <ReanimatedBottomSheet.Description>
                        Try opening the currency Select or triggering a Toast while this sheet is
                        open.
                      </ReanimatedBottomSheet.Description>

                      <TextField
                        variant="surface"
                        label="Task title"
                        placeholder="e.g. Settle Q4 invoice"
                        value={taskTitle}
                        onChangeText={setTaskTitle}
                      />

                      <Select.Root value={currency} onValueChange={setCurrency}>
                        <Select.Trigger label="Currency" placeholder="Select currency" />
                        <Select.Portal>
                          <Select.Overlay />
                          <Select.Content>
                            <Select.Item value="ngn" description="Nigerian Naira">
                              NGN (₦)
                            </Select.Item>
                            <Select.Item value="usd" description="US Dollar">
                              USD ($)
                            </Select.Item>
                            <Select.Item value="gbp" description="British Pound">
                              GBP (£)
                            </Select.Item>
                          </Select.Content>
                        </Select.Portal>
                      </Select.Root>

                      <ReanimatedBottomSheet.Footer>
                        <Button
                          variant="soft"
                          color="gray"
                          onPress={() =>
                            toast.info({
                              title: 'Toast above BottomSheet',
                              description: `Active currency: ${currency.toUpperCase()}`,
                            })
                          }
                        >
                          Show Toast
                        </Button>
                        <Button
                          onPress={() => {
                            toast.success({
                              title: 'Task created',
                              description: taskTitle || 'Untitled payment task',
                            });
                            setSheetOpen(false);
                          }}
                        >
                          Save
                        </Button>
                      </ReanimatedBottomSheet.Footer>
                    </Flex>
                  </ReanimatedBottomSheet.Content>
                </ReanimatedBottomSheet.Portal>
              </ReanimatedBottomSheet.Root>
            </Flex>
          </Card>

          {/* 3. Reanimated Slider + Tabular Numbers */}
          <Card variant="surface" radius="large">
            <Flex direction="column" gap={14}>
              <Flex align="center" justify="space-between">
                <Heading size={4}>120Hz Slider &amp; Tabular Numbers</Heading>
                <Text weight="semibold" tabularNums color="indigo">
                  {volume}%
                </Text>
              </Flex>
              <ReanimatedSlider
                value={volume}
                onValueChange={(v) => setVolume(v as number)}
                min={0}
                max={100}
                label="Playback Volume"
              />
              <Separator />
              <Flex align="center" justify="space-between">
                <Text size={2} color="gray">
                  Budget Range
                </Text>
                <Text size={2} weight="semibold" tabularNums>
                  ₦{budget[0].toLocaleString()} – ₦{budget[1].toLocaleString()}
                </Text>
              </Flex>
              <ReanimatedSlider
                value={budget}
                onValueChange={(v) => setBudget(v as [number, number])}
                min={0}
                max={250000}
                step={5000}
                color="jade"
              />
            </Flex>
          </Card>

          {/* 4. Pressable Card + Continuous Squircle Corners + Monochrome High Contrast */}
          <Card variant="surface" radius="large">
            <Flex direction="column" gap={12}>
              <Heading size={4}>Pressable Cards &amp; Monochrome High-Contrast</Heading>
              <Text color="gray" size={2}>
                Cards accept onPress directly (AnimatedPressable + borderCurve: continuous + no
                Android ripple). Tapped {cardTaps}x.
              </Text>
              <Flex direction="row" gap={12}>
                <Card
                  variant="classic"
                  radius="large"
                  onPress={() => setCardTaps((c) => c + 1)}
                  style={{ flex: 1 }}
                >
                  <Flex direction="column" gap={6}>
                    <Ionicons name="sparkles-outline" size={20} color="#3E63DD" />
                    <Text weight="semibold" size={3}>
                      Classic Tile
                    </Text>
                    <Text color="gray" size={1}>
                      Tap for haptic scale
                    </Text>
                  </Flex>
                </Card>
                <Card
                  variant="soft"
                  color="violet"
                  radius="large"
                  onPress={() => setCardTaps((c) => c + 1)}
                  style={{ flex: 1 }}
                >
                  <Flex direction="column" gap={6}>
                    <Ionicons name="layers-outline" size={20} color="#6E56CF" />
                    <Text weight="semibold" size={3}>
                      Soft Tile
                    </Text>
                    <Text color="gray" size={1}>
                      Squircle corners
                    </Text>
                  </Flex>
                </Card>
              </Flex>

              <ThemeProvider accentColor="gray" highContrast>
                <Flex direction="row" gap={10} align="center" wrap="wrap">
                  <Button
                    onPress={() =>
                      toast.success({
                        id: 'monochrome-cta',
                        title: 'Monochrome CTA pressed',
                        description: 'Tap again to see id deduplication (no duplicates)',
                        material: surfaceMode,
                      })
                    }
                  >
                    Monochrome Primary
                  </Button>
                  <Button
                    variant="outline"
                    onPress={() => {
                      toast.info({
                        title: 'Sync started',
                        description: 'Fetching workspace changes…',
                        material: surfaceMode,
                      });
                      setTimeout(
                        () =>
                          toast.warning({
                            title: 'Low balance',
                            description: 'Top up before the next billing cycle.',
                            action: {
                              label: 'Top up',
                              onPress: () =>
                                toast.success({
                                  title: 'Redirecting to billing',
                                  material: surfaceMode,
                                }),
                            },
                            material: surfaceMode,
                          }),
                        220
                      );
                      setTimeout(
                        () =>
                          toast.success({
                            title: 'Invoice settled',
                            description: 'Tap the stacked deck to fan open, or swipe down!',
                            material: surfaceMode,
                          }),
                        440
                      );
                    }}
                  >
                    Stack 3 Toasts
                  </Button>
                  <Button
                    variant="soft"
                    color="gray"
                    onPress={() => {
                      toast.promise(
                        new Promise<string>((resolve) =>
                          setTimeout(() => resolve('₦145,000'), 1400)
                        ),
                        {
                          loading: { title: 'Settling transfer…', material: surfaceMode },
                          success: (amt) => ({
                            title: 'Transfer complete',
                            description: `${amt} settled to beneficiary.`,
                            material: surfaceMode,
                          }),
                          error: 'Transfer failed',
                        }
                      );
                    }}
                  >
                    Promise Toast
                  </Button>
                </Flex>
              </ThemeProvider>
            </Flex>
          </Card>

          {/* 5. Auto-Growing Chat Composer (TextArea autoGrow + Slots) */}
          <Card variant="surface" radius="large">
            <Flex direction="column" gap={10}>
              <Heading size={4}>Auto-Growing Composer (TextArea)</Heading>
              <Text color="gray" size={2}>
                Uses autoGrow with minHeight=44, maxHeight=140, and left/right TextArea.Slot
                actions.
              </Text>
              <TextArea.Root
                autoGrow
                minHeight={44}
                maxHeight={140}
                radius="large"
                placeholder="Ask anything…"
                value={message}
                onChangeText={setMessage}
              >
                <TextArea.Slot side="left" paddingLeft={6}>
                  <IconButton
                    size={1}
                    variant="ghost"
                    color="gray"
                    accessibilityLabel="Attach"
                    onPress={() => toast.info({ title: 'Attachment picker' })}
                  >
                    <Ionicons name="add" />
                  </IconButton>
                </TextArea.Slot>
                <TextArea.Slot side="right" paddingRight={6}>
                  <IconButton
                    size={1}
                    variant="solid"
                    accessibilityLabel="Send"
                    disabled={!message.trim()}
                    onPress={() => {
                      toast.success({ title: 'Sent', description: message.trim() });
                      setMessage('');
                    }}
                  >
                    <Ionicons name="arrow-up" />
                  </IconButton>
                </TextArea.Slot>
              </TextArea.Root>
            </Flex>
          </Card>

          {/* 6. Reanimated Accordion + Sidebar */}
          <Card variant="surface" radius="large">
            <Flex direction="column" gap={12}>
              <Heading size={4}>120Hz Accordion &amp; Sidebar</Heading>
              <ReanimatedAccordion.Root type="single" collapsible defaultValue="motion">
                <ReanimatedAccordion.Item value="motion">
                  <ReanimatedAccordion.Header>
                    <ReanimatedAccordion.Trigger>
                      Why opt-in radix-native-ui/reanimated?
                    </ReanimatedAccordion.Trigger>
                  </ReanimatedAccordion.Header>
                  <ReanimatedAccordion.Content>
                    <Text size={2} color="gray">
                      The default radix-native-ui entry stays 100% zero-dependency. Apps that
                      already ship Reanimated &amp; Gesture Handler can flip individual imports for
                      120Hz UI-thread gestures.
                    </Text>
                  </ReanimatedAccordion.Content>
                </ReanimatedAccordion.Item>
                <ReanimatedAccordion.Item value="fonts">
                  <ReanimatedAccordion.Header>
                    <ReanimatedAccordion.Trigger>
                      Android Inter font-weight mapping
                    </ReanimatedAccordion.Trigger>
                  </ReanimatedAccordion.Header>
                  <ReanimatedAccordion.Content>
                    <Text size={2} color="gray">
                      Pass per-weight faces via ThemeProvider fonts.body.weights so medium/semibold
                      weights never fall back to Roboto on Android.
                    </Text>
                  </ReanimatedAccordion.Content>
                </ReanimatedAccordion.Item>
              </ReanimatedAccordion.Root>

              <View>
                <ReanimatedSidebar.Root
                  open={sidebarOpen}
                  onOpenChange={setSidebarOpen}
                  side="left"
                  safeAreaInsets={{ top: insets.top, bottom: insets.bottom }}
                >
                  <ReanimatedSidebar.Trigger>
                    <Button variant="soft" color="gray">
                      Open 120Hz Reanimated Sidebar
                    </Button>
                  </ReanimatedSidebar.Trigger>
                  <ReanimatedSidebar.Portal>
                    <ReanimatedSidebar.Overlay />
                    <ReanimatedSidebar.Content>
                      <ReanimatedSidebar.Header>
                        <Flex direction="row" align="center" justify="space-between">
                          <Box>
                            <Heading size={4}>Workspace</Heading>
                            <Text size={1} color="gray">
                              radix-native-ui
                            </Text>
                          </Box>
                          <Badge color="indigo" size={1}>
                            Pro
                          </Badge>
                        </Flex>
                      </ReanimatedSidebar.Header>

                      <ReanimatedSidebar.Label>Navigation</ReanimatedSidebar.Label>
                      <ReanimatedSidebar.Item
                        active={activeNav === 'overview'}
                        icon={<Ionicons name="grid-outline" />}
                        onPress={() => setActiveNav('overview')}
                      >
                        Overview
                      </ReanimatedSidebar.Item>
                      <ReanimatedSidebar.Item
                        active={activeNav === 'inbox'}
                        icon={<Ionicons name="mail-outline" />}
                        trailing={
                          <Badge color="indigo" size={1}>
                            5
                          </Badge>
                        }
                        onPress={() => setActiveNav('inbox')}
                      >
                        Inbox
                      </ReanimatedSidebar.Item>
                      <ReanimatedSidebar.Item
                        active={activeNav === 'activity'}
                        icon={<Ionicons name="pulse-outline" />}
                        onPress={() => setActiveNav('activity')}
                      >
                        Activity
                      </ReanimatedSidebar.Item>

                      <ReanimatedSidebar.Separator />

                      <ReanimatedSidebar.Label>Preferences</ReanimatedSidebar.Label>
                      <ReanimatedSidebar.Item
                        active={activeNav === 'settings'}
                        icon={<Ionicons name="settings-outline" />}
                        onPress={() => setActiveNav('settings')}
                      >
                        Settings
                      </ReanimatedSidebar.Item>
                      <ReanimatedSidebar.Item
                        icon={<Ionicons name="notifications-outline" />}
                        closeOnPress={false}
                        onPress={() =>
                          toast.info({
                            title: 'Toast above Sidebar',
                            description: 'ModalOverlayHost keeps toasts above the drawer.',
                          })
                        }
                      >
                        Test Toast Above Drawer
                      </ReanimatedSidebar.Item>

                      <ReanimatedSidebar.Footer>
                        <Flex direction="row" align="center" justify="space-between">
                          <Box>
                            <Text size={2} weight="medium">
                              Design System
                            </Text>
                            <Text size={1} color="gray">
                              v0.3 · 120Hz + Glass
                            </Text>
                          </Box>
                          <IconButton
                            size={1}
                            variant="ghost"
                            color="gray"
                            accessibilityLabel="Close sidebar"
                            onPress={() => setSidebarOpen(false)}
                          >
                            <Ionicons name="close" />
                          </IconButton>
                        </Flex>
                      </ReanimatedSidebar.Footer>
                    </ReanimatedSidebar.Content>
                  </ReanimatedSidebar.Portal>
                </ReanimatedSidebar.Root>
              </View>
            </Flex>
          </Card>

          {/* 7. Tactile Switch, SegmentedControl & Floating Overlays */}
          <Card variant="surface" radius="large">
            <Flex direction="column" gap={16}>
              <Flex align="center" justify="space-between" gap={8}>
                <Heading size={4} style={{ flexShrink: 1 }}>
                  Switch, Segmented &amp; Menus
                </Heading>
                <Badge color="violet" size={1}>
                  iOS Tactile
                </Badge>
              </Flex>

              <Flex direction="row" align="center" justify="space-between">
                <Switch
                  label="Push Alerts"
                  checked={notificationsOn}
                  onCheckedChange={setNotificationsOn}
                />
                <Switch
                  label="Silent Mode"
                  color="jade"
                  checked={hapticsOn}
                  onCheckedChange={setHapticsOn}
                />
              </Flex>

              <SegmentedControl.Root value={cadence} onValueChange={setCadence} radius="medium">
                <SegmentedControl.Item value="daily">Daily</SegmentedControl.Item>
                <SegmentedControl.Item value="weekly">Weekly</SegmentedControl.Item>
                <SegmentedControl.Item value="monthly">Monthly</SegmentedControl.Item>
              </SegmentedControl.Root>

              <Separator />

              <Flex direction="row" gap={10} wrap="wrap">
                <Popover.Root>
                  <Popover.Trigger>
                    <Button variant="outline" color="gray" size={2}>
                      Popover
                    </Button>
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Overlay />
                    <Popover.Content>
                      <Popover.Title>Quick Info</Popover.Title>
                      <Popover.Description>
                        Continuous squircle corners, spring pop-in, and crisp light/dark borders.
                      </Popover.Description>
                      <Popover.Close />
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>

                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <Button variant="soft" size={2}>
                      Dropdown Menu
                    </Button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Overlay />
                    <DropdownMenu.Content>
                      <DropdownMenu.Label>View</DropdownMenu.Label>
                      <DropdownMenu.CheckboxItem checked={showGrid} onCheckedChange={setShowGrid}>
                        Show Grid
                      </DropdownMenu.CheckboxItem>
                      <DropdownMenu.Item
                        icon={<Ionicons name="copy-outline" />}
                        shortcut="⌘D"
                        onSelect={() => toast.info({ title: 'Duplicated' })}
                      >
                        Duplicate
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator />
                      <DropdownMenu.Item
                        destructive
                        icon={<Ionicons name="trash-outline" />}
                        shortcut="⌘⌫"
                        onSelect={() => toast.error({ title: 'Deleted item' })}
                      >
                        Delete
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>

                <ContextMenu.Root>
                  <ContextMenu.Trigger>
                    <Card variant="classic" radius="medium" style={{ paddingVertical: 8, paddingHorizontal: 14 }}>
                      <Text size={2} weight="medium">
                        Long-press me
                      </Text>
                    </Card>
                  </ContextMenu.Trigger>
                  <ContextMenu.Portal>
                    <ContextMenu.Overlay />
                    <ContextMenu.Content>
                      <ContextMenu.Label>Note Actions</ContextMenu.Label>
                      <ContextMenu.CheckboxItem checked={pinnedNote} onCheckedChange={setPinnedNote}>
                        Pin Note
                      </ContextMenu.CheckboxItem>
                      <ContextMenu.Item
                        icon={<Ionicons name="share-outline" />}
                        onSelect={() => toast.success({ title: 'Shared' })}
                      >
                        Share
                      </ContextMenu.Item>
                      <ContextMenu.Separator />
                      <ContextMenu.Item
                        destructive
                        icon={<Ionicons name="trash-outline" />}
                        onSelect={() => toast.error({ title: 'Note removed' })}
                      >
                        Remove Note
                      </ContextMenu.Item>
                    </ContextMenu.Content>
                  </ContextMenu.Portal>
                </ContextMenu.Root>
              </Flex>

              <Separator />

              {/* iOS 26 Dialog & AlertDialog */}
              <Flex direction="row" gap={10} wrap="wrap">
                <Dialog.Root open={dialogOpen} onOpenChange={setDialogOpen}>
                  <Dialog.Trigger>
                    <Button variant="soft" color="gray" size={2}>
                      Open Dialog
                    </Button>
                  </Dialog.Trigger>
                  <Dialog.Portal>
                    <Dialog.Overlay />
                    <Dialog.Content>
                      <Dialog.Title>Rename Workspace</Dialog.Title>
                      <Dialog.Description>
                        Update the name shown across your team and shared links.
                      </Dialog.Description>
                      <Box style={{ marginTop: 12 }}>
                        <TextField
                          variant="surface"
                          placeholder="Workspace name"
                          value={workspaceName}
                          onChangeText={setWorkspaceName}
                        />
                      </Box>
                      <Dialog.Footer>
                        <Dialog.Close>Cancel</Dialog.Close>
                        <Dialog.Action
                          onPress={() =>
                            toast.success({
                              title: 'Workspace renamed',
                              description: workspaceName,
                              material: surfaceMode,
                            })
                          }
                        >
                          Save
                        </Dialog.Action>
                      </Dialog.Footer>
                    </Dialog.Content>
                  </Dialog.Portal>
                </Dialog.Root>

                <AlertDialog.Root open={alertOpen} onOpenChange={setAlertOpen}>
                  <AlertDialog.Trigger>
                    <Button variant="soft" color="red" size={2}>
                      Open AlertDialog
                    </Button>
                  </AlertDialog.Trigger>
                  <AlertDialog.Portal>
                    <AlertDialog.Overlay />
                    <AlertDialog.Content>
                      <AlertDialog.Title>Delete Workspace?</AlertDialog.Title>
                      <AlertDialog.Description>
                        This will permanently remove all projects, billing history, and team
                        access. This action cannot be undone.
                      </AlertDialog.Description>
                      <AlertDialog.Footer>
                        <AlertDialog.Cancel
                          onPress={() =>
                            toast.info({
                              title: 'Deletion cancelled',
                              material: surfaceMode,
                            })
                          }
                        >
                          Cancel
                        </AlertDialog.Cancel>
                        <AlertDialog.Action
                          color="red"
                          onPress={() =>
                            toast.error({
                              title: 'Workspace deleted',
                              material: surfaceMode,
                            })
                          }
                        >
                          Delete
                        </AlertDialog.Action>
                      </AlertDialog.Footer>
                    </AlertDialog.Content>
                  </AlertDialog.Portal>
                </AlertDialog.Root>
              </Flex>
            </Flex>
          </Card>
            </ScrollView>

            {/* Pinned Floating Dock — scroll content slides live underneath Blur / Liquid Glass */}
            <View
              pointerEvents="box-none"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
              }}
            >
              <ReanimatedFloatingTabBar.Root
                value={tab}
                onValueChange={setTab}
                onReselect={() => setReselects((c) => c + 1)}
                inset={Math.max(12, insets.bottom)}
              >
                <ReanimatedFloatingTabBar.Item
                  value="home"
                  label="Home"
                  icon={<Ionicons name="home-outline" />}
                  activeIcon={<Ionicons name="home" />}
                />
                <ReanimatedFloatingTabBar.Item
                  value="explore"
                  label="Explore"
                  icon={<Ionicons name="compass-outline" />}
                  activeIcon={<Ionicons name="compass" />}
                />
                <ReanimatedFloatingTabBar.Item
                  value="inbox"
                  label="Inbox"
                  icon={<Ionicons name="mail-outline" />}
                  activeIcon={<Ionicons name="mail" />}
                  badge={5}
                />
                <ReanimatedFloatingTabBar.Item
                  value="pro"
                  label="Locked"
                  icon={<Ionicons name="lock-closed-outline" />}
                  disabled
                />
              </ReanimatedFloatingTabBar.Root>
            </View>
          </View>
        </PageBody>
      </ThemeProvider>
    </PageContainer>
  );
}
