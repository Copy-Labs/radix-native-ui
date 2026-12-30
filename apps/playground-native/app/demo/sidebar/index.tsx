import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Badge,
  Box,
  Button,
  Card,
  Flex,
  Heading,
  IconButton,
  Separator,
  Text,
  Sidebar,
} from 'radix-native-ui';
import { Sidebar as ReanimatedSidebar } from 'radix-native-ui/reanimated';
import { PageBody, PageContainer, PageHeader } from '@/components/PageSection';

function ReanimatedSidebarDemo() {
  const [open, setOpen] = React.useState(false);

  return (
    <Card variant="surface">
      <Flex align="center" justify="space-between" style={{ marginBottom: 8 }}>
        <Heading size={4}>120Hz Reanimated Sidebar</Heading>
        <Badge color="indigo" size={1}>
          radix-native-ui/reanimated
        </Badge>
      </Flex>
      <Text size={2} color="gray" style={{ marginBottom: 14 }}>
        UI-thread swipe-to-dismiss with live backdrop opacity interpolation and velocity flick
        physics.
      </Text>
      <ReanimatedSidebar.Root open={open} onOpenChange={setOpen} side="left" variant="overlay">
        <ReanimatedSidebar.Trigger>
          <Button>Open 120Hz Sidebar</Button>
        </ReanimatedSidebar.Trigger>
        <ReanimatedSidebar.Portal>
          <ReanimatedSidebar.Overlay />
          <ReanimatedSidebar.Content>
            <ReanimatedSidebar.Header>
              <Heading size={4}>Reanimated Drawer</Heading>
            </ReanimatedSidebar.Header>
            <ReanimatedSidebar.Item onPress={() => setOpen(false)}>
              <Text>Dashboard</Text>
            </ReanimatedSidebar.Item>
            <ReanimatedSidebar.Item onPress={() => setOpen(false)}>
              <Text>Projects</Text>
            </ReanimatedSidebar.Item>
            <ReanimatedSidebar.Separator />
            <ReanimatedSidebar.Item onPress={() => setOpen(false)}>
              <Text>Settings</Text>
            </ReanimatedSidebar.Item>
          </ReanimatedSidebar.Content>
        </ReanimatedSidebar.Portal>
      </ReanimatedSidebar.Root>
    </Card>
  );
}

