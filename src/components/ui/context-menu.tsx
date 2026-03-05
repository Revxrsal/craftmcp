import React from 'react';
import { cn } from '@/lib/utils';

export interface ContextMenuItem {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  variant?: 'default' | 'destructive';
  divider?: boolean;
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  menuRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
}

export function ContextMenu({
  x,
  y,
  items,
  menuRef,
  className,
}: ContextMenuProps) {
  return (
    <div
      ref={menuRef}
      style={{
        position: 'fixed',
        left: x,
        top: y,
      }}
      className={cn(
        'z-50 min-w-[180px] bg-popover border border-border rounded-md shadow-lg py-1',
        className
      )}
    >
      {items.map((item, index) => (
        <React.Fragment key={index}>
          {item.divider && <div className="h-px bg-border my-1" />}
          {!item.divider && (
            <button
              type="button"
              onClick={item.onClick}
              className={cn(
                'w-full text-left px-3 py-2 text-sm transition-colors flex items-center gap-3',
                item.variant === 'destructive'
                  ? 'text-destructive hover:bg-destructive/10'
                  : 'text-foreground hover:bg-accent'
              )}
            >
              {item.icon && <span className="w-4 h-4">{item.icon}</span>}
              {item.label}
            </button>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
