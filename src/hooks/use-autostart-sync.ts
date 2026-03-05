import { useSettings } from '@/app-state/app-settings.ts';
import { useEffect } from 'react';
import {
  disable as disableAutoStart,
  enable as enableAutoStart,
} from '@tauri-apps/plugin-autostart';

export function useAutoStartSync() {
  const runOnStartup = useSettings((state) => state.run_on_startup);
  useEffect(() => {
    if (runOnStartup) {
      void enableAutoStart();
    } else {
      void disableAutoStart();
    }
  }, [runOnStartup]);
}
