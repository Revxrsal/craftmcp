import { useEffect } from 'react';
import { create } from 'zustand';

export const useShiftState = create<{
  shiftPressed: boolean;
  setShiftPressed: (shiftPressed: boolean) => void;
}>((set) => ({
  shiftPressed: false,
  setShiftPressed: (shiftPressed: boolean) => set({ shiftPressed }),
}));

export function useShiftPress() {
  const setShiftPressed = useShiftState((state) => state.setShiftPressed);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftPressed(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'Shift') setShiftPressed(false);
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);

    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
}
