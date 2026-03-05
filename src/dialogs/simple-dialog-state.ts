import { create, type StoreApi, type UseBoundStore } from 'zustand';

type UseSimpleDialog = [
  UseBoundStore<StoreApi<SimpleDialogState>>,
  {
    open: () => void;
    close: () => void;
  },
];

interface SimpleDialogState {
  open: boolean;
  close: () => void;
}

export function useSimpleDialog(): UseSimpleDialog {
  const s = create<SimpleDialogState>((set) => ({
    open: false,
    close: () => {
      set({ open: false });
    },
  }));
  const imp = {
    open: () => s.setState({ open: true }),
    close: () => s.getState().close(),
  };

  return [s, imp];
}
