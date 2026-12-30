import React from 'react';
import { StyleSheet, View as RNView, type ViewProps as RNViewProps } from 'react-native';

export interface ViewProps extends RNViewProps {
  /**
   * Whether to wrap children in a flex row
   */
  wrap?: boolean;
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
  },
});

export const RnView = React.memo(
  React.forwardRef<React.ComponentRef<typeof RNView>, ViewProps>(
    ({ style, wrap, ...rest }, ref) => {
      return (
        <RNView
          ref={ref}
          style={wrap ? [styles.wrap, style] : style}
          {...rest}
        />
      );
    }
  )
);

RnView.displayName = 'RnView';

export default RnView;
