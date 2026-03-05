import { useState } from 'react';
import { Check, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useActions } from '@/hooks/use-action-state.ts';
import { useSimpleDialog } from '@/dialogs/simple-dialog-state.ts';
import { FeedbackButton } from '@/components/feedback-button.tsx';
import { useRegisterMcpClient } from '@/hooks/use-register-mcp-client.ts';
import { useCopyMcpConfig } from '@/hooks/use-copy-mcp-config.ts';

const [useExportDialog, ExportDialog] = useSimpleDialog();

export { ExportDialog };

export function ExportDialogPortal() {
  const { open, close } = useExportDialog();
  const [selectedActionIds, setSelectedActionIds] = useState<Set<string>>(
    new Set()
  );
  const actions = useActions((state) => state.actions);
  const registerMcpClient = useRegisterMcpClient();
  const copyMcpConfig = useCopyMcpConfig();

  const toggleAction = (id: string) => {
    setSelectedActionIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const onRegisterClaude = async () => {
    await registerMcpClient.mutateAsync({ client: 'Claude' });
  };

  const onRegisterWindsurf = async () => {
    await registerMcpClient.mutateAsync({ client: 'Windsurf' });
  };

  const onCopyRemote = async () => {
    await copyMcpConfig.mutateAsync({ option: 'Remote' });
  };

  const onCopyStdio = async () => {
    await copyMcpConfig.mutateAsync({ option: 'Stdio' });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && close()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Export as MCP Server</DialogTitle>
        </DialogHeader>

        {/* Content */}
        <div className="space-y-5">
          <div className="border-t border-border" />

          {/* Actions */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <FeedbackButton
                defaultText="Register to Claude"
                successText="Registered"
                onClick={onRegisterClaude}
              />
              <FeedbackButton
                defaultText="Register to Windsurf"
                successText="Registered"
                onClick={onRegisterWindsurf}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FeedbackButton
                defaultText="Copy Stdio"
                successText="Copied"
                onClick={onCopyStdio}
                variant={'outline'}
              />

              <FeedbackButton
                defaultText="Copy Streamable HTTP"
                successText="Copied"
                onClick={onCopyRemote}
                variant={'outline'}
              />
            </div>
          </div>

          {/* Actions list */}
          <div>
            <label className="block text-sm text-muted-foreground mb-3">
              Select actions to export ({selectedActionIds.size} selected)
            </label>

            <div className="border border-border rounded-md max-h-[280px] overflow-y-auto">
              {actions.map((action) => {
                const isSelected = selectedActionIds.has(action.id);
                const hasPermissions =
                  action.manifest.scope_file_system ||
                  action.manifest.scope_internet ||
                  action.manifest.scope_shell;

                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => toggleAction(action.id)}
                    className={cn(
                      'w-full flex items-start gap-3 px-4 py-3 border-b border-border last:border-0 transition-colors text-left',
                      isSelected
                        ? 'bg-accent/30 hover:bg-accent/40'
                        : 'hover:bg-accent/10'
                    )}
                  >
                    <div
                      className={cn(
                        'w-4 h-4 rounded border flex-shrink-0 mt-0.5 flex items-center justify-center',
                        isSelected
                          ? 'bg-primary border-primary'
                          : 'border-border'
                      )}
                    >
                      {isSelected && (
                        <Check className="w-3 h-3 text-primary-foreground" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium truncate">
                          {action.manifest.name}
                        </span>
                        {hasPermissions && (
                          <Shield className="w-3 h-3 text-warning" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {action.manifest.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={close}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
