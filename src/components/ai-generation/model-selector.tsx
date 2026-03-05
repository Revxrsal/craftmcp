import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx';
import { Button } from '@/components/ui/button.tsx';
import { ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils.ts';
import { CustomModelSheet } from '@/components/ai-generation/custom-ai-model-sheet.tsx';
import { useSettings } from '@/app-state/app-settings.ts';
import { useEditorState } from '@/app-state/use-editor-state.ts';
import { AlertDialogs } from '@/dialogs/dialog.tsx';

export function ModelSelector() {
  const models = useSettings((state) => state.chat_models);
  const selectedModelId = useEditorState((state) => state.selectedAiModel);
  const selectedModel = useSettings((state) =>
    state.chat_models.find((a) => a.id === selectedModelId)
  );
  const setEditorState = useEditorState((state) => state.set);
  const createChatModel = useSettings((state) => state.createChatModel);
  const deleteChatModel = useSettings((state) => state.deleteChatModel);
  const updateChatModel = useSettings((state) => state.updateChatModel);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <span className="font-mono">
            {selectedModel?.name ?? 'No model selected'}
          </span>
          <ChevronDown className="w-3 h-3 ml-1" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-56">
        {models.map((model) => (
          <DropdownMenuItem
            key={model.id}
            onClick={() => setEditorState({ selectedAiModel: model.id })}
            className={cn(
              'text-xs flex items-center justify-between',
              selectedModelId === model.id && 'bg-accent'
            )}
          >
            {/* Left side (model info) */}
            <div className="flex flex-col">
              <span className="font-medium">{model.name}</span>
              <span className="text-[10px] text-muted-foreground">
                {model.model}
              </span>
            </div>

            {/* Right side (actions) */}
            <div className="flex items-center gap-2 ml-2">
              <Button
                variant="ghost"
                onClick={async () => {
                  const result = await CustomModelSheet.open({
                    original: model,
                  });
                  if (!result) return;
                  updateChatModel(model.id, result.updated);
                }}
              >
                <Pencil className="w-3 h-3 text-muted-foreground" />
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setTimeout(async () => {
                    const confirmed = await AlertDialogs.confirm({
                      title: 'Are you sure?',
                      description:
                        'Are you sure you want to delete this model?',
                    });
                    if (confirmed) {
                      deleteChatModel(model.id);
                    }
                  }, 100);
                }}
              >
                <Trash2 className="w-3 h-3 text-muted-foreground hover:text-destructive" />
              </Button>
            </div>
          </DropdownMenuItem>
        ))}

        {models.length > 0 && <DropdownMenuSeparator />}

        <DropdownMenuItem
          onClick={async () => {
            const result = await CustomModelSheet.open({
              original: null,
            });
            if (!result) return;
            createChatModel(result.updated);
          }}
          className="text-xs"
        >
          <Plus className="w-3 h-3 mr-2" />
          <span>Add custom model</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
