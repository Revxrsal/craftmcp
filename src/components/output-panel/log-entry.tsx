import { cn } from '@/lib/utils.ts';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { LogEntry } from '@/hooks/use-output-panel.ts';
import { AiOutlineWarning } from 'react-icons/ai';

export function LoggedEntry({ log }: { log: LogEntry }) {
  return (
    <div
      key={log.id}
      className={cn(
        'flex items-start gap-2 px-2 py-1 rounded',
        log.type === 'Error' && 'bg-destructive/10 text-destructive',
        log.type === 'Success' && 'bg-success/10 text-success',
        log.type === 'Info' && 'text-foreground/70',
        log.type === 'Warn' && 'text-warning/70'
      )}
    >
      {log.type === 'Error' && (
        <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
      )}
      {log.type === 'Success' && (
        <CheckCircle2 className="w-3 h-3 mt-0.5 flex-shrink-0" />
      )}{' '}
      {log.type === 'Warn' && (
        <AiOutlineWarning className="w-3 h-3 mt-0.5 flex-shrink-0" />
      )}
      <span className="text-muted-foreground/50 flex-shrink-0">
        {log.timestamp.toLocaleTimeString()}
      </span>
      <span className="break-all text-wrap overflow-wrap flex-wrap whitespace-pre">
        {log.message}
      </span>
    </div>
  );
}
