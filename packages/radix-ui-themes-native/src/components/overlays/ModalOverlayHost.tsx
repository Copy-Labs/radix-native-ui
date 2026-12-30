import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Modal, StyleSheet, View, type ModalProps } from 'react-native';

// ============================================================================
// Global active modal host stack (zero-dep, prevents duplicate ToastViewports
// and guarantees Toasts always render above open Modals on iOS, Android, & Web)
// ============================================================================

const activeHostStack: string[] = [];
const stackListeners = new Set<() => void>();

function notifyStackListeners() {
  stackListeners.forEach((listener) => listener());
}

function registerModalHost(id: string) {
  if (!activeHostStack.includes(id)) {
    activeHostStack.push(id);
    notifyStackListeners();
  }
}

function unregisterModalHost(id: string) {
  const idx = activeHostStack.indexOf(id);
  if (idx >= 0) {
    activeHostStack.splice(idx, 1);
    notifyStackListeners();
  }
}

function getTopMostModalHostId(): string | null {
  return activeHostStack.length > 0 ? activeHostStack[activeHostStack.length - 1] : null;
}

/**
 * Returns true whenever at least one ModalOverlayHost (BottomSheet, Dialog,
 * AlertDialog) is currently open. Used by RootToastHost so the root
 * ToastViewport yields to the active Modal's top-layer ToastViewport.
 */
export function useHasActiveModalHost(): boolean {
  const [hasActive, setHasActive] = useState(() => activeHostStack.length > 0);

  useEffect(() => {
    const sync = () => setHasActive(activeHostStack.length > 0);
    stackListeners.add(sync);
    sync();
    return () => {
      stackListeners.delete(sync);
    };
  }, []);

  return hasActive;
}

// ============================================================================
// Toast Overlay Renderer Context (provided by RootToastHost, no circular import)
// ============================================================================

export const ToastOverlayRendererContext = createContext<(() => ReactNode) | null>(null);

// ============================================================================
// ModalOverlayHost Context (allows nested Select / Popover / Menus inside a
// BottomSheet or Dialog to render in the active Modal's top layer instead of
// spawning a conflicting second native <Modal>)
// ============================================================================

interface ModalOverlayHostContextValue {
  mountOverlay: (id: string, node: ReactNode) => void;
  unmountOverlay: (id: string) => void;
}

const ModalOverlayHostContext = createContext<ModalOverlayHostContextValue | null>(null);

export function useModalOverlayHost(): ModalOverlayHostContextValue | null {
  return useContext(ModalOverlayHostContext);
}

interface ModalOverlayHostProps {
  /** Whether the enclosing Modal is currently visible/open. */
  active: boolean;
  children: ReactNode;
}

/**
 * Wraps the children of Modal-backed containers (BottomSheet, Dialog, AlertDialog)
 * so that:
 * 1. Nested overlays (Select, Popover, DropdownMenu, ContextMenu) render reliably
 *    above the sheet/dialog on iOS and Android without spawning a second native Modal.
 * 2. Active Toasts render above the open Modal rather than behind it.
 */
export const ModalOverlayHost: React.FC<ModalOverlayHostProps> = ({ active, children }) => {
  const hostId = useId();
  const renderToastOverlay = useContext(ToastOverlayRendererContext);
  const [overlays, setOverlays] = useState<Array<{ id: string; node: ReactNode }>>([]);
  const [topMostId, setTopMostId] = useState<string | null>(() => getTopMostModalHostId());

  useEffect(() => {
    const sync = () => setTopMostId(getTopMostModalHostId());
    stackListeners.add(sync);
    if (active) {
      registerModalHost(hostId);
    } else {
      unregisterModalHost(hostId);
    }
    sync();
    return () => {
      stackListeners.delete(sync);
      unregisterModalHost(hostId);
    };
  }, [active, hostId]);

  const mountOverlay = useCallback((id: string, node: ReactNode) => {
    setOverlays((prev) => {
      const idx = prev.findIndex((entry) => entry.id === id);
      if (idx >= 0) {
        const next = prev.slice();
        next[idx] = { id, node };
        return next;
      }
      return [...prev, { id, node }];
    });
  }, []);

  const unmountOverlay = useCallback((id: string) => {
    setOverlays((prev) => {
      if (!prev.some((entry) => entry.id === id)) return prev;
      return prev.filter((entry) => entry.id !== id);
    });
  }, []);

  const hostContextValue = useMemo<ModalOverlayHostContextValue>(
    () => ({ mountOverlay, unmountOverlay }),
    [mountOverlay, unmountOverlay]
  );

  const isTopMost = active && topMostId === hostId;

  return (
    <ModalOverlayHostContext.Provider value={hostContextValue}>
      {children}
      {overlays.length > 0 && (
        <View pointerEvents="box-none" style={styles.nestedOverlayLayer}>
          {overlays.map((entry) => (
            <React.Fragment key={entry.id}>{entry.node}</React.Fragment>
          ))}
        </View>
      )}
      {isTopMost && renderToastOverlay ? (
        <View pointerEvents="box-none" style={styles.toastLayer}>
          {renderToastOverlay()}
        </View>
      ) : null}
    </ModalOverlayHostContext.Provider>
  );
};

// ============================================================================
// OverlayPortal — smart portal for Select, Popover, DropdownMenu, ContextMenu.
// Renders inside the enclosing ModalOverlayHost when nested inside a BottomSheet
// or Dialog, or falls back to a standard React Native <Modal> at root level.
// ============================================================================

export interface OverlayPortalProps {
  open: boolean;
  children: ReactNode;
  animationType?: ModalProps['animationType'];
  onRequestClose?: () => void;
  hardwareAccelerated?: boolean;
}

export const OverlayPortal: React.FC<OverlayPortalProps> = ({
  open,
  children,
  animationType = 'fade',
  onRequestClose,
  hardwareAccelerated,
}) => {
  const host = useModalOverlayHost();
  const portalId = useId();

  useEffect(() => {
    if (!host) return;
    if (open) {
      host.mountOverlay(portalId, children);
    } else {
      host.unmountOverlay(portalId);
    }
    return () => {
      host.unmountOverlay(portalId);
    };
  }, [host, open, portalId, children]);

  if (host) {
    return null;
  }

  return (
    <Modal
      transparent
      visible={open}
      animationType={animationType}
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onRequestClose ?? (() => {})}
      {...(hardwareAccelerated !== undefined ? { hardwareAccelerated } : null)}
    >
      {children}
    </Modal>
  );
};

const styles = StyleSheet.create({
  nestedOverlayLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9000,
    elevation: 9000,
  },
  toastLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
});
