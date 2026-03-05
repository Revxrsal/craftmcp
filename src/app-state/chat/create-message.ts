import { fromPromise } from 'xstate';
import { type ActionId, commands, type Message } from '@/gen/bindings.ts';

export const createMessageActor = fromPromise<
  void,
  {
    actionId: ActionId;
    message: Message;
  }
>(async ({ input: { message, actionId } }) => {
  const result = await commands.pushMessage(actionId, message);
  if (result.status === 'error') {
    throw result.error;
  }
});
