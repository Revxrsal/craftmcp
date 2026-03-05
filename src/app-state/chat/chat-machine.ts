import { assign, setup } from 'xstate';
import { createMessageActor } from '@/app-state/chat/create-message.ts';
import { loadConversationActor } from '@/app-state/chat/create-conversation.ts';
import { requestAiResponseActor } from '@/app-state/chat/request-ai-response.ts';
import { subscribeAiResponseActor } from '@/app-state/chat/subscribe-ai-response.ts';
import { toast } from 'sonner';
import {
  type AssistantChatMessage,
  type AssistantPayload,
  type ChatMessage,
  type DiffPayload,
  type DiffStatus,
  updateDiffStatus,
  type UserChatMessage,
} from '@/app-state/chat/message-types.ts';
import type { Message } from '@/gen/bindings.ts';

interface ChatContext {
  actionId: string;
  messages: ChatMessage[];
  streamingMessageId?: string;
}

type ChatEvent =
  | { type: 'LOAD_MESSAGES'; actionId: string }
  | { type: 'SEND_MESSAGE'; text: string }
  | { type: 'AI_MARKDOWN_DELTA'; messageId: string; delta: string }
  | {
      type: 'AI_DIFF_PROPOSED';
      messageId: string;
      diffId: string;
      description: string;
      patch: string;
    }
  | { type: 'AI_DONE'; messageId: string }
  | { type: 'AI_ERROR'; messageId: string; error: string }
  | { type: 'AI_DIFF_APPLIED'; diffId: string }
  | { type: 'AI_DIFF_FAILED'; diffId: string; errorMessage: string }
  | { type: 'AI_DIFF_REJECTED'; diffId: string };

