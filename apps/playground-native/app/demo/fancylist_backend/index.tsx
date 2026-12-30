import React from 'react';
import { Heading, Box, Text } from 'radix-native-ui';
import { PageBody, PageContainer, PageHeader, PageHeading } from '@/components/PageSection';
import { FancyListWithLegendList } from '@/components/FancyListWithLegendList';

export default function FancyListBackendPage() {
  return (
    <PageContainer>
      <PageHeader showBackButton>
        <PageHeading>
          <Box>
            <Heading size={6}>FancyList × LegendList</Heading>
            <Text color="gray">
              AI-agent chat powered by ThemeProvider listBackend (LegendList)
            </Text>
          </Box>
        </PageHeading>
      </PageHeader>
      <PageBody>
        <FancyListWithLegendList />
      </PageBody>
    </PageContainer>
  );
}
