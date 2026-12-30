import React from 'react';
import { type StyleProp, type ViewStyle, type TextStyle, type ImageStyle } from 'react-native';

/**
 * Props for the Slot component
 */
interface SlotProps {
  /**
   * Single child element to clone and merge props onto
   */
  children: React.ReactNode;
  /**
   * Style to merge onto the child
   */
  style?: StyleProp<ViewStyle | TextStyle | ImageStyle>;
  /**
   * Ref to forward to the child
   */
  ref?: React.Ref<any>;
  [key: string]: any;
}

/**
 * Compose multiple React refs so neither the forwarded ref nor the child's ref is dropped.
 */
function composeRefs<T>(...refs: Array<React.Ref<T> | undefined>): React.RefCallback<T> {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref && typeof ref === 'object') {
        (ref as React.MutableRefObject<T | null>).current = node;
      }
    }
  };
}

/**
 * Slot component for React Native
 *
 * Merges props, styles, event handlers, and refs onto the immediate child element.
 */
const Slot = React.forwardRef<any, SlotProps>(
  ({ children, style, ...slotProps }, forwardedRef) => {
    if (!React.isValidElement(children)) {
      console.warn('Slot component expects a single React element as children');
      return null;
    }

    const childProps = (children.props ?? {}) as Record<string, any>;
    const mergedProps: Record<string, any> = { ...slotProps, ...childProps };

    // Compose event handlers (`onPress`, `onLayout`, etc.) so both child and slot handlers run
    for (const propName of Object.keys(slotProps)) {
      const slotPropValue = slotProps[propName];
      const childPropValue = childProps[propName];

      if (/^on[A-Z]/.test(propName)) {
        if (typeof slotPropValue === 'function' && typeof childPropValue === 'function') {
          mergedProps[propName] = (...args: any[]) => {
            childPropValue(...args);
            slotPropValue(...args);
          };
        } else if (typeof slotPropValue === 'function') {
          mergedProps[propName] = slotPropValue;
        }
      }
    }

    // Merge styles: slot style first, then child style (child takes precedence)
    if (style !== undefined || childProps.style !== undefined) {
      mergedProps.style = [style, childProps.style];
    }

    // Compose forwarded ref with child's existing ref
    const childRef = (children as React.ReactElement<any> & { ref?: React.Ref<any> }).ref ?? childProps.ref;
    if (forwardedRef && childRef) {
      mergedProps.ref = composeRefs(forwardedRef, childRef);
    } else if (forwardedRef) {
      mergedProps.ref = forwardedRef;
    }

    return React.cloneElement(children, mergedProps);
  }
);

Slot.displayName = 'Slot';

export { Slot };
export type { SlotProps };