export default function SidebarDemo() {
  return (
    <PageContainer>
      <PageHeader showBackButton>
        <Box>
          <Heading size={6}>Sidebar</Heading>
          <Text color="gray" size={3}>
            Navigation drawer / Hamburger menu
          </Text>
        </Box>
      </PageHeader>
      <PageBody>
        <ScrollView style={styles.container}>
          <Flex direction="column" gap={16} padding={16}>
            <ReanimatedSidebarDemo />
            {/* Basic Sidebar - Left */}
            <Card>
              <Heading size={4} style={{ marginBottom: 12 }}>
                Left Sidebar (Overlay)
              </Heading>
              <Text size={2} color="gray" style={{ marginBottom: 16 }}>
                The classic hamburger menu that slides in from the left.
              </Text>

              <BasicLeftSidebar />
            </Card>

            {/* Right Sidebar */}
            <Card>
              <Heading size={4} style={{ marginBottom: 12 }}>
                Right Sidebar
              </Heading>
              <Text size={2} color="gray" style={{ marginBottom: 16 }}>
                A sidebar that slides in from the right side.
              </Text>

              <BasicRightSidebar />
            </Card>

            {/* Left Sidebar (Push) */}
            <Card>
              <Heading size={4} style={{ marginBottom: 12 }}>
                Left Sidebar (Push)
              </Heading>
              <Text size={2} color="gray" style={{ marginBottom: 16 }}>
                The page slides aside while the sidebar rides on top of it,
                with a fading backdrop. Tap the backdrop or swipe to close.
              </Text>

              <PushLeftSidebarDemo />
            </Card>

            {/* Right Sidebar (Push) */}
            <Card>
              <Heading size={4} style={{ marginBottom: 12 }}>
                Right Sidebar (Push)
              </Heading>
              <Text size={2} color="gray" style={{ marginBottom: 16 }}>
                A sidebar that pushes content from the right side.
              </Text>

              <BasicPushRightSidebar />
            </Card>

            {/* Under Sidebar */}
            <Card>
              <Heading size={4} style={{ marginBottom: 12 }}>
                Left Sidebar (Under)
              </Heading>
              <Text size={2} color="gray" style={{ marginBottom: 16 }}>
                The sidebar emerges from underneath the page — the page slides
                aside to reveal it and stays on top. Swipe horizontally to
                open and close.
              </Text>

              <UnderLeftSidebarDemo />
            </Card>

            {/* Reveal Sidebar */}
            <Card>
              <Heading size={4} style={{ marginBottom: 12 }}>
                Left Sidebar (Reveal)
              </Heading>
              <Text size={2} color="gray" style={{ marginBottom: 16 }}>
                The page recedes — sliding aside while scaling down and
                dimming — to expose the drawer anchored underneath it (Material
                style).
              </Text>

              <RevealLeftSidebarDemo />
            </Card>

            {/* Custom Width */}
            <Card>
              <Heading size={4} style={{ marginBottom: 12 }}>
                Custom Widths
              </Heading>
              <Text size={2} color="gray" style={{ marginBottom: 16 }}>
                Sidebars can have different widths.
              </Text>

              <View style={styles.row}>
                <SidebarWidthDemo width={200} />
                <SidebarWidthDemo width={300} />
              </View>
            </Card>

            {/* With Menu Items */}
            <Card>
              <Heading size={4} style={{ marginBottom: 12 }}>
                Navigation Menu
              </Heading>
              <Text size={2} color="gray" style={{ marginBottom: 16 }}>
                A typical navigation menu with items and separators.
              </Text>

              <NavigationSidebar />
            </Card>

            {/* Controlled State */}
            <Card>
              <Heading size={4} style={{ marginBottom: 12 }}>
                Controlled Sidebar
              </Heading>
              <Text size={2} color="gray" style={{ marginBottom: 16 }}>
                Control the sidebar state externally.
              </Text>

              <ControlledSidebarDemo />
            </Card>

            <View style={{ height: 40 }} />
          </Flex>
        </ScrollView>
      </PageBody>
    </PageContainer>
  );
}

// Basic Left Sidebar Demo
function BasicLeftSidebar() {
  return (
    <Sidebar.Root side="left" variant="overlay">
      <Sidebar.Trigger>
        <Button>Open Left Sidebar</Button>
      </Sidebar.Trigger>
      <Sidebar.Portal>
        <Sidebar.Overlay />
        <Sidebar.Content>
          <Sidebar.Header>
            <Heading size={4}>Menu</Heading>
          </Sidebar.Header>
          <Sidebar.Item>
            <Text>Home</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Search</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Profile</Text>
          </Sidebar.Item>
        </Sidebar.Content>
      </Sidebar.Portal>
    </Sidebar.Root>
  );
}

// Basic Right Sidebar Demo
function BasicRightSidebar() {
  return (
    <Sidebar.Root side="right" variant="overlay">
      <Sidebar.Trigger>
        <Button>Open Right Sidebar</Button>
      </Sidebar.Trigger>
      <Sidebar.Portal>
        <Sidebar.Overlay />
        <Sidebar.Content>
          <Sidebar.Header>
            <Heading size={4}>Settings</Heading>
          </Sidebar.Header>
          <Sidebar.Item>
            <Text>Account</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Notifications</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Privacy</Text>
          </Sidebar.Item>
        </Sidebar.Content>
      </Sidebar.Portal>
    </Sidebar.Root>
  );
}

