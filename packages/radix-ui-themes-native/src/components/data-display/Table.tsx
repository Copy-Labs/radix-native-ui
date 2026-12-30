import React, {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
  type ComponentRef,
} from 'react';
import type { SizeInput } from '../../utils/size';
import { StyleSheet, type StyleProp, ViewStyle, ScrollView, View } from 'react-native';
import { Text } from '../typography';
import { useTheme, useThemeMode } from '../../hooks/useTheme';
import { getGrayAlpha } from '../../theme/color-helpers';
import type { RadiusSize } from '../../theme';

// ============================================================================
// Types
// ============================================================================

type TableSize = SizeInput<1 | 2 | 3>;
type TableVariant = 'surface' | 'ghost';

// ============================================================================
// Table Context
// ============================================================================

interface TableContextValue {
  size: TableSize;
  variant: TableVariant;
  isRoot: boolean;
}

const TableContext = createContext<TableContextValue | null>(null);

const useTableContext = () => {
  const context = useContext(TableContext);
  if (!context) {
    throw new Error('Table sub-components must be used within Table.Root');
  }
  return context;
};

// ============================================================================
// Table.Root
// ============================================================================

interface TableRootProps {
  /**
   * Table content
   */
  children: ReactNode;
  /**
   * Size variant
   * @default '2'
   */
  size?: TableSize;
  /**
   * Visual style variant (matches Radix Web)
   * - `'surface'`: Elevated card background with crisp outer border and continuous squircle corners
   * - `'ghost'`: Borderless transparent table
   * @default 'surface'
   */
  variant?: TableVariant;
  /**
   * Corner radius override (applies to `'surface'` variant)
   */
  radius?: RadiusSize;
  /**
   * Enable horizontal scrolling
   * @default true
   */
  scrollable?: boolean;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

const TableRoot = React.forwardRef<
  ComponentRef<typeof View>,
  TableRootProps
>(
  (
    {
      children,
      size = '2',
      variant = 'surface',
      radius,
      scrollable = true,
      style,
    },
    ref
  ) => {
    const theme = useTheme();
    const mode = useThemeMode();
    const isDark = mode === 'dark';
    const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;

    const isSurface = variant === 'surface';
    const effectiveRadiusKey = radius ?? theme.radius;
    const resolvedRadius = isSurface
      ? effectiveRadiusKey === 'none'
        ? 0
        : effectiveRadiusKey === 'full'
          ? theme.radii.large
          : Math.max(12, theme.radii[effectiveRadiusKey] ?? theme.radii.medium)
      : 0;
    const useContinuousCurve = isSurface && resolvedRadius > 0;

    const tableStyle = useMemo<ViewStyle>(
      () =>
        isSurface
          ? {
              borderRadius: resolvedRadius,
              ...(useContinuousCurve ? { borderCurve: 'continuous' as const } : null),
              borderWidth: 1,
              borderColor: isDark ? grayScale[5] : grayScale[4],
              overflow: 'hidden',
              backgroundColor: isDark ? grayScale[2] : '#ffffff',
            }
          : {
              backgroundColor: 'transparent',
            },
      [isSurface, resolvedRadius, useContinuousCurve, isDark, grayScale]
    );

    const contextValue = useMemo<TableContextValue>(
      () => ({
        size,
        variant,
        isRoot: true,
      }),
      [size, variant]
    );

    const content = (
      <TableContext.Provider value={contextValue}>
        <View ref={ref} style={[styles.root, tableStyle, style]}>
          {children}
        </View>
      </TableContext.Provider>
    );

    if (scrollable) {
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {content}
        </ScrollView>
      );
    }

    return content;
  }
);

TableRoot.displayName = 'Table.Root';

// ============================================================================
// Table.Header
// ============================================================================

