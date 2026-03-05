import { Toolbar } from '@/components/tool-builder/toolbar.tsx';
import { ActionsSidebar } from '@/components/tool-builder/actions-sidebar.tsx';
import { ModeSwitch } from '@/components/tool-builder/mode-switch.tsx';
import { useEditorState } from '@/app-state/use-editor-state.ts';
import { useActions } from '@/hooks/use-action-state.ts';
import { useOutputPanel } from '@/hooks/use-output-panel.ts';
import { Button } from '@/components/ui/button.tsx';

export function HomeEmptyState() {
  const setEditorState = useEditorState((state) => state.set);
  const createAction = useActions((state) => state.createAction);
  const log = useOutputPanel((state) => state.log);
  const onPressCreate = async () => {
    const action = await createAction('New Action');
    setEditorState({
      renamingAction: action.id,
      selectedAction: action.id,
    });
    log('Success', 'Created new action');
  };
  return (
    <div className="h-screen flex flex-col bg-background text-foreground overflow-hidden">
      {/* Top Toolbar */}
      <Toolbar />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <ActionsSidebar />

        {/* Center Panel */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Mode Switch Header */}
          <div className="h-10 bg-muted/30 border-b border-border flex items-center justify-between px-4">
            <ModeSwitch />
          </div>

          {/* Editor / AI View */}
          <div className="flex-1 flex overflow-hidden">
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-2">
                  No action selected
                </p>
                <Button variant="ghost" onClick={onPressCreate}>
                  Create an action
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
