import { CustomModelSheetPortal } from '@/components/ai-generation/custom-ai-model-sheet';
import { MessagesArea } from '@/components/ai-generation/messages-area.tsx';
import { ChatInput } from '@/components/ai-generation/chat-input.tsx';
import { ModelSelector } from '@/components/ai-generation/model-selector.tsx';
import { useState } from 'react';
import { chatActor } from '@/app-state/chat/chat-provider.tsx';

export function ChatView() {
  const [input, setInput] = useState('');

  const onSubmit = () => {
    if (input) {
      chatActor.send({
        type: 'SEND_MESSAGE',
        text: input,
      });
      setInput('');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-editor-bg overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <MessagesArea />
      </div>

      {/* Input area */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="p-4 border-t border-border"
      >
        <div className="flex flex-col gap-2">
          <ChatInput input={input} setInput={setInput} />

          {/* Model selector */}
          <div className="flex items-center gap-2">
            <ModelSelector />
          </div>
        </div>
      </form>

      {/* Custom Model Sheet */}
      <CustomModelSheetPortal />
    </div>
  );
}
