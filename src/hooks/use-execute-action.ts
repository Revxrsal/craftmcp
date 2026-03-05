import { useMutation } from '@tanstack/react-query';
import { type ActionId, commands, type JsonValue } from '@/gen/bindings.ts';
import { useOutputPanel } from '@/hooks/use-output-panel.ts';

export function useExecuteAction() {
  const log = useOutputPanel((state) => state.log);
  return useMutation({
    mutationKey: ['execute_action'],
    mutationFn: async ({
      actionId,
      params,
    }: {
      actionId: ActionId;
      params: JsonValue;
    }) => {
      const result = await commands.executeUserScript(actionId, params);
      if (result.status === 'error') {
        throw new Error(result.error);
      }
      return result.data as JsonValue;
    },
    onSuccess: (result) => {
      log('Success', `Output: ${JSON.stringify(result)}`);
    },
    onError: (error) => {
      log('Error', error.message);
    },
  });
}
