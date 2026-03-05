import { Button } from '@/components/ui/button.tsx';
import { ArrowRight } from 'lucide-react';
import { useSelector } from '@xstate/react';
import { chatActor } from '@/app-state/chat/chat-provider.tsx';
import { Textarea } from '@/components/ui/textarea.tsx';

interface ChatInputProps {
  input: string;
  setInput: (input: string) => void;
}

export function ChatInput({ input, setInput }: ChatInputProps) {
  const isLoading = useSelector(chatActor, (state) => state.matches('loading'));

  return (
    <div className="flex items-center gap-2">
      <Textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Describe what this action should do..."
        className="flex-1 bg-input border border-border rounded-md px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
        disabled={isLoading}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <Button
        type="submit"
        size="sm"
        disabled={!input || isLoading}
        className="h-9 px-3"
      >
        <ArrowRight className="w-4 h-4" />
        <span className="sr-only">Send</span>
      </Button>
    </div>
  );
}
