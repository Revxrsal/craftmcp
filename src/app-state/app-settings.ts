import {
  type AppSettings,
  type ChatModel,
  commands,
  events,
} from '@/gen/bindings.ts';
import { create } from 'zustand/react';

export type UpdaterFn<T> = (item: T) => Partial<T>;

interface AppSettingsActions {
  loaded: boolean;
  createChatModel: (model: ChatModel) => void;
  deleteChatModel: (id: string) => ChatModel | null;
  updateChatModel: (
    id: string,
    update: Partial<ChatModel> | UpdaterFn<ChatModel>
  ) => void;
  set: (partial: Partial<AppSettings> | UpdaterFn<AppSettings>) => void;
}

export const useSettings = create<AppSettings & AppSettingsActions>(
  (set, get) => {
    commands.getSettings().then((res) => {
      if (res.status === 'error') {
        console.log(
          'Failed to load settings:',
          res.error,
          'Trying to fallback to defaults...'
        );
        return;
      }
      useSettings.setState({ ...res.data, loaded: true });
    });
    return {
      version: 'V1',
      loaded: false,
      code_font_size: 13,
      code_font: 'JetBrains Mono',
      line_height: 1.6,
      auto_save: true,
      run_on_startup: true,
      run_mcp_server_on_startup: true,
      kb_new_action: 'Ctrl+N',
      kb_run_action: 'Ctrl+R',
      kb_format_code: 'Ctrl+Alt+L',
      kb_expand_selection: 'Ctrl+W',
      kb_shrink_selection: 'Ctrl+Shift+W',
      kb_delete_line: 'Ctrl+Y',
      prettier_enabled: true,
      prettier_config: {
        semi: true,
        singleQuote: true,
        tabWidth: 2,
        trailingComma: 'es5',
      },
      chat_models: [],
      createChatModel: (model) => {
        set((state) => ({ chat_models: [...state.chat_models, model] }));
      },
      deleteChatModel: (id) => {
        const model = get().chat_models.find((m) => m.id === id);
        if (!model) {
          return null;
        }
        set((state) => {
          return { chat_models: state.chat_models.filter((m) => m.id !== id) };
        });
        return model;
      },
      updateChatModel: (id, update) => {
        set((s) => ({
          chat_models: s.chat_models.map((v) => {
            if (v.id !== id) {
              return v;
            }
            let newState: ChatModel;
            if (typeof update === 'function') {
              newState = { ...v, ...update(v) };
            } else {
              newState = { ...v, ...update };
            }
            return newState;
          }),
        }));
      },
      set,
    };
  }
);

export async function syncSettings() {
  let skipBackendUpdate = false;

  // Backend → Zustand
  const unlistenBackend = events.settingsUpdatedFromBackendEvent.listen(
    ({ payload }) => {
      skipBackendUpdate = true;
      useSettings.setState(payload.settings);
    }
  );

  // Zustand → Backend
  const unlistenFrontend = useSettings.subscribe((state) => {
    if (skipBackendUpdate) {
      skipBackendUpdate = false;
      return;
    }
    commands
      .setSettings(state)
      .catch((err) => console.error('Failed to save settings:', err));
  });

  return async () => {
    (await unlistenBackend)();
    unlistenFrontend();
  };
}
