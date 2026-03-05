import {
  KeyboardRecorder,
  useKeyboardRecorderState,
} from '@/components/settings/keyboard/keyboard-recorder-state.ts';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog.tsx';
import { Button } from '@/components/ui/button.tsx';
import { useRecordingState } from '@/hooks/use-recording-state.ts';

function KeyboardRecorderContent() {
  const currentShortcut = useKeyboardRecorderState((state) => state.shortcut);
  const title = useKeyboardRecorderState((state) => state.title);
  const resolve = useKeyboardRecorderState((state) => state.resolve);
  const close = useKeyboardRecorderState((state) => state.close);
  const isOpen = useKeyboardRecorderState((state) => state.isOpen);
  const { isRecording, keys, onClear, onSave } = useRecordingState({
    enabled: isOpen,
    onCancel: () => {
      resolve?.(null);
      close(false);
      setTimeout(() => {
        KeyboardRecorder.clear();
        onClear();
      }, 300);
    },
    onSave: (shortcut) => {
      resolve?.(shortcut);
      close(false);
      setTimeout(() => {
        KeyboardRecorder.clear();
        onClear();
      }, 300);
    },
  });
  return (
    <DialogContent className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Record Shortcut: {title}</DialogTitle>
      </DialogHeader>

      <div className="space-y-5">
        <div>
          <label className="block text-sm text-muted-foreground mb-3">
            Press your desired key combination
          </label>
          <div className="h-20 bg-editor-bg border-2 border-dashed border-border rounded-lg flex items-center justify-center">
            {keys.length > 0 ? (
              <code className="text-lg font-mono text-foreground">
                {keys[keys.length - 1]}
              </code>
            ) : (
              <span className="text-sm text-muted-foreground">
                {isRecording ? 'Recording...' : 'Waiting for input...'}
              </span>
            )}
          </div>
        </div>

        <div className="text-xs text-muted-foreground">
          <p className="mb-1">
            Current shortcut:{' '}
            <code className="bg-muted px-1.5 py-0.5 rounded">
              {currentShortcut}
            </code>
          </p>
          <p>Press Escape to cancel</p>
        </div>
      </div>

      <DialogFooter className="sm:justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          disabled={keys.length === 0}
        >
          Clear
        </Button>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              resolve?.(null);
              close();
              KeyboardRecorder.clear();
              onClear();
            }}
          >
            Cancel
          </Button>
          <Button size="sm" onClick={onSave} disabled={keys.length === 0}>
            Save
          </Button>
        </div>
      </DialogFooter>
    </DialogContent>
  );
}

export default function KeyboardShortcutRecorderPortal() {
  const state = useKeyboardRecorderState();
  return (
    <Dialog
      open={state.isOpen && !!state.resolve && !!state.shortcut}
      onOpenChange={(open) => (open ? null : state.close())}
    >
      <KeyboardRecorderContent />
    </Dialog>
  );
}
