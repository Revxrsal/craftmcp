import { FolderOpen, Globe, Shield, Terminal } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useActions } from '@/hooks/use-action-state.ts';
import { useEditorState } from '@/app-state/use-editor-state.ts';
import { Section } from '@/components/inspector-panel/inspector-section.tsx';
import { PermissionRow } from '@/components/inspector-panel/permission-row.tsx';

export function InspectorPanel() {
  const actionId = useEditorState((state) => state.selectedAction);
  const updateManifest = useActions((state) => state.updateManifest);
  const manifest = useActions(
    (state) => state.actions.find((a) => a.id === actionId)?.manifest
  );
  if (!actionId || !manifest) {
    return null;
  }
  return (
    <aside className="w-72 bg-inspector-bg border-l border-border flex flex-col select-none overflow-y-auto">
      {/* Header */}
      <div className="h-10 px-4 flex items-center border-b border-border">
        <span className="text-xs font-medium text-foreground/70 uppercase tracking-wider">
          Properties
        </span>
      </div>

      {/* Identity Section */}
      <Section title="Identity">
        <div className="space-y-4">
          <div className="flex-1 pb-2">
            <div className="flex items-center justify-between mb-1">
              <Label htmlFor="ai-exposed" className="block text-xs mb-1.5">
                Enabled
              </Label>
              <Switch
                id="ai-exposed"
                checked={manifest.exposed}
                onCheckedChange={(checked) =>
                  updateManifest(actionId, { exposed: checked })
                }
              />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              AI clients can discover and call this action
            </p>
          </div>
          {manifest.exposed && (
            <>
              <div>
                <Label htmlFor="action-name" className="block text-xs mb-1.5">
                  Name
                </Label>
                <input
                  id="action-name"
                  type="text"
                  value={manifest.name}
                  onChange={(e) =>
                    updateManifest(actionId, { name: e.target.value })
                  }
                  className="w-full bg-input border border-border rounded px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              <div>
                <Label
                  htmlFor="action-description"
                  className="block text-xs mb-1.5"
                >
                  Description{' '}
                  <span className="font-normal text-muted-foreground">
                    (shown to AI)
                  </span>
                </Label>
                <textarea
                  id="action-description"
                  value={manifest.description}
                  onChange={(e) =>
                    updateManifest(actionId, {
                      description: e.target.value,
                    })
                  }
                  rows={4}
                  className="w-full bg-input border border-border rounded px-3 py-2 text-sm text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-ring leading-relaxed"
                />
              </div>
            </>
          )}
        </div>
      </Section>
      {manifest.exposed && (
        <>
          {/* Permissions Section */}
          <Section title="Permissions">
            <div className="space-y-3">
              <PermissionRow
                icon={<FolderOpen className="w-4 h-4" />}
                label="File System"
                description="Read and write files and directories"
                checked={manifest.scope_file_system}
                onCheckedChange={async (checked) => {
                  await updateManifest(actionId, {
                    scope_file_system: checked,
                  });
                }}
              />
              <PermissionRow
                icon={<Globe className="w-4 h-4" />}
                label="Internet"
                description="Access the internet"
                checked={manifest.scope_internet}
                onCheckedChange={(checked) =>
                  updateManifest(actionId, { scope_internet: checked })
                }
              />
              <PermissionRow
                icon={<Terminal className="w-4 h-4" />}
                label="Shell"
                description="Execute system commands"
                checked={manifest.scope_shell}
                onCheckedChange={(checked) =>
                  updateManifest(actionId, { scope_shell: checked })
                }
              />
            </div>
          </Section>

          {/* Safety Section */}
          <Section title="Safety">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="mt-1">
                  <Shield className="w-4 h-4 text-warning" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <Label
                      htmlFor="requires-confirmation"
                      className="text-sm text-foreground"
                    >
                      Require Confirmation
                    </Label>
                    <Switch
                      id="requires-confirmation"
                      checked={manifest.confirm_before_run}
                      onCheckedChange={(checked) =>
                        updateManifest(actionId, {
                          confirm_before_run: checked,
                        })
                      }
                    />
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    User must approve before execution
                  </p>
                </div>
              </div>
            </div>
          </Section>
        </>
      )}
    </aside>
  );
}
