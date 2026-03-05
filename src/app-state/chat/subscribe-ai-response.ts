import { fromCallback } from 'xstate';
import { events } from '@/gen/bindings.ts';
import type { UnlistenFn } from '@tauri-apps/api/event';

type SubscribeInput = {
  messageId: string;
  actionId: string;
};

export const subscribeAiResponseActor = fromCallback<
  | { type: 'AI_MARKDOWN_DELTA'; messageId: string; delta: string }
  | {
      type: 'AI_DIFF_PROPOSED';
      messageId: string;
      diffId: string;
      description: string;
      patch: string;
    }
  | { type: 'AI_DONE'; messageId: string }
  | { type: 'AI_ERROR'; messageId: string; error: string },
  SubscribeInput
>(({ sendBack, input }) => {
  const unlisteners: UnlistenFn[] = [];

  events.chatMarkdownDeltaEvent
    .listen(({ payload }) => {
      if (payload.message_id !== input.messageId) return;
      sendBack({
        type: 'AI_MARKDOWN_DELTA',
        messageId: payload.message_id,
        delta: payload.delta,
      });
    })
    .then((u) => unlisteners.push(u));

  // New — wire the diff proposed event straight to the machine
  events.chatDiffProposedEvent
    .listen(({ payload }) => {
      if (payload.message_id !== input.messageId) return;
      sendBack({
        type: 'AI_DIFF_PROPOSED',
        messageId: payload.message_id,
        diffId: payload.diff_id,
        description: payload.description,
        patch: payload.patch,
      });
    })
    .then((u) => unlisteners.push(u));

  events.chatStreamDoneEvent
    .listen(({ payload }) => {
      if (payload.message_id !== input.messageId) return;
      sendBack({ type: 'AI_DONE', messageId: payload.message_id });
    })
    .then((u) => unlisteners.push(u));

  events.chatStreamErrorEvent
    .listen(({ payload }) => {
      if (payload.message_id !== input.messageId) return;
      sendBack({
        type: 'AI_ERROR',
        messageId: payload.message_id,
        error: payload.error,
      });
    })
    .then((u) => unlisteners.push(u));

  return () => unlisteners.forEach((u) => u());
});
