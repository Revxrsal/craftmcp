import { useQuery } from '@tanstack/react-query';
import { commands } from '@/gen/bindings.ts';

export function useMonospacedFonts() {
  return useQuery({
    queryKey: ['system-fonts'],
    queryFn: async () => {
      const result = await commands.getMonoFonts();
      if (result.status === 'error') {
        throw new Error(result.error);
      }
      return result.data;
    },

    // ✅ Treat as fresh for a long time (fonts rarely change)
    staleTime: Infinity,

    // ✅ Keep cached basically forever (optional)
    gcTime: 1000 * 60 * 60 * 24, // 24h (or Infinity)

    // ✅ Prevent common auto-refetch triggers
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,

    throwOnError: true,
  });
}
