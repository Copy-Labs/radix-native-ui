/**
 * Opt-in UI-thread motion subpath (`radix-native-ui/reanimated`).
 *
 * Requires optional peer dependencies:
 *   - `react-native-reanimated` (>=3.16 || >=4.0)
 *   - `react-native-gesture-handler` (>=2.20)
 *
 * Every export below is a 100% drop-in replacement for its default counterpart
 * in `radix-native-ui`, sharing identical props, theme tokens, accessibility,
 * reduced-motion handling, and haptics while upgrading gesture tracking and
 * layout transitions to run on the native UI thread at 120Hz.
 */

export {
  Accordion,
  AccordionRoot,
  AccordionItem,
  AccordionHeader,
  AccordionTrigger,
  AccordionContent,
  type AccordionRootProps,
  type AccordionItemProps,
  type AccordionHeaderProps,
  type AccordionTriggerProps,
  type AccordionContentProps,
  type AccordionType,
  type AccordionSize,
} from './Accordion';

export {
  BottomSheet,
  BottomSheetRoot,
  BottomSheetTrigger,
  BottomSheetPortal,
  BottomSheetOverlay,
  BottomSheetContent,
  BottomSheetHandle,
  BottomSheetScrollable,
  BottomSheetTitle,
  BottomSheetDescription,
  BottomSheetFooter,
  BottomSheetClose,
  BottomSheetAction,
  type SnapPoint,
  type BottomSheetRootProps,
  type BottomSheetSafeAreaInsets,
  type BottomSheetTriggerProps,
  type BottomSheetPortalProps,
  type BottomSheetOverlayProps,
  type BottomSheetContentProps,
  type BottomSheetHandleProps,
  type BottomSheetScrollableProps,
  type BottomSheetTitleProps,
  type BottomSheetDescriptionProps,
  type BottomSheetFooterProps,
  type BottomSheetCloseProps,
  type BottomSheetActionProps,
} from './BottomSheet';

export {
  FloatingTabBar,
  type FloatingTabBarRootProps,
  type FloatingTabBarItemProps,
  type FloatingTabBarSize,
  type FloatingTabBarVariant,
  type FloatingTabBarZone,
} from './FloatingTabBar';

export {
  Sidebar,
  SidebarRoot,
  SidebarTrigger,
  SidebarPortal,
  SidebarOverlay,
  SidebarContent,
  SidebarHeader,
  SidebarLabel,
  SidebarItem,
  SidebarSeparator,
  SidebarFooter,
  SidebarMain,
  SidebarBackdrop,
  SidebarContainer,
  type SidePosition,
  type SidebarVariant,
  type SidebarRootProps,
  type SidebarSafeAreaInsets,
  type SidebarTriggerProps,
  type SidebarPortalProps,
  type SidebarOverlayProps,
  type SidebarContentProps,
  type SidebarHeaderProps,
  type SidebarLabelProps,
  type SidebarItemProps,
  type SidebarSeparatorProps,
  type SidebarFooterProps,
  type SidebarMainProps,
  type SidebarBackdropProps,
  type SidebarContainerProps,
} from './Sidebar';

export {
  Slider,
  type SliderProps,
  type SliderValue,
} from './Slider';
