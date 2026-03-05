import { cn } from '@/lib/utils.ts';

type ParsedLine =
  | { type: 'removed'; content: string }
  | { type: 'added'; content: string }
  | { type: 'context'; content: string }
  | { type: 'hunk'; content: string };

export function parseDiff(patch: string): ParsedLine[] {
  const lines: ParsedLine[] = [];
  for (const raw of patch.split('\n')) {
    if (raw.startsWith('---') || raw.startsWith('+++')) continue; // file headers
    if (raw.startsWith('@@')) {
      lines.push({ type: 'hunk', content: raw });
    } else if (raw.startsWith('-')) {
      lines.push({ type: 'removed', content: raw.slice(1) });
    } else if (raw.startsWith('+')) {
      lines.push({ type: 'added', content: raw.slice(1) });
    } else {
      lines.push({
        type: 'context',
        content: raw.startsWith(' ') ? raw.slice(1) : raw,
      });
    }
  }
  return lines;
}

export function DiffLine({ line }: { line: ParsedLine }) {
  if (line.type === 'hunk') {
    return (
      <div className="px-3 py-0.5 text-[11px] text-muted-foreground/60 bg-muted/30 font-sans select-none">
        {line.content}
      </div>
    );
  }
  if (line.type === 'context') {
    return (
      <div className="flex items-stretch leading-5 whitespace-pre">
        <span className="select-none flex-shrink-0 w-6 flex items-center justify-center text-[11px] border-r border-border/40 text-muted-foreground/30" />
        <span className="px-3 py-0.5 text-[12px] text-foreground/50">
          {line.content}
        </span>
      </div>
    );
  }
  const isRemoved = line.type === 'removed';
  return (
    <div
      className={cn(
        'flex items-stretch leading-5 whitespace-pre',
        isRemoved
          ? 'bg-red-500/8 dark:bg-red-500/10'
          : 'bg-emerald-500/8 dark:bg-emerald-500/10'
      )}
    >
      <span
        className={cn(
          'select-none flex-shrink-0 w-6 flex items-center justify-center text-[11px] border-r border-border/60',
          isRemoved
            ? 'text-red-500/70 dark:text-red-400/70 bg-red-500/5'
            : 'text-emerald-600/70 dark:text-emerald-400/70 bg-emerald-500/5'
        )}
      >
        {isRemoved ? '−' : '+'}
      </span>
      <span
        className={cn(
          'px-3 py-0.5 text-[12px]',
          isRemoved
            ? 'text-red-800 dark:text-red-300'
            : 'text-emerald-800 dark:text-emerald-300'
        )}
      >
        {line.content}
      </span>
    </div>
  );
}
