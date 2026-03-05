import { type ReactNode, Suspense, useEffect } from 'react';
import { useRoutes } from 'react-router-dom';
import routes from '~react-pages';
import { syncSettings, useSettings } from '@/app-state/app-settings.ts';
import { SplashScreen } from '@/components/splash/splash-screen.tsx';
import { Toaster } from '@/components/ui/sonner.tsx';
import { AlertDialogPortal } from '@/dialogs/dialog.tsx';
import { useF11Listener } from '@/hooks/use-f11-listener.ts';
import { useThemeEffects } from '@/app-state/preferences-state.ts';

import './console-preload';
import { useMonospacedFonts } from '@/hooks/use-monospaced-fonts.ts';
import { useActions } from '@/hooks/use-action-state.ts';
import { ExportDialogPortal } from '@/components/tool-builder/export-dialog-portal.tsx';
import { PresetsDialogPortal } from '@/components/tool-builder/preset-dialog.tsx';
import { useShiftPress } from '@/hooks/use-shift-pressed.ts';
import { useAutoStartSync } from '@/hooks/use-autostart-sync.ts';

function LoadGuard({ children }: { children: ReactNode }) {
  const loadedSettings = useSettings((state) => state.loaded);
  const loadActions = useActions((state) => state.loadActions);
  useEffect(() => {
    void loadActions();
  }, []);
  useEffect(() => {
    const cleanupPromise = syncSettings();
    return () => {
      cleanupPromise.then((cleanup) => cleanup());
    };
  }, []);

  if (!loadedSettings) {
    return <SplashScreen />;
  }

  return children;
}

function AppScreen() {
  return (
    <>
      {useRoutes(routes)}
      <Toaster />
      <AlertDialogPortal />
      <ExportDialogPortal />
      <PresetsDialogPortal />
    </>
  );
}

export default function AppRoute() {
  useF11Listener();
  useThemeEffects();
  useMonospacedFonts();
  useShiftPress();
  useAutoStartSync();
  return (
    <LoadGuard>
      <Suspense>
        <AppScreen />
      </Suspense>
    </LoadGuard>
  );
}
