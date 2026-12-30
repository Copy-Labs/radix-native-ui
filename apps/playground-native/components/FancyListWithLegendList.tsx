// FancyListWithLegendList
// ---------------------------------------------------------------------------
// An AI-agent chat experience rendered through FancyList's pluggable
// `ListBackend` (configured globally on ThemeProvider, with a live toggle to
// compare against React Native's built-in FlatList). 500 messages out of the
// box, with a button to inflate the conversation to 5,000 so cell recycling
// (LegendList with `recycleItems: true`) vs. windowed re-creation (FlatList)
// is directly visible.
// ---------------------------------------------------------------------------
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { Badge, Button, FancyList, Flex, Text, useTheme, useThemeMode } from 'radix-native-ui';

interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  content: string;
  timestamp: number;
}

const USER_PROMPTS = [
  'Book me a flight to Lagos next Friday',
  'What’s my balance in USD and NGN?',
  'Send money to Chioma — ₦25,000',
  'Do I need a visa transit card for London?',
  'Convert 500 GBP to NGN at the mid-market rate',
  'Summarize my spending this month by category',
  'Lock my virtual card until I unlock it',
  'Which FX fee tier am I on right now?',
];

const AGENT_REPLIES = [
  'Done — outbound fare found. I held the itinerary for 24h; confirm to ticket.',
  'Your balance is 1,204.66 USD and ₦1,872,410.00 across two wallets.',
  'Transfer queued for Chioma. It usually settles in under 2 minutes.',
  'Yes — you’ll need to check in online and your boarding pass must show a UK address. I can add it.',
  '500 GBP converts to ₦1,072,850 at today’s mid-market rate (₦2,145.70/GBP).',
  'Flights 42%, software subscriptions 23%, transfers 18%, lifestyle 17%. Total 3.1M ₦.',
  'Card ending 4821 is now locked. Any declined attempt will notify you instantly.',
  'You’re on Tier 2 — 0.35% FX markup. Two more transfers this month gets you to Tier 1.',
];

const generateMessages = (count: number): ChatMessage[] => {
  const start = Date.now() - count * 90_000;
  return Array.from({ length: count }, (_, i) => {
    const isUser = i % 2 === 0;
    const pool = isUser ? USER_PROMPTS : AGENT_REPLIES;
    const repeats = 1 + (i % 4);
    const base = pool[i % pool.length];
    return {
      id: `msg-${i}`,
      sender: isUser ? 'user' : ('agent' as const),
      content: repeats > 1 ? `${base} ${base.slice(0, 40)}…` : base,
      timestamp: start + i * 90_000,
    };
  });
};

const LEGEND_BACKEND_PROPS = {
  recycleItems: true,
  estimatedItemSize: 72,
  maintainVisibleContentPosition: true,
};

export function FancyListWithLegendList() {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const [useLegendBackend, setUseLegendBackend] = useState(true);
  const [messageCount, setMessageCount] = useState(500);

  const messages = useMemo(() => generateMessages(messageCount), [messageCount]);

  const accentScale = isDark ? theme.colors.indigo.dark : theme.colors.indigo;
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;

  const userBubbleBg = accentScale[9];
  const agentBubbleBg = isDark ? grayScale[3] : grayScale[3];
  const agentTextColor = grayScale[12];

  const renderMessage = useCallback(
    ({ item }: { item: ChatMessage }) => {
      const isUser = item.sender === 'user';
      return (
        <Flex direction="column" align={isUser ? 'flex-end' : 'flex-start'}>
          <Flex
            style={{
              maxWidth: '82%',
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 18,
              borderCurve: 'continuous',
              backgroundColor: isUser ? userBubbleBg : agentBubbleBg,
            }}
          >
            <Text style={{ color: isUser ? '#ffffff' : agentTextColor }}>{item.content}</Text>
          </Flex>
          <Text size={1} color="gray" tabularNums style={{ marginTop: 3 }}>
            {isUser ? 'You' : 'AFriB Agent'} ·{' '}
            {new Date(item.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </Flex>
      );
    },
    [userBubbleBg, agentBubbleBg, agentTextColor]
  );

  return (
    <Flex direction="column" style={{ flex: 1 }}>
      {/* Controls */}
      <Flex
        direction="row"
        align="center"
        justify="space-between"
        style={{ padding: 12, paddingBottom: 8 }}
      >
        <Flex direction="row" align="center" gap={8}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#22C55E' }} />
          <Text weight="medium">AFriB Agent</Text>
          <Badge color="gray" size={1}>
            {messageCount} msgs
          </Badge>
        </Flex>
        <Flex direction="row" gap={8}>
          <Button size={1} variant="soft" onPress={() => setUseLegendBackend((v) => !v)}>
            {useLegendBackend ? 'LegendList' : 'FlatList'}
          </Button>
          <Button
            size={1}
            variant={messageCount >= 5000 ? 'soft' : 'solid'}
            disabled={messageCount >= 5000}
            onPress={() => setMessageCount(5000)}
          >
            {messageCount >= 5000 ? '5,000 ✓' : 'Load 5,000'}
          </Button>
        </Flex>
      </Flex>

      {/* Omit ListBackend when using LegendList so it inherits ThemeProvider's global listBackend */}
      <FancyList
        key={useLegendBackend ? 'legend' : 'flat'}
        data={messages}
        variant="ghost"
        showDividers={false}
        itemPadding={6}
        ListBackend={useLegendBackend ? undefined : FlatList}
        backendProps={useLegendBackend ? LEGEND_BACKEND_PROPS : undefined}
        style={{ flex: 1 }}
        renderItem={renderMessage}
      />

      <Text size={1} color="gray" style={{ padding: 12, paddingTop: 6 }}>
        Global `ThemeProvider` `listBackend` defaults every FancyList to LegendList (with
        `recycleItems: true`), while any list can override via `ListBackend`. Active:{' '}
        {useLegendBackend ? 'LegendList ✔' : 'FlatList'}.
      </Text>
    </Flex>
  );
}
