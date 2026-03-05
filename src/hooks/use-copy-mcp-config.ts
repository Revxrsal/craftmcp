import { useMutation } from '@tanstack/react-query';
import { commands, type ConfigOption } from '@/gen/bindings.ts';
import { toast } from 'sonner';

export function useCopyMcpConfig() {
  return useMutation({
    mutationKey: ['copy_mcp_config'],
    mutationFn: async ({ option }: { option: ConfigOption }) => {
      const result = await commands.getMcpConfig(option);
      if (result.status === 'error') {
        throw new Error(result.error);
      }
      const text = JSON.stringify(result.data, null, 2);
      await navigator.clipboard.writeText(text);
    },
    onError: (err, { option }) => {
      toast.error(`Failed to create config for ${option}: ${err.message}`);
    },
  });
}
