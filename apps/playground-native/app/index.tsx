import { Link, type Href } from 'expo-router';
import { Box, Button, Card, Flex, Heading, Text, ThemeProvider } from 'radix-native-ui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ThemeToggle } from '@/components/ThemeToggle';
import { PageBody, PageContainer } from '@/components/PageSection';
import { ScrollView } from 'react-native';

export default function App() {
  const insets = useSafeAreaInsets();

  return (
    <PageContainer>
      <PageBody>
        <ScrollView style={{ flex: 1 }}>
          <Flex position={'absolute'} top={12} right={24} zIndex={20}>
            <ThemeToggle />
          </Flex>
          <Flex direction={'column'} gap={4} paddingHorizontal={16} paddingVertical={16}>
            <Heading align={'center'} size={7}>
              Copy Native UI
            </Heading>
            <Text color={'gray'} align={'center'} size={3}>
              A React Native component library inspired by the Radix Themes design system.
            </Text>
          </Flex>
          {/*<Flex
            align={'center'}
            bottom={8}
            direction={'column'}
            flex={1}
            justify={'center'}
            position={'absolute'}
            width={'100%'}
          >
            <Text color={'gray'} align={'center'} size={3} weight={'light'}>
              This app in entirely built using Copy Native UI
            </Text>
            <Text color={'gray'} weight={'light'}>
              Copy &copy; {new Date().getFullYear()}
            </Text>
          </Flex>*/}
          <Box padding={16}>
            {/*<Text align={'left'}>Visit these places to Explore Radix UI Native</Text>*/}
            <Card radius={'large'} size={3}>
              <Flex direction={'column'} gap={16} paddingTop={32}>
                <Text color={'gray'} size={8} weight={'light'}>
                  Components
                </Text>
                <Text color={'gray'}>
                  View all 40+ available components here and how to use them.
                </Text>
                <Link asChild href={'/demo'}>
                  <Button size={3} variant={'solid'}>
                    All Components
                    <Button.Icon>
                      <Ionicons name={'arrow-forward'} />
                    </Button.Icon>
                  </Button>
                </Link>
              </Flex>
            </Card>
            <Flex direction={'column'} gap={12} paddingVertical={12}>
              <Card color={'indigo'} radius={'large'} size={3} variant={'soft'}>
                <Flex direction={'column'} gap={12}>
                  <Text size={5} weight={'semibold'}>
                    Reanimated 120Hz &amp; Polish Showcase
                  </Text>
                  <Text color={'gray'}>
                    Test radix-native-ui/reanimated UI-thread gestures, dynamic keyboard-aware
                    BottomSheet, nested Select + Toast, pressable Cards, autoGrow composer, and
                    monochrome high-contrast mode.
                  </Text>
                  <Link asChild href={'/demo/reanimated_polish' as Href}>
                    <Button size={2} variant={'solid'}>
                      Open Showcase
                      <Button.Icon>
                        <Ionicons name={'flash'} />
                      </Button.Icon>
                    </Button>
                  </Link>
                </Flex>
              </Card>
              <Card color={'black'} radius={'large'} size={3}>
                <Flex direction={'column'} gap={16}>
                  <Text color={'white'} size={5} weight={'regular'}>
                    AFriB Prototype
                  </Text>
                  <Text color={'gray'}>
                    Look out for AFriB
                  </Text>
                  <Link asChild href={'/afrib'}>
                    <Button color={'white'} variant={'soft'}>
                      Visit AFriB
                      <Button.Icon>
                        <Ionicons name={'arrow-forward'} />
                      </Button.Icon>
                    </Button>
                  </Link>
                </Flex>
              </Card>
              <Card radius={'large'} size={3}>
                <Flex direction={'column'} gap={16}>
                  <Text color={'gray'} size={5} weight={'regular'}>
                    Examples
                  </Text>
                  <Text color={'gray'}>
                    Ready to Copy Examples that you can use in your app.
                  </Text>
                  <Link asChild href={'/examples'}>
                    <Button variant={'ghost'}>
                      Examples page
                      <Button.Icon>
                        <Ionicons name={'arrow-forward'} />
                      </Button.Icon>
                    </Button>
                  </Link>
                </Flex>
              </Card>
              <Card radius={'large'} size={3}>
                <Flex direction={'column'} gap={16}>
                  <Text color={'gray'} size={5} weight={'regular'}>
                    Default Expo Project Example
                  </Text>
                  <Text color={'gray'}>Visit the default Expo project example.</Text>
                  <Link asChild href={'/tabs'}>
                    <Button variant={'ghost'}>
                      Default Expo Project
                      <Button.Icon>
                        <Ionicons name={'arrow-forward'} />
                      </Button.Icon>
                    </Button>
                  </Link>
                </Flex>
              </Card>
              <Card asChild color={'grass'} radius={'large'} size={3} variant={'soft'}>
                <Link href={'/wise'}>
                  <Flex direction={'column'} gap={16} width={'100%'}>
                    <Text color={'gray'} size={5} weight={'regular'}>
                      Wise App
                    </Text>
                    <Text color={'gray'}>Visit the Wise App demo</Text>
                    <Button color={'mint'} variant={'ghost'}>
                      Wise App
                      <Button.Icon>
                        <Ionicons name={'arrow-forward'} />
                      </Button.Icon>
                    </Button>
                  </Flex>
                </Link>
              </Card>
            </Flex>
          </Box>
        </ScrollView>
      </PageBody>
      <Flex
        align={'center'}
        direction={'column'}
        justify={'center'}
        position={'relative'}
        width={'100%'}
        paddingVertical={8}
      >
        <Text color={'gray'} align={'center'} size={3} weight={'light'}>
          This app in entirely built using Copy Native UI
        </Text>
        <Text color={'gray'} weight={'light'}>
          Copy Labs &copy; {new Date().getFullYear()}
        </Text>
      </Flex>
    </PageContainer>
  );
}
