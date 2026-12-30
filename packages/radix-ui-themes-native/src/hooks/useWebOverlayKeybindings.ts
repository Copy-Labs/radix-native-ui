import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

/**
 * Web-only keyboard ergonomics for open overlays (Dialog, AlertDialog,
 * Popover, DropdownMenu, Select, ContextMenu, Tooltip, BottomSheet, Sidebar).
 *
 * Closes the active overlay when the user presses Escape on web.
 * Complete no-op on iOS and Android (zero native overhead).
 */
export const useWebOverlayKeybindings = (
  open: boolean,
  onClose: () => void,
  enabled: boolean = true
): void => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (Platform.OS !== 'web' || !open || !enabled || typeof window === 'undefined') {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, enabled]);
};

export default useWebOverlayKeybindings;
