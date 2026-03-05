import { fromPromise } from 'xstate';
import { type ActionId, type ChatHistory, commands } from '@/gen/bindings.ts';

export const loadConversationActor = fromPromise<
  ChatHistory,
  { actionId: ActionId }
>(async ({ input: { actionId } }) => {
  const res = await commands.loadChat(actionId);

  if (res.status === 'error') {
    throw res.error;
  }

  return res.data;
});
