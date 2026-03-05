import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Toolbar } from '@/components/tool-builder/toolbar';
import { ActionsSidebar } from '@/components/tool-builder/actions-sidebar';
import { ModeSwitch } from '@/components/tool-builder/mode-switch';
import { useEditorState } from '@/app-state/use-editor-state.ts';
import { OutputPanel } from '@/components/output-panel/output-panel.tsx';
import { useActions } from '@/hooks/use-action-state.ts';
import { useOutputPanel } from '@/hooks/use-output-panel.ts';
import { InspectorPanel } from '@/components/inspector-panel/inspector-panel.tsx';
import { HomeEmptyState } from '@/components/home/empty-state.tsx';
import { BiLogoVisualStudio } from 'react-icons/bi';
import { commands } from '@/gen/bindings.ts';
import { toast } from 'sonner';
import { useExecuteAction } from '@/hooks/use-execute-action.ts';
import {
  RunDialog,
  RunDialogPortal,
} from '@/components/run-dialog/run-dialog-portal.tsx';
import { Spinner } from '@/components/ui/spinner.tsx';
import { useShiftState } from '@/hooks/use-shift-pressed.ts';
import { useRunFormValues } from '@/components/run-dialog/use-run-form-values.ts';
import { chatActor } from '@/app-state/chat/chat-provider.tsx';
import { useEffect } from 'react';
import { useGenerateSchema } from '@/hooks/use-generate-schema.ts';
import { useActionCode } from '@/hooks/use-action-code.ts';
import { CodeEditor } from '@/components/tool-builder/code-editor.tsx';
import { CodeContextProvider } from '@/dialogs/code-context.tsx';
import { ChatView } from '@/components/ai-generation/chat-view.tsx';

export default function ToolBuilderPage() {
  const actionId = useEditorState((state) => state.selectedAction);
  const getAction = useActions((state) => state.getAction);
  const selectedAction = actionId ? getAction(actionId) : null;
  const log = useOutputPanel((state) => state.log);
  const executeAction = useExecuteAction();
  const { code, setCode } = useActionCode(actionId ?? undefined);
  const mode = useEditorState((state) => state.mode);
  const schema = useGenerateSchema(actionId, code);

  useEffect(() => {
    if (!actionId) {
      return;
    }
    const snapshot = chatActor.getSnapshot();
    const alreadyLoaded =
      snapshot.context.actionId === actionId && snapshot.matches('idle');
    if (!alreadyLoaded) {
      chatActor.send({ type: 'LOAD_MESSAGES', actionId });
    }
  }, [actionId]);

  if (!selectedAction) {
    return <HomeEmptyState />;
  }

  async function openVsCode() {
    if (!selectedAction) {
      return;
    }

    const p = await commands.openVsCode(
      selectedAction.code_path.replaceAll('\\', '/')
    );
    if (p.status === 'error') {
      toast.error(`Failed to open in Visual Studio Code: ${p.error}`);
    }
  }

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
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {selectedAction.manifest.name}
              </span>
              <div className="w-px h-4 bg-border mx-1" />
              <Button
                variant="ghost"
                size="sm"
                disabled={executeAction.isPending}
                onClick={async () => {
                  if (!selectedAction) {
                    return;
                  }
                  let params: any = {};
                  if (useShiftState.getState().shiftPressed) {
                    params =
                      useRunFormValues.getState().form(selectedAction.id) ?? {};
                  } else {
                    const result = await RunDialog.open({
                      actionId: selectedAction.id,
                    });
                    if (!result) {
                      return;
                    }
                    params = result.params;
                  }
                  log(
                    'Info',
                    `Running action '${selectedAction.manifest.name}' with params: ${JSON.stringify(params)}`
                  );
                  await executeAction.mutateAsync({
                    actionId: selectedAction.id,
                    params,
                  });
                }}
                className="h-6 px-2 text-xs hover:bg-accent border border-border"
              >
                {executeAction.isPending && (
                  <Spinner className="w-3 h-3 mr-1" />
                )}
                <Play className="w-3 h-3 mr-1" />
                Run
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={openVsCode}
                className="h-6 w-6 p-0 hover:bg-accent text-muted-foreground hover:text-foreground"
                title="Open in VSCode"
              >
                <BiLogoVisualStudio className="w-3 h-3" />
              </Button>
            </div>
          </div>

          {/* Editor / AI View */}
          <div className="flex-1 flex overflow-hidden">
            {mode === 'EDIT' ? (
              <CodeEditor
                code={code}
                onChange={setCode}
                fileName={selectedAction.manifest.slug}
              />
            ) : (
              <CodeContextProvider code={code} setCode={setCode}>
                <ChatView />
              </CodeContextProvider>
            )}
          </div>
          {/* Output Panel */}
          {mode === 'EDIT' && <OutputPanel />}
        </main>

        {/* Right Inspector */}
        <InspectorPanel />
      </div>

      {/* Dialogs */}
      <RunDialogPortal schema={schema} />
    </div>
  );
}
