import React, { useCallback, useMemo, type ReactNode } from 'react';
import { StyleSheet, View as RNView, type StyleProp, type ViewStyle } from 'react-native';
import { FlatList } from '../primitives';
import { useTheme, useThemeMode, useListBackend } from '../../hooks/useTheme';
import { getGrayAlpha } from '../../theme/color-helpers';
import type { RadiusSize } from '../../theme';

interface FancyListItem<T = any> {
  /**
   * Unique key for the item
   */
  key?: string;
  /**
   * Item data
   */
  item: T;
  /**
   * Item index
   */
  index: number;
}

type FancyListVariant = 'surface' | 'ghost';

interface FancyListProps<T = any> {
  /**
   * Array of data items
   */
  data: T[];
  /**
   * Function to render each item
   */
  renderItem: (info: FancyListItem<T>) => ReactNode;
  /**
   * Function to extract unique key for each item
   */
  keyExtractor?: (item: T, index: number) => string;
  /**
   * Visual container style
   * - `'surface'`: Grouped card surface with crisp border and continuous squircle corners (default)
   * - `'ghost'`: Transparent borderless container (ideal for full-bleed chat/feed lists)
   * @default 'surface'
   */
  variant?: FancyListVariant;
  /**
   * Corner radius override (defaults to generous continuous squircle matching theme radius)
   */
  radius?: RadiusSize;
  /**
   * Custom style for the list container
   */
  style?: StyleProp<ViewStyle>;
  /**
   * Whether to show hairline dividers between items
   * @default true
   */
  showDividers?: boolean;
  /**
   * Whether the list is scrollable. Set to `false` when rendering inside a parent `ScrollView`.
   * @default true
   */
  scrollable?: boolean;
  /**
   * Vertical list item padding (defaults to `theme.space[3]`)
   */
  itemPadding?: number;
  /**
   * Empty list component (React element or component function)
   */
  ListEmptyComponent?: any;
  /**
   * Header component (React element or component function)
   */
  ListHeaderComponent?: any;
  /**
   * Footer component (React element or component function)
   */
  ListFooterComponent?: any;
  /**
   * Virtualized list implementation used as the backend.
   * Falls back to `ThemeProvider`'s global `listBackend` (if configured) and
   * otherwise React Native's `FlatList`. Any FlatList-compatible component
   * (e.g. `LegendList`, `FlashList` v2) can be supplied to gain true cell
   * recycling at scale — the styling, dividers, and `renderItem` contract stay
   * identical. Ignored when `scrollable` is false.
   */
  ListBackend?: React.ComponentType<any>;
  /**
   * Extra props forwarded to the list backend (e.g. `estimatedItemSize`,
   * `recycleItems` for LegendList/FlashList). Merged over `ThemeProvider`'s
   * `listBackendProps` and applied before FancyList's own wiring, so `data`,
   * `renderItem`, `keyExtractor`, and separators cannot be clobbered by mistake.
   */
  backendProps?: Record<string, unknown>;
}

const renderSlot = (slot: any): ReactNode => {
  if (slot == null) return null;
  if (typeof slot === 'function') {
    const SlotComponent = slot;
    return <SlotComponent />;
  }
  return slot;
};

