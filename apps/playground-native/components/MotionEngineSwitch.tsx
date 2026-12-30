import React from 'react';
import { Badge, Card, Flex, SegmentedControl, Text } from 'radix-native-ui';

export type MotionEngine = 'core' | 'reanimated';

export function MotionEngineSwitch({
  value,
  onValueChange,
}: {
  value: MotionEngine;
  onValueChange: (engine: MotionEngine) => void;
}) {
  return (
    <Card variant="surface" radius="large">
      <Flex direction="column" gap={10}>
        <Flex align="center" justify="space-between">
          <Text size={3} weight="semibold">
            Animation Engine
          </Text>
          <Badge color={value === 'reanimated' ? 'indigo' : 'gray'} size={1}>
            {value === 'reanimated' ? 'radix-native-ui/reanimated' : 'radix-native-ui (zero-dep)'}
          </Badge>
        </Flex>
        <SegmentedControl.Root
          value={value}
          onValueChange={(next) => onValueChange(next as MotionEngine)}
          size={2}
        >
          <SegmentedControl.Item value="core">Core (Zero-Dep)</SegmentedControl.Item>
          <SegmentedControl.Item value="reanimated">Reanimated (120Hz)</SegmentedControl.Item>
        </SegmentedControl.Root>
      </Flex>
    </Card>
  );
}
