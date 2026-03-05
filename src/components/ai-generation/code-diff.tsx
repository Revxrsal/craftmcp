import { cn } from '@/lib/utils';
import { useCodeContext } from '@/dialogs/code-context.tsx';
import { chatActor } from '@/app-state/chat/chat-provider.tsx';
import { commands } from '@/gen/bindings.ts';
import type { DiffPayload } from '@/app-state/chat/message-types.ts';
import { useEditorState } from '@/app-state/use-editor-state.ts';
import { toast } from 'sonner';
import { useState } from 'react';
import { DiffLine, parseDiff } from '@/components/ai-generation/diff-line.tsx';
import { DiffActions } from '@/components/ai-generation/diff-actions.tsx';

export function CodeDiff({
  payload,
  messageId,
}: {
  payload: DiffPayload;
  messageId: string;
}) {
  const [status, setStatus] = useState(payload.status);
  const { setCode } = useCodeContext();
  const selectedActionId = useEditorState((state) => state.selectedAction);
  const isDecided = status === 'applied' || status === 'rejected';

  const onApply = async () => {
    if (!selectedActionId) {
      return;
    }
    if (isDecided) {
      return;
    }
    const result = await commands.applyPatch(selectedActionId, payload.patch);
    if (result.status === 'ok') {
      if (result.data.new_content != null) {
        setCode(result.data.new_content);
      }
      chatActor.send({ type: 'AI_DIFF_APPLIED', diffId: payload.diffId });
      // In CodeDiff, after setCode + AI_DIFF_APPLIED:
      await commands.updatePatchStatus(
        selectedActionId,
        messageId, // new prop passed from AssistantMessageRenderer
        payload.diffId,
        'Applied' // matches Rust PatchStatus::Applied variant name
      );
      setStatus('applied');
    } else {
      console.warn('error:', result.error);
      chatActor.send({
        type: 'AI_DIFF_FAILED',
        diffId: payload.diffId,
        errorMessage: result.error,
      });
      setStatus('failed');
      toast.error(`Failed to apply patch: ${result.error}`);
    }
  };

  const onReject = async () => {
    if (isDecided) {
      return;
    }
    if (!selectedActionId) {
      return;
    }
    setStatus('rejected');
    chatActor.send({ type: 'AI_DIFF_REJECTED', diffId: payload.diffId });
    await commands.updatePatchStatus(
      selectedActionId,
      messageId,
      payload.diffId,
      'Rejected'
    );
  };

  const diffLines = parseDiff(payload.patch);

  return (
    <div className="border border-border rounded-md overflow-hidden text-xs font-mono bg-muted/40">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-muted/60">
        <div className="flex flex-col gap-0.5 font-sans">
          <span className="text-[11px] text-muted-foreground tracking-wide uppercase font-medium">
            Suggested change
          </span>
          {payload.description && (
            <span className="text-[11px] text-foreground/70">
              {payload.description}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 font-sans">
          {status === 'failed' && (
            <span
              className="text-[11px] text-destructive mr-1 max-w-[180px] truncate"
              title={payload.errorMessage}
            >
              {payload.errorMessage}
            </span>
          )}
          <DiffActions status={status} onApply={onApply} onReject={onReject} />
        </div>
      </div>

      {/* Diff lines */}
      <div className={cn('overflow-x-auto', isDecided && 'opacity-50')}>
        {diffLines.length > 0 ? (
          diffLines.map((line, i) => <DiffLine key={i} line={line} />)
        ) : (
          // Fallback if patch isn't standard unified diff — show raw
          <pre className="px-3 py-2 text-[12px] text-muted-foreground whitespace-pre">
            {payload.patch}
          </pre>
        )}
      </div>
    </div>
  );
}
