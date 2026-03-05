import { create } from 'zustand';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog.tsx';
import { useShiftState } from '@/hooks/use-shift-pressed.ts';

export interface DialogMeta {
  title?: string;
  description?: string;
  continueButtonText?: string;
  cancelButtonText?: string;
}

export interface Resolvable<T> {
  resolve: (result: T) => void;
}

type DialogWithResult<T> = DialogMeta & Resolvable<T>;

interface ConfirmationDialogProps {
  currentDialog?: DialogWithResult<boolean>;
  visible: boolean;
  closeDialog: () => void;
  displayDialog: (
    newDialog: DialogMeta,
    resolve: (result: boolean) => void
  ) => void;
}

const useDialog = create<ConfirmationDialogProps>((set) => {
  return {
    closeDialog: () => {
      set({ visible: false });
    },
    currentDialog: undefined,
    visible: false,
    displayDialog: (newDialog, resolve) => {
      if (useShiftState.getState().shiftPressed) {
        resolve(true);
        return;
      }
      set({ currentDialog: { ...newDialog, resolve }, visible: true });
    },
  };
});

export function AlertDialogPortal() {
  const dialog = useDialog((state) => state.currentDialog);
  const visible = useDialog((state) => state.visible);
  const closeDialog = useDialog((state) => state.closeDialog);
  return (
    <AlertDialog
      open={visible}
      onOpenChange={(open) => {
        if (!open) {
          closeDialog();
          dialog?.resolve(false);
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          {dialog?.title && (
            <AlertDialogTitle className={'my-0'}>
              {dialog.title}
            </AlertDialogTitle>
          )}
          {dialog?.description && (
            <AlertDialogDescription>
              {dialog.description}
            </AlertDialogDescription>
          )}

          <p className="text-xs text-muted-foreground mt-2">
            Hold <kbd className="rounded border px-1">Shift</kbd> to skip this
            confirmation next time
          </p>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={(e) => {
              e.stopPropagation();
              closeDialog();
              dialog?.resolve(false);
            }}
            className={'cursor-pointer'}
          >
            {dialog?.cancelButtonText || 'Cancel'}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.stopPropagation();
              closeDialog();
              dialog?.resolve(true);
            }}
            className={'cursor-pointer'}
          >
            {dialog?.continueButtonText || 'Continue'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export const AlertDialogs = {
  confirm: async (dialog: DialogMeta) => {
    return new Promise<boolean>((resolve) => {
      useDialog.getState().displayDialog(dialog, resolve);
    });
  },
};
