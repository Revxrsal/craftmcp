import { fromPromise } from 'xstate';
import { commands } from '@/gen/bindings.ts';
import { useSettings } from '@/app-state/app-settings.ts';
import { useEditorState } from '@/app-state/use-editor-state.ts';

export const requestAiResponseActor = fromPromise<
  void,
  {
    messageId: string;
    actionId: string;
  }
>(async ({ input }) => {
  const selectedModelId = useEditorState.getState().selectedAiModel;
  const model = useSettings
    .getState()
    .chat_models.find((c) => c.id === selectedModelId);
  if (!model) {
    console.error(`Invalid model: ${selectedModelId}.`);
    return;
  }
  const c = await commands.requestResponse(input.actionId, model, input.messageId);
  if (c.status === 'error') {
    console.warn('[SubscribeAiResponse] Subscribing failed', c.error);
  }
});
