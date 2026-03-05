import { create } from 'zustand';
import type { ActionId } from '@/gen/bindings.ts';
import { persist } from 'zustand/middleware';

interface RunFormValues {
  values: Record<ActionId, any>;
  form: (id: ActionId) => any | null;
  push: (id: ActionId, data: any) => void;
}

export const useRunFormValues = create<RunFormValues>()(
  persist(
    (set, get) => ({
      values: {},
      form: (id) => {
        return get().values[id] ?? null;
      },
      push: (id, data) => {
        set((s) => ({ values: { ...s.values, [id]: data } }));
      },
    }),
    {
      name: 'runFormValues',
    }
  )
);
