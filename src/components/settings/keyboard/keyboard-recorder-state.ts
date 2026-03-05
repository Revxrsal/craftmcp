import { create } from 'zustand';

interface KeyboardRecorderState {
  isOpen: boolean;
  title: string | null;
  shortcut: string | null;
  resolve: ((result: string | null) => void) | null;
  close: (reset?: boolean) => void;
}

export const useKeyboardRecorderState = create<KeyboardRecorderState>(
  (set) => ({
    isOpen: false,
    title: null,
    shortcut: null,
    resolve: null,
    close: (reset = true) => {
      if (reset) {
        set({ isOpen: false, title: null, shortcut: null, resolve: null });
      } else {
        set({ isOpen: false });
      }
    },
  })
);

export const KeyboardRecorder = {
  edit: ({ shortcut, title }: { shortcut: string | null; title: string }) => {
    return new Promise<string | null>((resolve) => {
      useKeyboardRecorderState.setState({
        isOpen: true,
        title,
        shortcut,
        resolve,
      });
    });
  },
  close: () => useKeyboardRecorderState.getState().close(),
  clear: () =>
    useKeyboardRecorderState.setState({ title: null, shortcut: null }),
};
