import {
  Box,
  Button,
  Card,
  Flex,
  FloatingTabBar as CoreFloatingTabBar,
  Heading,
  Text,
  ThemeProvider,
} from 'radix-native-ui';
import { FloatingTabBar as ReanimatedFloatingTabBar } from 'radix-native-ui/reanimated';
import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { PageBody, PageContainer, PageHeader } from '@/components/PageSection';
import { MotionEngineSwitch, type MotionEngine } from '@/components/MotionEngineSwitch';
import { Ionicons } from '@expo/vector-icons';

const TABS = [
  { value: 'home', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { value: 'search', label: 'Search', icon: 'search-outline', activeIcon: 'search' },
  { value: 'inbox', label: 'Inbox', icon: 'mail-outline', activeIcon: 'mail' },
  { value: 'settings', label: 'Settings', icon: 'settings-outline', activeIcon: 'settings' },
] as const;

export default function FloatingTabBarDemo() {
  const [engine, setEngine] = useState<MotionEngine>('core');
  const [tab, setTab] = useState<string>('home');
  const [inboxCount, setInboxCount] = useState<number>(3);
  const [reselectCount, setReselectCount] = useState<number>(0);

  const FloatingTabBar = engine === 'reanimated' ? ReanimatedFloatingTabBar : CoreFloatingTabBar;
  const active = TABS.find((t) => t.value === tab)!;

  return (
    <ThemeProvider themeOptions={{ accentColor: 'blue', grayColor: 'gray', radius: 'medium', scaling: 1 }}>
      <PageContainer>
        <PageHeader showBackButton>
          <Box>
            <Heading size={6}>Floating Tab Bar</Heading>
            <Text color={'gray'} size={3}>
              Elevated bottom navigation with sliding active capsule
            </Text>
          </Box>
        </PageHeader>
        <PageBody>
          <ScrollView>
            <Flex direction={'column'} gap={24} padding={12}>
              <MotionEngineSwitch value={engine} onValueChange={setEngine} />
              {/* Interactive app-like preview */}
              <Card radius={'large'}>
                <Flex direction={'column'} gap={12}>
                  <Heading size={4}>Try it</Heading>
                  <Text color={'gray'} size={3}>
                    Controlled bar with activeIcon (outline to filled), live badge, onReselect (tap active tab),
                    and horizontal drag-to-select scrubbing.
                  </Text>
                  <Box
                    style={{
                      minHeight: 120,
                      borderRadius: 12,
                      backgroundColor: 'rgba(0,0,0,0.04)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Flex direction={'column'} align={'center'} gap={8}>
                      <Ionicons name={active.activeIcon as any} size={28} color={'#3E63DD'} />
                      <Text weight={'medium'}>{active.label} screen</Text>
                      {active.value === 'inbox' ? (
                        <Text color={'gray'} size={2}>{inboxCount} unread</Text>
                      ) : null}
                      {reselectCount > 0 ? (
                        <Text color={'gray'} size={1}>Reselected active tab {reselectCount}x</Text>
                      ) : null}
                    </Flex>
                  </Box>
                  <FloatingTabBar.Root
                    value={tab}
                    onValueChange={(v) => {
                      setTab(v);
                      if (v === 'inbox') setInboxCount((c) => Math.max(0, c - 1));
                    }}
                    onReselect={() => setReselectCount((c) => c + 1)}
                  >
                    {TABS.map((t) => (
                      <FloatingTabBar.Item
                        key={t.value}
                        value={t.value}
                        label={t.label}
                        icon={<Ionicons name={t.icon as any} />}
                        activeIcon={<Ionicons name={t.activeIcon as any} />}
                        badge={t.value === 'inbox' && inboxCount > 0 ? inboxCount : undefined}
                      />
                    ))}
                  </FloatingTabBar.Root>
                </Flex>
              </Card>

              {/* Visual directions */}
              <Card radius={'large'}>
                <Flex direction={'column'} gap={16}>
                  <Heading size={4}>Variants</Heading>
                  {(['dock', 'pill', 'icons'] as const).map((variant) => (
                    <Box key={variant}>
                      <Text color={'gray'} size={2} style={{ marginBottom: 6 }}>
                        {`variant="${variant}"`}
                      </Text>
                      <FloatingTabBar.Root defaultValue={'home'} variant={variant}>
                        <FloatingTabBar.Item
                          value="home"
                          label="Home"
                          icon={<Ionicons name="home-outline" />}
                          activeIcon={<Ionicons name="home" />}
                        />
                        <FloatingTabBar.Item
                          value="search"
                          label="Search"
                          icon={<Ionicons name="search-outline" />}
                          activeIcon={<Ionicons name="search" />}
                        />
                        <FloatingTabBar.Item
                          value="inbox"
                          label="Inbox"
                          icon={<Ionicons name="mail-outline" />}
                          activeIcon={<Ionicons name="mail" />}
                          badge={4}
                        />
                        <FloatingTabBar.Item
                          value="profile"
                          label="Profile"
                          icon={<Ionicons name="person-outline" />}
                          activeIcon={<Ionicons name="person" />}
                        />
                      </FloatingTabBar.Root>
                    </Box>
                  ))}
                </Flex>
              </Card>

              {/* Drag-to-select & disabled item */}
              <Card radius={'large'}>
                <Flex direction={'column'} gap={16}>
                  <Heading size={4}>Drag to select & disabled items</Heading>
                  <Text color={'gray'} size={2}>
                    {'dragToSelect (default true)'} - press and slide across the bar; disabled tabs are skipped.
                  </Text>
                  <FloatingTabBar.Root defaultValue={'home'} color="violet">
                    <FloatingTabBar.Item value="home" label="Home" icon={<Ionicons name="home-outline" />} activeIcon={<Ionicons name="home" />} />
                    <FloatingTabBar.Item value="search" label="Search" icon={<Ionicons name="search-outline" />} activeIcon={<Ionicons name="search" />} />
                    <FloatingTabBar.Item value="locked" label="Pro" icon={<Ionicons name="lock-closed-outline" />} disabled />
                    <FloatingTabBar.Item value="profile" label="Profile" icon={<Ionicons name="person-outline" />} activeIcon={<Ionicons name="person" />} />
                  </FloatingTabBar.Root>
                  <Text color={'gray'} size={2}>
                    {'dragToSelect={false}'} - taps only; horizontal drags pass through to the page.
                  </Text>
                  <FloatingTabBar.Root defaultValue={'search'} dragToSelect={false} color="gray">
                    <FloatingTabBar.Item value="home" label="Home" icon={<Ionicons name="home-outline" />} activeIcon={<Ionicons name="home" />} />
                    <FloatingTabBar.Item value="search" label="Search" icon={<Ionicons name="search-outline" />} activeIcon={<Ionicons name="search" />} />
                    <FloatingTabBar.Item value="inbox" label="Inbox" icon={<Ionicons name="mail-outline" />} activeIcon={<Ionicons name="mail" />} />
                  </FloatingTabBar.Root>
                </Flex>
              </Card>

              {/* Sizes */}
              <Card radius={'large'}>
                <Flex direction={'column'} gap={16}>
                  <Heading size={4}>Sizes</Heading>
                  {[1, 2, 3, 4].map((size) => (
                    <Box key={size}>
                      <Text color={'gray'} size={2} style={{ marginBottom: 6 }}>
                        size={'{'}{size}{'}'}
                      </Text>
                      <FloatingTabBar.Root defaultValue={'home'} size={size as 1 | 2 | 3 | 4} elevation={1}>
                        <FloatingTabBar.Item value="home" label="Home" icon={<Ionicons name="home-outline" />} activeIcon={<Ionicons name="home" />} />
                        <FloatingTabBar.Item value="search" label="Search" icon={<Ionicons name="search-outline" />} activeIcon={<Ionicons name="search" />} />
                        <FloatingTabBar.Item value="alerts" label="Alerts" icon={<Ionicons name="notifications-outline" />} activeIcon={<Ionicons name="notifications" />} badge={7} />
                        <FloatingTabBar.Item value="profile" label="Profile" icon={<Ionicons name="person-outline" />} activeIcon={<Ionicons name="person" />} />
                      </FloatingTabBar.Root>
                    </Box>
                  ))}
                </Flex>
              </Card>

              {/* Colors & elevation */}
              <Card radius={'large'}>
                <Flex direction={'column'} gap={16}>
                  <Heading size={4}>Colors & elevation</Heading>
                  <Box>
                    <Text color={'gray'} size={2} style={{ marginBottom: 6 }}>
                      {'variant="pill" color="crimson" elevation={3}'}
                    </Text>
                    <FloatingTabBar.Root defaultValue={'search'} variant="pill" color="crimson" elevation={3}>
                      <FloatingTabBar.Item value="home" label="Home" icon={<Ionicons name="home-outline" />} activeIcon={<Ionicons name="home" />} />
                      <FloatingTabBar.Item value="search" label="Search" icon={<Ionicons name="search-outline" />} activeIcon={<Ionicons name="search" />} />
                      <FloatingTabBar.Item value="heart" label="Saved" icon={<Ionicons name="heart-outline" />} activeIcon={<Ionicons name="heart" />} badge={12} />
                    </FloatingTabBar.Root>
                  </Box>
                  <Box>
                    <Text color={'gray'} size={2} style={{ marginBottom: 6 }}>
                      {'color="gray" radius="large" - neutral selection, no floating margin'}
                    </Text>
                    <FloatingTabBar.Root defaultValue={'settings'} color="gray" radius={'large'} inset={0} elevation={0}>
                      <FloatingTabBar.Item value="home" label="Home" icon={<Ionicons name="home-outline" />} activeIcon={<Ionicons name="home" />} />
                      <FloatingTabBar.Item value="search" label="Search" icon={<Ionicons name="search-outline" />} activeIcon={<Ionicons name="search" />} />
                      <FloatingTabBar.Item value="settings" label="Settings" icon={<Ionicons name="settings-outline" />} activeIcon={<Ionicons name="settings" />} />
                    </FloatingTabBar.Root>
                  </Box>
                  <Box>
                    <Text color={'gray'} size={2} style={{ marginBottom: 6 }}>
                      disabled bar
                    </Text>
                    <FloatingTabBar.Root defaultValue={'home'} disabled>
                      <FloatingTabBar.Item value="home" label="Home" icon={<Ionicons name="home-outline" />} />
                      <FloatingTabBar.Item value="search" label="Search" icon={<Ionicons name="search-outline" />} badge={2} />
                    </FloatingTabBar.Root>
                  </Box>
                </Flex>
              </Card>

              {/* Uncontrolled + reset */}
              <Card radius={'large'}>
                <Flex direction={'column'} gap={12}>
                  <Heading size={4}>Uncontrolled</Heading>
                  <Text color={'gray'} size={3}>
                    Omit value/onValueChange and the bar manages its own state (seeded by defaultValue).
                  </Text>
                  <FloatingTabBar.Root defaultValue={'profile'}>
                    <FloatingTabBar.Item value="home" label="Home" icon={<Ionicons name="home-outline" />} activeIcon={<Ionicons name="home" />} />
                    <FloatingTabBar.Item value="search" label="Search" icon={<Ionicons name="search-outline" />} activeIcon={<Ionicons name="search" />} />
                    <FloatingTabBar.Item value="profile" label="Profile" icon={<Ionicons name="person-outline" />} activeIcon={<Ionicons name="person" />} />
                  </FloatingTabBar.Root>
                  <Button size={2} variant={'ghost'} color={'gray'} onPress={() => setTab('home')}>
                    Reset the controlled bar above to Home
                  </Button>
                </Flex>
              </Card>
            </Flex>
          </ScrollView>
        </PageBody>
      </PageContainer>
    </ThemeProvider>
  );
}
