import { useMutation } from '@tanstack/react-query';
import { commands, type McpClient } from '@/gen/bindings.ts';
import { toast } from 'sonner';

export function useRegisterMcpClient() {
  return useMutation({
    mutationKey: ['register_mcp'],
    mutationFn: async ({ client }: { client: McpClient }) => {
      const result = await commands.registerMcp(client);
      if (result.status === 'error') {
        throw new Error(result.error);
      }
    },
    onSuccess: (_, { client }) => {
      toast.success(`Successfully registered ${client}`);
    },
    onError: (err, { client }) => {
      toast.error(`Failed to register ${client}: ${err.message}`);
    },
  });
}
