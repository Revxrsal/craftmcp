import {
  type Action,
  type ActionId,
  type ActionManifest,
  commands,
} from '@/gen/bindings.ts';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { toast } from 'sonner';
import debounce from 'lodash.debounce';

export interface ActionState {
  actions: Action[];
  createAction: (name: string) => Promise<Action>;
  createActionFromPreset: (presetId: string) => Promise<Action>;
  deleteAction: (id: ActionId) => Promise<void>;
  getAction: (id: ActionId) => Action | null;
  readCode: (id: ActionId) => Promise<string>;
  writeCode: (id: ActionId, code: string) => Promise<void>;
  updateManifest: (
    id: ActionId,
    manifest:
      | ((current: ActionManifest) => Partial<ActionManifest>)
      | Partial<ActionManifest>
  ) => Promise<void>;
  loadActions: () => Promise<void>;
}

export const useActions = create<ActionState>()(
  immer((set, get) => {
    const debouncedMap = new Map<
      ActionId,
      (manifest: ActionManifest) => void
    >();

    // Returns (and creates if needed) a debounced function for a given action
    const getDebouncedUpdater = (id: ActionId) => {
      if (!debouncedMap.has(id)) {
        debouncedMap.set(
          id,
          debounce(async (manifest: ActionManifest) => {
            const idx = get().actions.findIndex((a) => a.id === id);
            if (idx === -1) return;

            const res = await commands.updateManifest(id, manifest);
            if (res.status === 'error') {
              toast.error(`Failed to update action manifest: ${res.error}`);
              return;
            }
            if (res.data) {
              set((state) => {
                state.actions[idx] = res.data;
              });
            }
          }, 500)
        );
      }
      return debouncedMap.get(id)!;
    };

    return {
      actions: [],
      createAction: async (name) => {
        const action = await commands.createAction(name);
        if (action.status === 'error') {
          toast.error(`Failed to create action: ${action.error}`);
          throw new Error(`Failed to create action: ${action.error}`);
        }
        set((state) => {
          state.actions.push(action.data);
        });
        return action.data;
      },
      getAction: (id) => {
        return get().actions.find((a) => a.id === id) ?? null;
      },
      createActionFromPreset: async (presetId) => {
        const action = await commands.createActionFromPreset(presetId);
        if (action.status === 'error') {
          toast.error(`Failed to create action from preset: ${action.error}`);
          throw new Error(
            `Failed to create action from preset: ${action.error}`
          );
        }
        set((state) => {
          state.actions.push(action.data);
        });
        return action.data;
      },
      updateManifest: async (id, update) => {
        const state = get();
        const idx = state.actions.findIndex((a) => a.id === id);
        if (idx === -1) return;

        const current = state.actions[idx];
        if (!current) return;

        const nextManifest =
          typeof update === 'function'
            ? { ...current.manifest, ...update(current.manifest) }
            : { ...current.manifest, ...update };

        // 1️⃣ Update store immediately
        set((state) => {
          state.actions[idx].manifest = nextManifest;
        });

        // Schedule debounced server write
        getDebouncedUpdater(id)(nextManifest);
      },
      deleteAction: async (id) => {
        const action = await commands.deleteAction(id);
        if (action.status === 'error') {
          toast.error(`Failed to delete action: ${action.error}`);
          return;
        }
        set((state) => {
          state.actions = state.actions.filter((a) => a.id !== id);
        });
      },
      readCode: async (id) => {
        const code = await commands.readCode(id);
        if (code.status === 'error') {
          // toast.error(`Failed to read action code: ${code.error}`);
          return `/* Failed to load: ${code.error} */`;
        }
        return code.data;
      },
      writeCode: async (id, code) => {
        const action = await commands.saveCode(id, code);
        if (action.status === 'error') {
          toast.error(`Failed to write action code: ${action.error}`);
          return;
        }
      },
      loadActions: async () => {
        const res = await commands.getActions();
        if (res.status === 'error') {
          toast.error(`Failed to load actions: ${res.error}`);
          return;
        }
        set({ actions: res.data });
      },
    };
  })
);