// Push Left Sidebar Demo - Main content slides with sidebar
function PushLeftSidebarDemo() {
  return (
    <Sidebar.Root side="left" variant="push" width={280}>
      <Sidebar.Trigger>
        <Button>Open (Push)</Button>
      </Sidebar.Trigger>
      {/* Use Container for push variant - renders sidebar and main side by side */}
      <Sidebar.Container>
        <Sidebar.Content>
          <Sidebar.Header>
            <Heading size={4}>Menu</Heading>
          </Sidebar.Header>
          <Sidebar.Item>
            <Text>Home</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Search</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Profile</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Settings</Text>
          </Sidebar.Item>
        </Sidebar.Content>
        <Sidebar.Main>
          <View style={{ padding: 20, alignItems: 'center', justifyContent: 'center', height: 120, backgroundColor: '#f5f5f5', borderRadius: 8 }}>
            <Text weight="bold" style={{ marginBottom: 8 }}>Main Content Area</Text>
            <Text size={2} color="gray">This content slides when sidebar opens</Text>
          </View>
        </Sidebar.Main>
        <Sidebar.Backdrop />
      </Sidebar.Container>
    </Sidebar.Root>
  );
}

// Reveal Left Sidebar Demo - page recedes (slides + scales + dims) over the
// statically anchored drawer
function RevealLeftSidebarDemo() {
  return (
    <Sidebar.Root side="left" variant="reveal" width={280}>
      <Sidebar.Trigger>
        <Button>Open (Reveal)</Button>
      </Sidebar.Trigger>
      <Sidebar.Container>
        <Sidebar.Content>
          <Sidebar.Header>
            <Heading size={4}>Menu</Heading>
          </Sidebar.Header>
          <Sidebar.Item>
            <Text>Home</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Search</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Profile</Text>
          </Sidebar.Item>
        </Sidebar.Content>
        <Sidebar.Main>
          <View style={{ padding: 20, alignItems: 'center', justifyContent: 'center', height: 120, backgroundColor: '#f5f5f5', borderRadius: 8 }}>
            <Text weight="bold" style={{ marginBottom: 8 }}>Main Content Area</Text>
            <Text size={2} color="gray">This page shrinks away to reveal the drawer</Text>
          </View>
        </Sidebar.Main>
      </Sidebar.Container>
    </Sidebar.Root>
  );
}

// Under Left Sidebar Demo - drawer emerges from beneath the sliding page
function UnderLeftSidebarDemo() {
  return (
    <Sidebar.Root side="left" variant="under" width={280}>
      <Sidebar.Trigger>
        <Button>Open (Under)</Button>
      </Sidebar.Trigger>
      <Sidebar.Container>
        <Sidebar.Content>
          <Sidebar.Header>
            <Heading size={4}>Menu</Heading>
          </Sidebar.Header>
          <Sidebar.Item>
            <Text>Home</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Search</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Profile</Text>
          </Sidebar.Item>
        </Sidebar.Content>
        <Sidebar.Main>
          <View style={{ padding: 20, alignItems: 'center', justifyContent: 'center', height: 120, backgroundColor: '#f5f5f5', borderRadius: 8 }}>
            <Text weight="bold" style={{ marginBottom: 8 }}>Main Content Area</Text>
            <Text size={2} color="gray">The sidebar slides in from underneath</Text>
          </View>
        </Sidebar.Main>
      </Sidebar.Container>
    </Sidebar.Root>
  );
}

// Basic Right Sidebar (Push) Demo
function BasicPushRightSidebar() {
  return (
    <Sidebar.Root side="right" variant="push">
      <Sidebar.Trigger>
        <Button>Open Right Sidebar (Push)</Button>
      </Sidebar.Trigger>
      {/* Use Container for push variant - automatically handles ordering */}
      <Sidebar.Container>
        <Sidebar.Content>
          <Sidebar.Header>
            <Heading size={4}>Settings</Heading>
          </Sidebar.Header>
          <Sidebar.Item>
            <Text>Account</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Notifications</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text>Privacy</Text>
          </Sidebar.Item>
        </Sidebar.Content>
        <Sidebar.Main>
          <View style={{ padding: 20, alignItems: 'center', justifyContent: 'center', height: 120, backgroundColor: '#f5f5f5', borderRadius: 8 }}>
            <Text weight="bold" style={{ marginBottom: 8 }}>Main Content</Text>
            <Text size={2} color="gray">Content slides left</Text>
          </View>
        </Sidebar.Main>
        <Sidebar.Backdrop />
      </Sidebar.Container>
    </Sidebar.Root>
  );
}

