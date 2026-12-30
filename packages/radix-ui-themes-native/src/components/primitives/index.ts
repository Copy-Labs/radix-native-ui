// Primitives barrel export
// These are the foundational React Native components that all other components build upon

export { RnView as View, type ViewProps } from './View';
export { RnText as PrimitiveText, type TextProps as PrimitiveTextProps } from './Text';
export { RnPressable as Pressable, type PressableProps } from './Pressable';
export { RnTouchableOpacity as TouchableOpacity, type TouchableOpacityProps } from './TouchableOpacity';
export { RnTouchableHighlight as TouchableHighlight, type TouchableHighlightProps } from './TouchableHighlight';
export { RnImage as Image, type ImageProps } from './Image';
export { RnTextInput as TextInput, type TextInputProps } from './TextInput';
export { RnScrollView as ScrollView, type ScrollViewProps } from './ScrollView';
export { RnFlatList as FlatList, type FlatListProps } from './FlatList';
export { RnActivityIndicator as ActivityIndicator, type ActivityIndicatorProps } from './ActivityIndicator';
export { AnimatedPressable, type AnimatedPressableProps } from './AnimatedPressable';
export {
  SurfaceBackdrop,
  useResolvedSurfaceMaterial,
  type SurfaceBackdropProps,
} from './SurfaceBackdrop';
