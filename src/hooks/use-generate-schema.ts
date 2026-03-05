import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useDebounce } from 'use-debounce';
import { useEditorState } from '@/app-state/use-editor-state';
import { type ActionId, commands } from '@/gen/bindings';
import type { RJSFSchema } from '@rjsf/utils';
import { toast } from 'sonner';

export function useGenerateSchema(actionId: ActionId | null, code: string) {
  const [debouncedCode] = useDebounce(code, 500);
  const queryClient = useQueryClient();

  const selectedAction = useEditorState((state) => state.selectedAction);

  const isActive = actionId != null && selectedAction === actionId;

  // Prefetch ONLY when this action is selected
  useEffect(() => {
    if (!isActive) return;

    void queryClient.prefetchQuery({
      queryKey: ['generate_schema', actionId, debouncedCode],
      queryFn: async () => {
        const result = await commands.getParamsSchema(actionId!);
        if (result.status === 'error') {
          toast.error(`Failed to generate schema: ${result.error}`);
          throw new Error(result.error);
        }
        return result.data as RJSFSchema;
      },
    });
  }, [isActive, actionId, debouncedCode, queryClient]);

  return useQuery({
    queryKey: ['generate_schema', actionId, debouncedCode],
    enabled: isActive,
    queryFn: async () => {
      const result = await commands.getParamsSchema(actionId!);
      if (result.status === 'error') {
        throw new Error(result.error);
      }
      return result.data as RJSFSchema;
    },
  });
}