// Custom Width Demo
function SidebarWidthDemo({ width }: { width: number }) {
  return (
    <Sidebar.Root side="left" variant="overlay" width={width}>
      <Sidebar.Trigger>
        <Button size={1}>{width}px</Button>
      </Sidebar.Trigger>
      <Sidebar.Portal>
        <Sidebar.Overlay />
        <Sidebar.Content>
          <Sidebar.Header>
            <Text size={2} weight="bold">
              {width}px Wide
            </Text>
          </Sidebar.Header>
          <Sidebar.Item>
            <Text size={2}>Item 1</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text size={2}>Item 2</Text>
          </Sidebar.Item>
          <Sidebar.Item>
            <Text size={2}>Item 3</Text>
          </Sidebar.Item>
        </Sidebar.Content>
      </Sidebar.Portal>
    </Sidebar.Root>
  );
}

// Navigation Menu Demo
function NavigationSidebar() {
  return (
    <Sidebar.Root side="left" variant="overlay" width={280}>
      <Sidebar.Trigger>
        <Button>Open Menu</Button>
      </Sidebar.Trigger>
      <Sidebar.Portal>
        <Sidebar.Overlay />
        <Sidebar.Content>
          <Sidebar.Header>
            <Box>
              <Heading size={4}>Navigation</Heading>
              <Text size={1} color="gray">
                Welcome, User
              </Text>
            </Box>
          </Sidebar.Header>

          <Sidebar.Item>
            <Flex gap={12} align="center">
              <Text>🏠</Text>
              <Text>Home</Text>
            </Flex>
          </Sidebar.Item>
          <Sidebar.Item>
            <Flex gap={12} align="center">
              <Text>🔍</Text>
              <Text>Explore</Text>
            </Flex>
          </Sidebar.Item>
          <Sidebar.Item>
            <Flex gap={12} align="center">
              <Text>❤️</Text>
              <Text>Favorites</Text>
            </Flex>
          </Sidebar.Item>
          <Sidebar.Item>
            <Flex gap={12} align="center">
              <Text>⚙️</Text>
              <Text>Settings</Text>
            </Flex>
          </Sidebar.Item>

          <Sidebar.Separator />

          <Sidebar.Item>
            <Flex gap={12} align="center">
              <Text>❓</Text>
              <Text>Help & Support</Text>
            </Flex>
          </Sidebar.Item>
          <Sidebar.Item>
            <Flex gap={12} align="center">
              <Text>ℹ️</Text>
              <Text>About</Text>
            </Flex>
          </Sidebar.Item>
        </Sidebar.Content>
      </Sidebar.Portal>
    </Sidebar.Root>
  );
}

// Controlled Sidebar Demo
function ControlledSidebarDemo() {
  const [open, setOpen] = React.useState(false);

  return (
    <View>
      <Flex gap={12}>
        <Button onPress={() => setOpen(true)}>Open Sidebar</Button>
        <Button variant="soft" onPress={() => setOpen(false)}>
          Close Sidebar
        </Button>
      </Flex>
      <Text size={1} color="gray" style={{ marginTop: 8 }}>
        Status: {open ? 'Open' : 'Closed'}
      </Text>

      <Sidebar.Root side="left" variant="overlay" open={open} onOpenChange={setOpen}>
        <Sidebar.Portal>
          <Sidebar.Overlay />
          <Sidebar.Content>
            <Sidebar.Header>
              <Heading size={4}>Controlled</Heading>
            </Sidebar.Header>
            <Sidebar.Item>
              <Text>This sidebar is controlled externally.</Text>
            </Sidebar.Item>
            <Sidebar.Separator />
            <Sidebar.Item>
              <Text>Try the buttons above!</Text>
            </Sidebar.Item>
          </Sidebar.Content>
        </Sidebar.Portal>
      </Sidebar.Root>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
