import { useEffect, useState } from 'react';
import { marked } from 'marked';
import parse from 'html-react-parser';
import DOMPurify from 'dompurify';
import { BotAvatar } from '@/components/ai-generation/bot-avatar.tsx';
import { ThinkingBubble } from '@/components/ai-generation/thinking-bubble.tsx';
import { CodeDiff } from '@/components/ai-generation/code-diff.tsx';
import { SkeletonCodeBlock } from '@/components/ai-generation/skeleton-code-block.tsx';
import type {
  AssistantChatMessage,
  DiffPayload,
  MarkdownPayload,
} from '@/app-state/chat/message-types.ts';

export function AssistantMessageRenderer({
  message,
}: {
  message: AssistantChatMessage;
}) {
  const showThinking = message.isStreaming && message.payloads.length === 0;

  return (
    <div className="flex items-start gap-2.5 max-w-[80%]">
      <BotAvatar />
      <div className="flex flex-col gap-2 min-w-0 flex-1">
        {showThinking && <ThinkingBubble />}
        {message.payloads.map((payload, i) =>
          payload.kind === 'markdown' ? (
            <MarkdownBlock key={i} payload={payload} />
          ) : (
            <DiffBlock
              messageId={message.id}
              key={payload.diffId}
              payload={payload}
            />
          )
        )}
      </div>
    </div>
  );
}

function MarkdownBlock({ payload }: { payload: MarkdownPayload }) {
  const [elements, setElements] = useState<ReturnType<typeof parse>>([]);

  useEffect(() => {
    const run = async () => {
      const html = await marked.parse(payload.content, { async: true });
      const clean = DOMPurify.sanitize(html);
      setElements(parse(clean));
    };
    void run();
  }, [payload.content]);

  if (!elements || (Array.isArray(elements) && elements.length === 0)) {
    return null;
  }

  return (
    <div className="bg-muted rounded-lg px-3.5 py-2.5 prose prose-invert prose-sm max-w-none chat-markdown">
      {elements}
    </div>
  );
}

function DiffBlock({
  payload,
  messageId,
}: {
  payload: DiffPayload;
  messageId: string;
}) {
  if (payload.status === 'streaming') {
    return <SkeletonCodeBlock />;
  }
  return <CodeDiff messageId={messageId} payload={payload} />;
}
