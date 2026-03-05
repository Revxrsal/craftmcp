import { Code2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEditorState } from '@/app-state/use-editor-state.ts';

export function ModeSwitch() {
  const mode = useEditorState((state) => state.mode);
  const set = useEditorState((state) => state.set);
  return (
    <div className="inline-flex items-center bg-muted rounded-md p-0.5 select-none">
      <button
        type="button"
        onClick={() => set({ mode: 'EDIT' })}
        className={cn(
          'flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors',
          mode === 'EDIT'
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <Code2 className="w-3.5 h-3.5" />
        Edit
      </button>
      <button
        type="button"
        onClick={() => set({ mode: 'AI' })}
        className={cn(
          'flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors',
          mode === 'AI'
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <Sparkles className="w-3.5 h-3.5" />
        Ask AI
      </button>
    </div>
  );
}
