import { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import { triggerHaptic } from 'radix-native-ui';

/**
 * Bottom-tab wrapper that adds a light haptic when a tab is pressed in.
 *
 * Uses the library's `triggerHaptic` so iOS, Android and the no-expo-haptics
 * fallback all behave consistently with the rest of the component library.
 */
export function HapticTab(props: BottomTabBarButtonProps) {
  return (
    <PlatformPressable
      {...props}
      onPressIn={(ev) => {
        triggerHaptic('impactLight');
        props.onPressIn?.(ev);
      }}
    />
  );
}