interface TableHeaderProps {
  /**
   * Header row content
   */
  children: ReactNode;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

const TableHeader = React.forwardRef<
  ComponentRef<typeof View>,
  TableHeaderProps
>(({ children, style }, ref) => {
  const { variant } = useTableContext();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const grayAlpha = getGrayAlpha(theme, mode);

  return (
    <View
      ref={ref}
      style={[
        styles.header,
        {
          backgroundColor:
            variant === 'surface'
              ? isDark
                ? grayAlpha['3']
                : grayAlpha['2']
              : 'transparent',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
});

TableHeader.displayName = 'Table.Header';

// ============================================================================
// Table.Body
// ============================================================================

interface TableBodyProps {
  /**
   * Body rows content
   */
  children: ReactNode;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

const TableBody = React.forwardRef<
  ComponentRef<typeof View>,
  TableBodyProps
>(({ children, style }, ref) => {
  const { variant } = useTableContext();

  return (
    <View
      ref={ref}
      style={[
        styles.body,
        // Clip the last row's trailing hairline against the outer surface border
        variant === 'surface' ? { marginBottom: -StyleSheet.hairlineWidth } : null,
        style,
      ]}
    >
      {children}
    </View>
  );
});

TableBody.displayName = 'Table.Body';

// ============================================================================
// Table.Row
// ============================================================================

interface TableRowProps {
  /**
   * Row cells content
   */
  children: ReactNode;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

const TableRow = React.forwardRef<
  ComponentRef<typeof View>,
  TableRowProps
>(({ children, style }, ref) => {
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const grayAlpha = getGrayAlpha(theme, mode);

  return (
    <View
      ref={ref}
      style={[
        styles.row,
        {
          flex: 1,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: isDark ? grayAlpha['5'] : grayAlpha['4'],
        },
        style,
      ]}
    >
      {children}
    </View>
  );
});

TableRow.displayName = 'Table.Row';

// ============================================================================
// Table.ColumnHeaderCell
// ============================================================================

interface TableColumnHeaderCellProps {
  /**
   * Cell content
   */
  children: ReactNode;
  /**
   * Column width (matches `Table.Cell`'s `width` for pixel-exact alignment)
   */
  width?: number | string;
  /**
   * Text alignment
   * @default 'left'
   */
  align?: 'left' | 'center' | 'right';
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

const TableColumnHeaderCell = React.forwardRef<
  ComponentRef<typeof View>,
  TableColumnHeaderCellProps
>(({ children, width, align = 'left', style }, ref) => {
  const context = useTableContext();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;

  const numericSize = Number(context.size);
  const padding =
    numericSize === 1
      ? { paddingVertical: theme.space[2], paddingHorizontal: theme.space[3] }
      : numericSize === 3
        ? { paddingVertical: theme.space[4], paddingHorizontal: theme.space[5] }
        : { paddingVertical: theme.space[3], paddingHorizontal: theme.space[4] };

  const fontSpec =
    numericSize === 1
      ? theme.typography.fontSizes[1]
      : numericSize === 3
        ? theme.typography.fontSizes[3]
        : theme.typography.fontSizes[2];

  const alignStyle = {
    left: 'flex-start' as const,
    center: 'center' as const,
    right: 'flex-end' as const,
  };

  const isPlainText = typeof children === 'string' || typeof children === 'number';

  return (
    <View
      ref={ref}
      style={[
        styles.cell,
        width !== undefined ? { width: width as any, flex: 0, flexShrink: 0 } : null,
        {
          alignItems: alignStyle[align],
          justifyContent: 'center',
          ...padding,
        },
        style,
      ]}
    >
      {isPlainText ? (
        <Text
          weight="semibold"
          style={{
            color: grayScale[12],
            fontSize: fontSpec.fontSize,
            lineHeight: fontSpec.lineHeight,
          }}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
});

TableColumnHeaderCell.displayName = 'Table.ColumnHeaderCell';

// ============================================================================
// Table.Cell
// ============================================================================

interface TableCellProps {
  /**
   * Cell content
   */
  children: ReactNode;
  /**
   * Column width (pair with `Table.ColumnHeaderCell`'s `width` for fixed-width columns)
   */
  width?: number | string;
  /**
   * Text alignment
   * @default 'left'
   */
  align?: 'left' | 'center' | 'right';
  /**
   * Use tabular numerals (`tabular-nums`) for prices, counts, percentages, and IDs
   * @default false
   */
  tabularNums?: boolean;
  /**
   * Custom style
   */
  style?: StyleProp<ViewStyle>;
}

const TableCell = React.forwardRef<
  ComponentRef<typeof View>,
  TableCellProps
>(({ children, width, align = 'left', tabularNums = false, style }, ref) => {
  const context = useTableContext();
  const theme = useTheme();
  const mode = useThemeMode();
  const isDark = mode === 'dark';
  const grayScale = isDark ? theme.colors.gray.dark : theme.colors.gray;

  const numericSize = Number(context.size);
  const padding =
    numericSize === 1
      ? { paddingVertical: theme.space[2], paddingHorizontal: theme.space[3] }
      : numericSize === 3
        ? { paddingVertical: theme.space[4], paddingHorizontal: theme.space[5] }
        : { paddingVertical: theme.space[3], paddingHorizontal: theme.space[4] };

  const fontSpec =
    numericSize === 1
      ? theme.typography.fontSizes[1]
      : numericSize === 3
        ? theme.typography.fontSizes[3]
        : theme.typography.fontSizes[2];

  const alignStyle = {
    left: 'flex-start' as const,
    center: 'center' as const,
    right: 'flex-end' as const,
  };

  const isPlainText = typeof children === 'string' || typeof children === 'number';

  return (
    <View
      ref={ref}
      style={[
        styles.cell,
        width !== undefined ? { width: width as any, flex: 0, flexShrink: 0 } : null,
        {
          alignItems: alignStyle[align],
          justifyContent: 'center',
          ...padding,
        },
        style,
      ]}
    >
      {isPlainText ? (
        <Text
          tabularNums={tabularNums}
          style={{
            color: grayScale[11],
            fontSize: fontSpec.fontSize,
            lineHeight: fontSpec.lineHeight,
          }}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
});

TableCell.displayName = 'Table.Cell';

// ============================================================================
// Styles
// ============================================================================

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  root: {
    minWidth: '100%',
  },
  header: {
    flexDirection: 'row',
    minHeight: 44,
  },
  body: {
    flexDirection: 'column',
  },
  row: {
    flexDirection: 'row',
    minHeight: 44,
  },
  cell: {
    flex: 1,
    minWidth: 80,
  },
});

// ============================================================================
// Compound Component Export
// ============================================================================

interface TableCompoundComponent {
  Root: typeof TableRoot;
  Header: typeof TableHeader;
  Body: typeof TableBody;
  Row: typeof TableRow;
  ColumnHeaderCell: typeof TableColumnHeaderCell;
  Cell: typeof TableCell;
}

const Table = {
  Root: TableRoot,
  Header: TableHeader,
  Body: TableBody,
  Row: TableRow,
  ColumnHeaderCell: TableColumnHeaderCell,
  Cell: TableCell,
} as TableCompoundComponent;

export { Table };
export type {
  TableRootProps,
  TableHeaderProps,
  TableBodyProps,
  TableRowProps,
  TableColumnHeaderCellProps,
  TableCellProps,
  TableSize,
  TableVariant,
};