const FancyList = <T extends unknown>({
  data,
  renderItem,
  keyExtractor,
  variant = 'surface',
  radius,
  style,
  showDividers = true,
  scrollable = true,
  itemPadding,
  ListEmptyComponent,
  ListHeaderComponent,
  ListFooterComponent,
  ListBackend,
  backendProps,
}: FancyListProps<T>) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const { listBackend: globalListBackend, listBackendProps: globalListBackendProps } =
    useListBackend();
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;
  const grayAlpha = getGrayAlpha(theme, mode);

  // Resolve backend priority: explicit prop > ThemeProvider global listBackend > built-in FlatList
  const Backend = ListBackend ?? globalListBackend ?? FlatList;
  const usesGlobalBackend =
    globalListBackend !== undefined &&
    (ListBackend === undefined || ListBackend === globalListBackend);

  const mergedBackendProps = useMemo(() => {
    if (usesGlobalBackend && globalListBackendProps && backendProps) {
      return { ...globalListBackendProps, ...backendProps };
    }
    if (usesGlobalBackend && globalListBackendProps) {
      return globalListBackendProps;
    }
    return backendProps;
  }, [usesGlobalBackend, globalListBackendProps, backendProps]);

  const dividerColor = isDark ? grayAlpha['5'] : grayAlpha['4'];
  const isSurface = variant === 'surface';
  const backgroundColor = isSurface
    ? isDark
      ? grayScale[2]
      : '#ffffff'
    : 'transparent';
  const borderColor = isDark ? grayScale[5] : grayScale[4];

  const effectiveRadiusKey = radius ?? theme.radius;
  const resolvedRadius = isSurface
    ? effectiveRadiusKey === 'none'
      ? 0
      : effectiveRadiusKey === 'full'
        ? theme.radii.large
        : Math.max(12, theme.radii[effectiveRadiusKey] ?? theme.radii.medium)
    : 0;
  const useContinuousCurve = isSurface && resolvedRadius > 0;

  const resolvedPaddingVertical = itemPadding ?? theme.space[3];
  const resolvedPaddingHorizontal = theme.space[4];

  const defaultKeyExtractor = useCallback(
    (item: T, index: number): string => {
      if (keyExtractor) return keyExtractor(item, index);
      if (item && typeof item === 'object' && 'id' in item) return String((item as any).id);
      return String(index);
    },
    [keyExtractor]
  );

  const itemStyle = useMemo<ViewStyle>(
    () => ({
      paddingVertical: resolvedPaddingVertical,
      paddingHorizontal: resolvedPaddingHorizontal,
    }),
    [resolvedPaddingVertical, resolvedPaddingHorizontal]
  );

  const renderListItem = useCallback(
    (info: { item: T; index: number }) => (
      <RNView style={[styles.item, itemStyle]}>
        {renderItem({
          item: info.item,
          index: info.index,
          key: defaultKeyExtractor(info.item, info.index),
        })}
      </RNView>
    ),
    [itemStyle, renderItem, defaultKeyExtractor]
  );

  const containerSurfaceStyle = useMemo<ViewStyle>(
    () =>
      isSurface
        ? {
            backgroundColor,
            borderRadius: resolvedRadius,
            ...(useContinuousCurve ? { borderCurve: 'continuous' as const } : null),
            borderWidth: 1,
            borderColor,
            overflow: 'hidden',
          }
        : {
            backgroundColor: 'transparent',
          },
    [isSurface, backgroundColor, resolvedRadius, useContinuousCurve, borderColor]
  );

  const dividerStyle = useMemo<ViewStyle>(
    () => ({
      backgroundColor: dividerColor,
      marginHorizontal: resolvedPaddingHorizontal,
    }),
    [dividerColor, resolvedPaddingHorizontal]
  );

  const renderSeparator = useCallback(
    () => <RNView style={[styles.divider, dividerStyle]} />,
    [dividerStyle]
  );

  if (!scrollable) {
    return (
      <RNView style={[styles.container, containerSurfaceStyle, style]}>
        {ListHeaderComponent != null && (
          <RNView style={styles.listHeaderFooter}>{renderSlot(ListHeaderComponent)}</RNView>
        )}
        {data.length === 0
          ? renderSlot(ListEmptyComponent)
          : data.map((item, index) => {
              const key = defaultKeyExtractor(item, index);
              return (
                <React.Fragment key={key}>
                  <RNView style={[styles.item, itemStyle]}>
                    {renderItem({ item, index, key })}
                  </RNView>
                  {showDividers && index < data.length - 1 && (
                    <RNView style={[styles.divider, dividerStyle]} />
                  )}
                </React.Fragment>
              );
            })}
        {ListFooterComponent != null && (
          <RNView style={styles.listHeaderFooter}>{renderSlot(ListFooterComponent)}</RNView>
        )}
      </RNView>
    );
  }

  return (
    <RNView style={[styles.container, containerSurfaceStyle, style]}>
      <Backend
        {...mergedBackendProps}
        data={data as any}
        renderItem={renderListItem as any}
        keyExtractor={defaultKeyExtractor as any}
        style={styles.flatList}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={true}
        ListEmptyComponent={ListEmptyComponent}
        ListHeaderComponent={ListHeaderComponent}
        ListFooterComponent={ListFooterComponent}
        ItemSeparatorComponent={showDividers ? renderSeparator : undefined}
        ListHeaderComponentStyle={styles.listHeaderFooter}
        ListFooterComponentStyle={styles.listHeaderFooter}
      />
    </RNView>
  );
};

FancyList.displayName = 'FancyList';

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  flatList: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
  },
  item: {
    width: '100%',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  listHeaderFooter: {
    padding: 12,
  },
});

export { FancyList };
export type { FancyListProps, FancyListItem, FancyListVariant };
