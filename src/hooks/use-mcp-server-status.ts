import { commands, events, type McpServerStatus } from '@/gen/bindings.ts';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { UnlistenFn } from '@tauri-apps/api/event';

export function useMcpServerStatus(): McpServerStatus {
  const [status, setStatus] = useState<McpServerStatus>('Stopped');
  useEffect(() => {
    commands.mcpStatus().then((res) => {
      if (res.status === 'ok') {
        setStatus(res.data);
      } else {
        toast.error(`Failed to get MCP server status: ${res.error}`);
      }
    });
    let unlisten: UnlistenFn | null = null;
    events.mcpStatusChangeEvent
      .listen(async ({ payload: event }) => {
        setStatus(event.new_status);
      })
      .then((v) => (unlisten = v));
    return () => unlisten?.();
  }, []);
  return status;
}
