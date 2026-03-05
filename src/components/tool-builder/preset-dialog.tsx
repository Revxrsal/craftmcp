import React, { useState } from 'react';
import SyntaxHighlighter from 'react-syntax-highlighter';
import { FolderOpen, Globe, Search, Terminal, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useSimpleDialog } from '@/dialogs/simple-dialog-state.ts';
import { useActions } from '@/hooks/use-action-state.ts';
import { commands } from '@/gen/bindings.ts';
import { useSettings } from '@/app-state/app-settings.ts';
import { vs, vs2015 } from 'react-syntax-highlighter/dist/cjs/styles/hljs';
import { useIsDark } from '@/app-state/preferences-state.ts';

const PRESET_ACTIONS = await commands.getPresets();
const PRESET_ACTIONS_ENTRIES = Object.entries(await commands.getPresets());

const [usePresetDialog, PresetDialog] = useSimpleDialog();

export { PresetDialog };

export function PresetsDialogPortal() {
  const isDark = useIsDark();
  const codeFont = useSettings((state) => state.code_font);
  const codeFontSize = useSettings((state) => state.code_font_size);
  const lineHeight = useSettings((state) => state.line_height);
  const { open, close } = usePresetDialog();
  const [searchQuery, setSearchQuery] = useState('');
  const createActionFromPreset = useActions(
    (state) => state.createActionFromPreset
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    PRESET_ACTIONS_ENTRIES[0][0]!
  );

  const filteredPresets = PRESET_ACTIONS_ENTRIES.filter(([_, preset]) => {
    if (!preset) return false;
    return (
      preset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      preset.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const selectedPreset = PRESET_ACTIONS[selectedPresetId] ?? null;

  const onSelectPreset = async () => {
    if (!selectedPresetId) {
      return;
    }
    await createActionFromPreset(selectedPresetId);
    close();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && close()}>
      <DialogContent className="min-w-1/2 p-0 h-[600px]">
        <DialogHeader className="px-6 py-4 border-b border-border">
          <DialogTitle>Action Presets</DialogTitle>
        </DialogHeader>

        {/* Search */}
        <div className="px-6 py-3 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search presets..."
              className="w-full h-9 pl-9 pr-3 bg-input border border-border rounded text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>

        {/* Content */}
        <div id="presets-container" className="flex flex-1 overflow-hidden">
          {/* Left */}
          <div className="overflow-y-auto border-r border-border w-1/2">
            <div className="p-3 space-y-1">
              {filteredPresets.map(([id, preset]) => {
                if (!preset) {
                  return null;
                }
                return (
                  <button
                    key={id}
                    onClick={() => setSelectedPresetId(id)}
                    className={cn(
                      'w-full text-left px-3 py-2.5 rounded transition-colors',
                      selectedPresetId === id
                        ? 'bg-accent text-accent-foreground'
                        : 'hover:bg-accent/50'
                    )}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Zap className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-sm font-medium">{preset.name}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right */}
          <div className="flex-1 overflow-y-auto p-6">
            {selectedPreset ? (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold mb-2">
                    {selectedPreset.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {selectedPreset.description}
                  </p>
                </div>

                {/* Permissions */}
                <div>
                  <h4 className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">
                    Permissions
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedPreset.scope_file_system && (
                      <Permission icon={FolderOpen} label="File System" />
                    )}
                    {selectedPreset.scope_internet && (
                      <Permission icon={Globe} label="Internet" />
                    )}
                    {selectedPreset.scope_shell && (
                      <Permission icon={Terminal} label="Shell" destructive />
                    )}
                  </div>
                </div>

                {/* Code */}
                <div>
                  <h4 className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">
                    Code Preview
                  </h4>
                  <pre className="bg-editor-bg border border-border rounded text-xs font-mono overflow-x-auto">
                    <SyntaxHighlighter
                      style={isDark ? vs2015 : vs}
                      language="typescript"
                      wrapLines={true}
                      showLineNumbers={true}
                      customStyle={{
                        fontSize: `${codeFontSize}px`,
                        lineHeight: `${lineHeight}`,
                        fontFamily: codeFont,
                      }}
                    >
                      {selectedPreset.code}
                    </SyntaxHighlighter>
                  </pre>
                </div>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center">
                <p className="text-sm text-muted-foreground">
                  Select a preset to preview
                </p>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border">
          <Button variant="ghost" size="sm" onClick={close}>
            Cancel
          </Button>
          <Button size="sm" onClick={onSelectPreset} disabled={!selectedPreset}>
            Add preset
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* small helper */
function Permission({
  icon: Icon,
  label,
  destructive,
}: {
  icon: React.ElementType;
  label: string;
  destructive?: boolean;
}) {
  return (
    <span
      className={cn(
        'px-2.5 py-1 text-xs rounded flex items-center gap-1.5',
        destructive
          ? 'bg-destructive/15 text-destructive'
          : 'bg-warning/15 text-warning'
      )}
    >
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}
