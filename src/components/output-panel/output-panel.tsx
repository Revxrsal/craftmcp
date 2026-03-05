import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Terminal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useOutputPanel } from '@/hooks/use-output-panel.ts';
import { useEditorState } from '@/app-state/use-editor-state.ts';
import { LoggedEntry } from '@/components/output-panel/log-entry.tsx';

export function OutputPanel() {
  const logs = useOutputPanel((state) => state.logs);
  const clear = useOutputPanel((state) => state.clear);
  const isExpanded = useEditorState((state) => state.outputPanelExpanded);
  const height = useEditorState((state) => state.outputPanelHeight);
  const setEditorState = useEditorState((state) => state.set);
  const [isResizing, setIsResizing] = useState(false);
  const startYRef = useRef(0);
  const startHeightRef = useRef(0);

  const logsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaY = startYRef.current - e.clientY;
      const newHeight = Math.max(
        100,
        Math.min(600, startHeightRef.current + deltaY)
      );
      setEditorState({ outputPanelHeight: newHeight });
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    startYRef.current = e.clientY;
    startHeightRef.current = height;
  };

  // autoscroll to bottom whenever logs change
  useEffect(() => {
    const container = logsContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [logs]);

  if (!isExpanded) {
    return (
      <div className="h-8 bg-toolbar-bg border-t border-border flex items-center justify-between px-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Terminal className="w-3.5 h-3.5" />
          <span>Output</span>
          {logs.length > 0 && (
            <span className="text-muted-foreground/50">({logs.length})</span>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setEditorState({ outputPanelExpanded: true })}
          className="h-5 w-5 text-muted-foreground hover:text-foreground"
        >
          <ChevronUp className="w-3.5 h-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div
      className="bg-toolbar-bg border-t border-border flex flex-col relative"
      style={{ height }}
    >
      {/* Resize Handle */}
      <div
        onMouseDown={handleMouseDown}
        className={cn(
          'absolute top-0 left-0 right-0 h-1 cursor-ns-resize hover:bg-ring/50 transition-colors group',
          isResizing && 'bg-ring'
        )}
      >
        <div className="absolute top-0 left-0 right-0 h-1 -translate-y-1/2" />
      </div>

      {/* Header */}
      <div className="h-8 px-3 flex items-center justify-between border-b border-border flex-shrink-0">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Terminal className="w-3.5 h-3.5" />
          <span>Output</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={clear}
            className="h-5 w-5 text-muted-foreground hover:text-foreground"
          >
            <X className="w-3.5 h-3.5" />
            <span className="sr-only">Clear output</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setEditorState({ outputPanelExpanded: false })}
            className="h-5 w-5 text-muted-foreground hover:text-foreground"
          >
            <ChevronDown className="w-3.5 h-3.5" />
            <span className="sr-only">Collapse</span>
          </Button>
        </div>
      </div>

      {/* Logs */}
      <div
        ref={logsContainerRef}
        className="flex-1 overflow-y-auto font-mono text-xs p-2 space-y-0.5"
      >
        {logs.length === 0 ? (
          <div className="text-muted-foreground/50 p-2">No output yet</div>
        ) : (
          logs.map((log, index) => <LoggedEntry key={index} log={log} />)
        )}
      </div>
    </div>
  );
}
