import { useEffect, useRef, useState } from 'react';
import { Edit3, Folder, LayoutTemplate, Plus, Trash2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useActions } from '@/hooks/use-action-state.ts';
import { useEditorState } from '@/app-state/use-editor-state.ts';
import { useOutputPanel } from '@/hooks/use-output-panel.ts';
import { useFileContextMenu } from '@/hooks/use-file-context-menu.tsx';
import { type ContextMenuItem } from '@/components/ui/context-menu.tsx';
import { commands } from '@/gen/bindings.ts';
import { toast } from 'sonner';
import { AlertDialogs } from '@/dialogs/dialog.tsx';
import { McpStatusIndicator } from '@/components/action-sidebar/mcp-status-indicator.tsx';
import { PresetDialog } from '@/components/tool-builder/preset-dialog.tsx';
import { useHotkeys } from 'react-hotkeys-hook';
import { useSettings } from '@/app-state/app-settings.ts';

export function ActionsSidebar() {
  const { actions, createAction, updateManifest, deleteAction } = useActions();
  const log = useOutputPanel((state) => state.log);
  const { FileContextMenu, showContextMenu, hideContextMenu } =
    useFileContextMenu();
  const renamingAction = useEditorState((state) => state.renamingAction);
  const selectedActionId = useEditorState((state) => state.selectedAction);
  const setEditorState = useEditorState((state) => state.set);
  const [renameValue, setRenameValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const newKeyBind = useSettings((state) => state.kb_new_action);
  const onPressCreate = async () => {
    const action = await createAction('New Action');
    setEditorState({ renamingAction: action.id });
    log('Success', 'Created new action');
  };
  useHotkeys(newKeyBind, onPressCreate, [newKeyBind]);

  const onPressDelete = async (id: string) => {
    const confirm = await AlertDialogs.confirm({
      title: 'Are you sure?',
      description:
        'Are you sure you want to delete this action? This cannot be undone!',
    });
    if (!confirm) {
      return;
    }
    await deleteAction(id);
    if (selectedActionId === id) {
      setEditorState({ selectedAction: null });
    }
    log('Success', 'Deleted action');
  };

  useEffect(() => {
    if (renamingAction) {
      const action = actions.find((a) => a.id === renamingAction);
      if (action) {
        setEditorState({ renamingAction: action.id });
        setRenameValue(action.manifest.name);
      }
    }
  }, [renamingAction, actions]);

  useEffect(() => {
    if (renamingAction && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [renamingAction]);

  const handleRename = (actionId: string) => {
    const action = actions.find((a) => a.id === actionId);
    if (action) {
      setEditorState({ renamingAction: actionId });
      setRenameValue(action.manifest.name);
    }
    hideContextMenu();
  };

  const handleRenameSubmit = async () => {
    const newName = renameValue.trim();
    if (renamingAction && newName) {
      // Check for duplicates
      const isDuplicate = actions.some(
        (a) =>
          a.id !== renamingAction &&
          a.manifest.name.toLowerCase() === newName.toLowerCase()
      );

      if (isDuplicate) {
        toast.warning('Warning: Duplicate action names');
      }
      await updateManifest(renamingAction, { name: newName });
      setEditorState({
        renamingAction: null,
        selectedAction: renamingAction,
      });
      log('Info', `Renamed action to "${newName}"`);
      setRenameValue('');
    } else {
      setEditorState({ renamingAction: null });
      setRenameValue('');
    }
  };

  const handleRenameCancel = () => {
    setEditorState({ renamingAction: null });
    setRenameValue('');
  };

  const handleDelete = async (actionId: string) => {
    await onPressDelete(actionId);
    hideContextMenu();
  };

  const handleDoubleClick = (actionId: string) => {
    handleRename(actionId);
  };

  // Define context menu items
  const getContextMenuItems = (actionId: string): ContextMenuItem[] => [
    {
      label: 'Rename',
      icon: <Edit3 className="w-4 h-4" />,
      onClick: () => handleRename(actionId),
    },
    {
      label: 'Show in Explorer',
      icon: <Folder className="w-4 h-4" />,
      onClick: async () => {
        const action = actions.find((a) => a.id === actionId);
        if (!action) return;
        const resp = await commands.revealFile(action.code_path);
        if (resp.status === 'error') {
          toast.error(`Failed to reveal file in explorer: ${resp.error}`);
          return;
        }
      },
    },
    {
      label: '',
      onClick: () => {},
      divider: true,
    },
    {
      label: 'Delete',
      icon: <Trash2 className="w-4 h-4" />,
      onClick: () => handleDelete(actionId),
      variant: 'destructive',
    },
  ];

  return (
    <>
      <aside className="w-56 bg-sidebar border-r border-sidebar-border flex flex-col select-none">
        {/* Header */}
        <div className="h-10 px-3 flex items-center justify-between border-b border-sidebar-border">
          <span className="text-xs font-medium text-sidebar-foreground/70 uppercase tracking-wider">
            Actions
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={PresetDialog.open}
              className="h-6 w-6 text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent"
              title="Presets"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span className="sr-only">Open presets</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onPressCreate}
              className="h-6 w-6 text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="sr-only">Create new action</span>
            </Button>
          </div>
        </div>
        {/* Actions List */}
        <div className="flex-1 overflow-y-auto py-1">
          {actions.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-xs text-sidebar-foreground/50 leading-relaxed">
                Actions are small, atomic tasks that AI can call.
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={onPressCreate}
                className="mt-3 h-7 text-xs text-sidebar-foreground/70 hover:text-sidebar-foreground"
              >
                <Plus className="w-3 h-3 mr-1" />
                Create your first action
              </Button>
            </div>
          ) : (
            <ul className="space-y-0.5 px-1.5">
              {actions.map((action) => (
                <li key={action.id}>
                  {renamingAction === action.id ? (
                    <div className="px-2 py-1.5">
                      <input
                        ref={inputRef}
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={handleRenameSubmit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            void handleRenameSubmit();
                          } else if (e.key === 'Escape') {
                            handleRenameCancel();
                          }
                        }}
                        className="w-full bg-input border border-ring rounded px-2 py-0.5 text-sm text-foreground focus:outline-none"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 group">
                      <button
                        type="button"
                        onClick={() =>
                          setEditorState({ selectedAction: action.id })
                        }
                        onContextMenu={(e) => showContextMenu(e, action.id)}
                        onDoubleClick={() => handleDoubleClick(action.id)}
                        className={cn(
                          'flex-1 text-left px-2 py-1.5 rounded-sm text-sm flex items-center gap-2 transition-colors',
                          selectedActionId === action.id
                            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                            : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                        )}
                      >
                        <Zap className="w-3.5 h-3.5 flex-shrink-0 text-muted-foreground" />
                        <span className="truncate">{action.manifest.name}</span>
                      </button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(action.id)}
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="sr-only">Delete action</span>
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="h-8 px-3 flex items-center justify-between border-t border-sidebar-border">
          <span className="text-[10px] text-sidebar-foreground/40">
            {actions.length} action{actions.length !== 1 ? 's' : ''}
          </span>
          <McpStatusIndicator />
        </div>
      </aside>

      {/* Context Menu */}
      <FileContextMenu contextItems={getContextMenuItems} />
    </>
  );
}
