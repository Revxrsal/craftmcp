// Create a new store or load the existing one,
// note that the options will be ignored if a `Store` with that path has already been created
import { load } from '@tauri-apps/plugin-store';
import {
  type PersistedClient,
  type Persister,
  PersistQueryClientProvider,
} from '@tanstack/react-query-persist-client';
import { QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const KEY = 'queryClient';

const store = await load('query-cache.json', {
  autoSave: false,
  defaults: {},
});

const tauriPersister: Persister = {
  persistClient: async (client: PersistedClient) => {
    await store.set(KEY, client);
    await store.save();
  },
  restoreClient: async (): Promise<PersistedClient | undefined> => {
    return (await store.get(KEY)) as PersistedClient | undefined;
  },
  removeClient: async () => {
    await store.delete(KEY);
    await store.save();
  },
};

const client = new QueryClient();

export function TauriQueryClient({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{
        persister: tauriPersister,
        maxAge: 1000 * 60 * 5, // 5 minutes
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}

export function getQueryClient() {
  return client;
}
