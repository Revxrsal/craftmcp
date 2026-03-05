import { create } from 'zustand/react';
import { persist } from 'zustand/middleware';
import { UserOS } from '@/util/os.ts';
import { useEffect } from 'react';
import { commands } from '@/gen/bindings.ts';
import { getCurrentWindow } from '@tauri-apps/api/window';

export type Theme = 'dark' | 'light' | 'system';
export type SidebarVariant = 'floating' | 'attached';

export interface PreferencesState {
  theme: Theme;
  sidebarVariant: SidebarVariant;
  setTheme: (theme: Theme) => void;
  setSidebarVariant: (variant: SidebarVariant) => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      sidebarVariant: UserOS === 'Windows' ? 'attached' : 'floating',
      setSidebarVariant: (variant) => set({ sidebarVariant: variant }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'preferences',
    }
  )
);

export function resolveSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function useResolvedTheme() {
  const theme = usePreferences((s) => s.theme);
  if (theme === 'system') {
    return resolveSystemTheme();
  }
  return theme;
}

export function useIsDark() {
  const resolved = useResolvedTheme();
  return resolved === 'dark';
}

export function useThemeEffects() {
  useHTMLTheme();
  useWindowThemeEffect();
  useTauriWindowThemeEffect();
}

function useHTMLTheme() {
  const resolved = useResolvedTheme();
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(resolved);
  }, [resolved]);
}

function useWindowThemeEffect() {
  const isDark = useIsDark();
  useEffect(() => {
    if (UserOS !== 'MacOS') {
      return;
    }
    const color = isDark
      ? { r: 6, g: 6, b: 6, a: 1 }
      : { r: 238, g: 238, b: 238, a: 1 };
    commands
      .setWindowColorMac(color)
      .then(() => console.log("Successfully updated macOS's window theme"))
      .catch((err) =>
        console.error("Failed to update macOS's window theme:", err)
      );
  }, [isDark]);
}

function useTauriWindowThemeEffect() {
  const isDark = useIsDark();
  useEffect(() => {
    if (UserOS !== 'Windows') {
      return;
    }
    const window = getCurrentWindow();
    window
      .setTheme(isDark ? 'dark' : 'light')
      .then(() => console.log("Successfully updated Tauri's window theme"))
      .catch((err) =>
        console.error("Failed to update Tauri's window theme:", err)
      );
  }, [isDark]);
}
