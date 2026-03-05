import '@/util/monaco-setup.ts';
import './index.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import AppRoute from './app-route.tsx';
import { TauriQueryClient } from '@/query/tauri-query-client.tsx';

const app = createRoot(document.getElementById('root')!);

app.render(
  <BrowserRouter>
    <TauriQueryClient>
      <AppRoute />
    </TauriQueryClient>
  </BrowserRouter>
);
