export type MarkdownPayload = {
  kind: 'markdown';
  content: string;
};

export type DiffStatus =
  | 'streaming'
  | 'ready'
  | 'applied'
  | 'rejected'
  | 'failed';

export type DiffPayload = {
  kind: 'diff';
  diffId: string;
  description: string;
  patch: string; // the full unified diff string from the model
  status: DiffStatus;
  errorMessage?: string; // populated when status === 'failed'
};

export type AssistantPayload = MarkdownPayload | DiffPayload;

type BaseMessage = {
  id: string;
  isStreaming: boolean;
  streamStatus: 'pending' | 'sent' | 'error';
};

export type UserChatMessage = BaseMessage & {
  sender: 'User';
  content: string;
};

export type AssistantChatMessage = BaseMessage & {
  sender: 'Assistant';
  payloads: AssistantPayload[];
};

export type ChatMessage = UserChatMessage | AssistantChatMessage;

export function isUserMessage(m: ChatMessage): m is UserChatMessage {
  return m.sender === 'User';
}

export function isAssistantMessage(m: ChatMessage): m is AssistantChatMessage {
  return m.sender === 'Assistant';
}

export function updateDiffStatus(
  messages: ChatMessage[],
  diffId: string,
  status: DiffStatus,
  errorMessage?: string
): ChatMessage[] {
  return messages.map((m) => {
    if (m.sender !== 'Assistant') return m;
    return {
      ...m,
      payloads: m.payloads.map((p) =>
        p.kind === 'diff' && p.diffId === diffId
          ? { ...p, status, errorMessage }
          : p
      ),
    };
  });
}
