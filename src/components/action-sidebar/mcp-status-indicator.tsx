import { cn } from '@/lib/utils.ts';
import { useMcpServerStatus } from '@/hooks/use-mcp-server-status.ts';

export function McpStatusIndicator() {
  const status = useMcpServerStatus();
  return (
    <div className="flex items-center gap-1.5">
      <div
        className={cn(
          'w-1.5 h-1.5 rounded-full',
          status === 'Running' && 'bg-success',
          status === 'Starting' && 'bg-warning',
          status === 'Stopped' && 'bg-destructive',
          status === 'Stopping' && 'bg-warning',
          status === 'Error' && 'bg-destructive'
        )}
      />
      <span className="text-[10px] text-sidebar-foreground/40 capitalize">
        {status}
      </span>
    </div>
  );
}
