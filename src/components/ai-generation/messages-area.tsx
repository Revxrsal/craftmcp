import { useSelector } from '@xstate/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { AssistantMessageRenderer } from '@/components/ai-generation/assistant-message.tsx';
import {
  isUserMessage,
  type UserChatMessage,
} from '@/app-state/chat/message-types.ts';
import { EmptyMessageArea } from '@/components/ai-generation/empty-message-area.tsx';
import { chatActor } from '@/app-state/chat/chat-provider.tsx';

const SCROLL_THRESHOLD = 150;

export function MessagesArea() {
  const messages = useSelector(chatActor, (state) => state.context.messages);

  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const isNearBottomRef = useRef(true);

  const getScrollContainer = () => scrollRef.current?.parentElement ?? null;

  const checkIfNearBottom = useCallback(() => {
    const container = getScrollContainer();
    if (!container) return true;
    const { scrollTop, scrollHeight, clientHeight } = container;
    return scrollHeight - scrollTop - clientHeight <= SCROLL_THRESHOLD;
  }, []);

  const scrollToBottom = useCallback((smooth = true) => {
    bottomRef.current?.scrollIntoView({
      behavior: smooth ? 'smooth' : 'instant',
    });
  }, []);

  // Listen for scroll events on the parent container to show/hide the button
  useEffect(() => {
    const container = getScrollContainer();
    if (!container) return;

    const handleScroll = () => {
      const nearBottom = checkIfNearBottom();
      isNearBottomRef.current = nearBottom;
      setShowScrollButton(!nearBottom);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, [checkIfNearBottom]);

  // Auto-scroll when messages change
  useEffect(() => {
    if (messages.length === 0) return;

    const lastMessage = messages[messages.length - 1];
    const isUserMessage = lastMessage?.sender === 'User';

    if (isUserMessage || isNearBottomRef.current) {
      // Slight delay so the DOM has updated before we scroll
      requestAnimationFrame(() => scrollToBottom(true));
    }
  }, [messages, scrollToBottom]);

  if (messages.length === 0) {
    return <EmptyMessageArea />;
  }

  return (
    <div ref={scrollRef} className="relative">
      {messages.map((message, index) => (
        <div
          key={index}
          className={`flex ${message.sender === 'User' ? 'justify-end' : 'justify-start'} my-4`}
        >
          {isUserMessage(message) ? (
            <UserMessageRenderer message={message} />
          ) : (
            <AssistantMessageRenderer message={message} />
          )}
        </div>
      ))}

      <div ref={bottomRef} />

      {showScrollButton && (
        <button
          onClick={() => scrollToBottom(true)}
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center justify-center w-9 h-9 rounded-full bg-background border border-border shadow-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          aria-label="Scroll to bottom"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

function UserMessageRenderer({ message }: { message: UserChatMessage }) {
  return (
    <div className="max-w-[80%] rounded-lg px-3 py-2 text-sm bg-accent text-accent-foreground">
      <p className="whitespace-pre-wrap">{message.content}</p>
    </div>
  );
}
