import type { DiffPayload } from '@/app-state/chat/message-types.ts';
import { Check, RotateCcw, X } from 'lucide-react';

export function DiffActions({
  status,
  onApply,
  onReject,
}: {
  status: DiffPayload['status'];
  onApply: () => void;
  onReject: () => void;
}) {
  if (status === 'applied') {
    return (
      <span className="text-[11px] text-success font-medium flex items-center gap-1">
        <Check className="w-3 h-3" /> Applied
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="text-[11px] text-muted-foreground flex items-center gap-1">
        <X className="w-3 h-3" /> Rejected
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <button
        onClick={onApply}
        className="flex items-center gap-1 h-5 px-2 rounded text-[11px] font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-accent"
      >
        <RotateCcw className="w-3 h-3" /> Retry
      </button>
    );
  }
  // ready
  return (
    <>
      <button
        onClick={onReject}
        className="flex items-center gap-1 h-5 px-2 rounded text-[11px] font-medium transition-colors text-muted-foreground hover:text-foreground hover:bg-accent"
      >
        <X className="w-3 h-3" /> Discard
      </button>
      <button
        onClick={onApply}
        className="flex items-center gap-1 h-5 px-2 rounded text-[11px] font-medium transition-colors text-success hover:bg-success/10"
      >
        <Check className="w-3 h-3" /> Apply
      </button>
    </>
  );
}