export const chatMachine = setup({
  types: {
    context: {} as ChatContext,
    events: {} as ChatEvent,
  },
  actors: {
    createMessage: createMessageActor,
    loadConversation: loadConversationActor,
    requestAiResponse: requestAiResponseActor,
    subscribeAiResponse: subscribeAiResponseActor,
  },
}).createMachine({
  id: 'chat-machine',
  initial: 'idle',
  context: {
    actionId: 'SELECT ME',
    messages: [],
    streamingMessageId: undefined,
  },
  on: {
    LOAD_MESSAGES: {
      target: '.loading',
      guard: ({ event }) => !!event.actionId,
      actions: assign({
        actionId: ({ event }) => event.actionId,
      }),
    },
  },
  states: {
    idle: {
      on: {
        SEND_MESSAGE: {
          target: 'creatingMessage',
          actions: assign({
            messages: ({ context, event }) => [
              ...context.messages,
              {
                sender: 'User',
                id: crypto.randomUUID(),
                content: event.text,
                isStreaming: false,
                streamStatus: 'pending',
              } as UserChatMessage,
            ],
          }),
        },
      },
    },
    loading: {
      invoke: {
        src: 'loadConversation',
        input: ({ context }) => ({
          actionId: context.actionId,
        }),
        onDone: {
          target: 'idle',
          actions: assign(
            ({ event }): Partial<ChatContext> => ({
              messages: event.output.messages.map((msg): ChatMessage => {
                if (msg.sender === 'Assistant') {
                  const diffPayloads: DiffPayload[] = (msg.patches ?? []).map(
                    (p) => ({
                      kind: 'diff',
                      diffId: p.diff_id,
                      description: p.description,
                      patch: p.patch,
                      // PatchStatus enum from Rust maps directly — 'Ready' → 'ready' etc.
                      // tauri-specta serialises Rust enums as the variant name string
                      status: p.status.toLowerCase() as DiffStatus,
                    })
                  );

                  // Interleave: single markdown payload wrapping the prose, then all diffs.
                  // If you later want prose/diff/prose ordering you'd need to store
                  // payload order in Rust too — for now prose-then-diffs is fine.
                  const payloads: AssistantPayload[] = [
                    ...(msg.content
                      ? [{ kind: 'markdown' as const, content: msg.content }]
                      : []),
                    ...diffPayloads,
                  ];

                  return {
                    id: msg.id,
                    sender: 'Assistant',
                    payloads,
                    isStreaming: false,
                    streamStatus: 'sent',
                  } satisfies AssistantChatMessage;
                }
                return {
                  id: msg.id,
                  sender: 'User',
                  content: msg.content,
                  isStreaming: false,
                  streamStatus: 'sent',
                } satisfies UserChatMessage;
              }),
              streamingMessageId: undefined,
            })
          ),
        },
        onError: {
          target: 'error',
          actions: ({ event }) => {
            toast.error(`Failed to load messages: ${event.error}`);
          },
        },
      },
    },
    creatingMessage: {
      invoke: {
        src: 'createMessage',
        input: ({ context }) => {
          const pendingMsg = context.messages.find(
            (m): m is UserChatMessage =>
              m.sender === 'User' && m.streamStatus === 'pending'
          );

          if (!pendingMsg) {
            throw new Error(
              'No pending message found in creatingMessage state'
            );
          }

          // Explicitly map to the Rust Message shape — createMessageActor
          // expects { id: string, sender: MessageSender, content: string }
          return {
            actionId: context.actionId,
            message: {
              id: pendingMsg.id,
              sender: pendingMsg.sender,
              content: pendingMsg.content,
            } as Message,
          };
        },
        onDone: {
          target: 'thinking',
          actions: assign({
            messages: ({ context }): ChatMessage[] =>
              context.messages.map((msg): ChatMessage => {
                if (msg.sender === 'User' && msg.streamStatus === 'pending') {
                  return { ...msg, streamStatus: 'sent' };
                }
                return msg;
              }),
          }),
        },
        onError: {
          target: 'error',
          actions: [
            assign({
              messages: ({ context }): ChatMessage[] =>
                context.messages.map((msg): ChatMessage => {
                  if (msg.sender === 'User' && msg.streamStatus === 'pending') {
                    return { ...msg, streamStatus: 'error' };
                  }
                  return msg;
                }),
            }),
            ({ event }) => {
              toast.error(
                `Failed to create message: ${JSON.stringify(event.error)}`
              );
            },
          ],
        },
      },
    },
    thinking: {
      entry: assign(({ context }) => {
        const aiMessageId = crypto.randomUUID();
        return {
          streamingMessageId: aiMessageId,
          messages: [
            ...context.messages,
            {
              sender: 'Assistant' as const,
              id: aiMessageId,
              payloads: [], // empty — ThinkingBubble shows until first payload arrives
              streamStatus: 'pending' as const,
              isStreaming: true,
            } satisfies AssistantChatMessage,
          ],
        };
      }),
      invoke: [
        {
          id: 'subscription',
          src: 'subscribeAiResponse',
          input: ({ context }) => ({
            messageId: context.streamingMessageId!,
            actionId: context.actionId,
          }),
          onDone: {
            // Handle subscription completion gracefully
          },
          onError: {
            // Log subscription errors but don't transition to error state
            // The aiRequest error handler will handle state transitions
            actions: ({ event }) => {
              console.error('Subscription error:', event.error);
            },
          },
        },
        {
          id: 'aiRequest',
          src: 'requestAiResponse',
          input: ({ context }) => ({
            messageId: context.streamingMessageId!,
            actionId: context.actionId,
          }),
          onDone: {},
          onError: {
            target: 'error',
            actions: ({ event }) => {
              toast.error(`Failed to request AI response: ${event.error}`);
            },
          },
        },
      ],
      on: {
        SEND_MESSAGE: {
          // Ignore new messages while AI is thinking
          actions: () => {
            toast.error('Please wait for the current response to complete');
          },
        },
        AI_MARKDOWN_DELTA: {
          actions: assign(({ context, event }) => ({
            messages: context.messages.map((m) => {
              if (m.id !== event.messageId || m.sender !== 'Assistant')
                return m;
              const payloads = [...m.payloads];
              const last = payloads.at(-1);
              // Coalesce consecutive markdown deltas into one payload.
              // This is important: if we created a new MarkdownPayload per delta
              // we'd have hundreds of tiny objects in the array.
              if (last?.kind === 'markdown') {
                payloads[payloads.length - 1] = {
                  ...last,
                  content: last.content + event.delta,
                };
              } else {
                payloads.push({ kind: 'markdown', content: event.delta });
              }
              return { ...m, payloads };
            }),
          })),
        },

        AI_DIFF_PROPOSED: {
          actions: assign(({ context, event }) => ({
            messages: context.messages.map((m) => {
              if (m.id !== event.messageId || m.sender !== 'Assistant')
                return m;
              return {
                ...m,
                payloads: [
                  ...m.payloads,
                  {
                    kind: 'diff' as const,
                    diffId: event.diffId,
                    description: event.description,
                    patch: event.patch,
                    status: 'ready' as const, // immediately ready — streaming is already done
                  } satisfies DiffPayload,
                ],
              };
            }),
          })),
        },

        // These can fire at any time — the machine is in 'thinking' while streaming
        // but diffs can also be applied after streaming ends (from 'idle')
        AI_DIFF_APPLIED: {
          actions: assign(({ context, event }) => ({
            messages: updateDiffStatus(
              context.messages,
              event.diffId,
              'applied'
            ),
          })),
        },

        AI_DIFF_FAILED: {
          actions: assign(({ context, event }) => ({
            messages: updateDiffStatus(
              context.messages,
              event.diffId,
              'failed',
              event.errorMessage
            ),
          })),
        },

        AI_DIFF_REJECTED: {
          actions: assign(({ context, event }) => ({
            messages: updateDiffStatus(
              context.messages,
              event.diffId,
              'rejected'
            ),
          })),
        },

        AI_DONE: {
          target: 'idle',
          actions: assign(({ context, event }) => ({
            streamingMessageId: undefined,
            messages: context.messages.map(
              (m): ChatMessage =>
                m.id === event.messageId
                  ? { ...m, streamStatus: 'sent' as const, isStreaming: false }
                  : m
            ),
          })),
        },

        AI_ERROR: {
          target: 'error',
          actions: [
            assign(({ context, event }) => ({
              streamingMessageId: undefined,
              messages: context.messages.map(
                (m): ChatMessage =>
                  m.id === event.messageId
                    ? {
                        ...m,
                        streamStatus: 'error' as const,
                        isStreaming: false,
                      }
                    : m
              ),
            })),
            ({ event }) => {
              toast.error(`AI error: ${event.error}`);
            },
          ],
        },
      },
    },
    error: {
      on: {
        SEND_MESSAGE: {
          target: 'creatingMessage',
          actions: assign({
            messages: ({ context, event }): ChatMessage[] => [
              ...context.messages,
              {
                sender: 'User',
                id: crypto.randomUUID(),
                content: event.text,
                isStreaming: false,
                streamStatus: 'pending',
              } satisfies UserChatMessage,
            ],
          }),
        },
        LOAD_MESSAGES: {
          target: 'loading',
          guard: ({ event }) => !!event.actionId,
          actions: assign({
            actionId: ({ event }) => event.actionId,
          }),
        },
      },
    },
  },
});
