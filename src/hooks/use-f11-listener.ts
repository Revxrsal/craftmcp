import { commands } from '@/gen/bindings.ts';
import { useEffect } from 'react';

export function useF11Listener() {
  useEffect(() => {
    const event = async (event: KeyboardEvent) => {
      if ((event.key === 'F11' || event.keyCode === 122) && !event.repeat) {
        event.preventDefault();
        await commands.toggleFullscreen();
      }
    };
    document.addEventListener('keydown', event);
    return () => document.removeEventListener('keydown', event);
  }, []);
}
