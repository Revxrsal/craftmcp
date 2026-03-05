import { useEffect, useRef, useState } from 'react';
import {
  ContextMenu,
  type ContextMenuItem,
} from '@/components/ui/context-menu.tsx';

export interface ContextMenuState {
  show: boolean;
  x: number;
  y: number;
  targetId: string | null;
}

export function useFileContextMenu() {
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    show: false,
    x: 0,
    y: 0,
    targetId: null,
  });
  const contextMenuRef = useRef<HTMLDivElement | null>(null);

  // Handle clicks outside the context menu to close it
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(e.target as Node)
      ) {
        setContextMenu({ show: false, x: 0, y: 0, targetId: null });
      }
    };

    if (contextMenu.show) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [contextMenu.show]);

  const showContextMenu = (e: React.MouseEvent, targetId: string) => {
    e.preventDefault();
    setContextMenu({
      show: true,
      x: e.clientX,
      y: e.clientY,
      targetId,
    });
  };

  const hideContextMenu = () => {
    setContextMenu({ show: false, x: 0, y: 0, targetId: null });
  };

  return {
    contextMenu,
    contextMenuRef,
    showContextMenu,
    hideContextMenu,
    FileContextMenu: ({
      contextItems,
    }: {
      contextItems: (targetId: string) => ContextMenuItem[];
    }) =>
      contextMenu.show &&
      contextMenu.targetId && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextItems(contextMenu.targetId)}
          menuRef={contextMenuRef}
        />
      ),
  };
}
