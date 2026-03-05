import { Settings, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getName, getVersion } from '@tauri-apps/api/app';
import { ExportDialog } from '@/components/tool-builder/export-dialog-portal.tsx';

const appName = await getName();
const version = await getVersion();

export function Toolbar() {
  return (
    <header className="h-12 bg-toolbar-bg border-b border-border flex items-center justify-between px-4 select-none">
      {/* App Identity */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-foreground/90 flex items-center justify-center">
            <span className="text-[10px] font-bold text-background">MCP</span>
          </div>
          <span className="text-sm font-medium text-foreground/90">
            {appName}
          </span>
        </div>
        <div className="w-px h-4 bg-border" />
        <span className="text-xs text-muted-foreground">v{version}</span>
      </div>

      {/* Global Actions */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={ExportDialog.open}
          className="h-7 px-3 text-xs text-muted-foreground hover:text-foreground hover:bg-accent gap-1.5"
        >
          <Upload className="w-3.5 h-3.5" />
          Export MCP
        </Button>
        <div className="w-px h-4 bg-border mx-1" />
        <a href="/settings">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-accent"
          >
            <Settings className="w-4 h-4" />
            <span className="sr-only">Settings</span>
          </Button>
        </a>
      </div>
    </header>
  );
}
