import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { Dialog } from '@/components/ui/dialog.tsx';
import type { ReactNode } from 'react';

type UseDialog<I, O> = [
  UseBoundStore<StoreApi<ResultDialogState<I, O>>>,
  {
    open: (input: I) => Promise<O | null>;
    close: () => void;
  },
];

interface ResultDialogState<I, O> {
  open: boolean;
  close: () => void;
  input: I | null;
  resolve: ((result: O | null) => void) | null;
}

export function useResultDialog<I, O>(): UseDialog<I, O> {
  const s = create<ResultDialogState<I, O>>((set) => ({
    open: false,
    close: () => {
      set({ open: false, resolve: null });
      setTimeout(() => s.setState({ input: null }), 300);
    },
    input: null,
    resolve: null,
  }));
  const imp = {
    open: (input: I) => {
      return new Promise<O | null>((resolve) => {
        s.setState({
          open: true,
          input,
          resolve,
        });
      });
    },
    close: () => s.getState().close(),
  };
  return [s, imp];
}

export function ResultDialogPortal<I, O>({
  state,
  children,
}: {
  state: ResultDialogState<I, O>;
  children: ReactNode;
}) {
  return (
    <Dialog
      open={state.open && !!state.input && !!state.resolve}
      onOpenChange={(open) => {
        if (!open) state.close();
      }}
    >
      {children}
    </Dialog>
  );
}
