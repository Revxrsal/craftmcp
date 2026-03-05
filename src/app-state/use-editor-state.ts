import type { ActionId } from '@/gen/bindings.ts';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { chatActor } from '@/app-state/chat/chat-provider.tsx';

export type EditorMode = 'EDIT' | 'AI';

export interface EditorState {
  mode: EditorMode;
  selectedAction: ActionId | null;
  renamingAction: ActionId | null;
  selectedAiModel: string | null;
  outputPanelExpanded: boolean;
  outputPanelHeight: number;
}

export interface EditorActions {
  set: (
    state: Partial<EditorState> | ((state: EditorState) => Partial<EditorState>)
  ) => void;
}

export const useEditorState = create<EditorState & EditorActions>()(
  persist(
    (set) => ({
      mode: 'EDIT',
      selectedAction: null,
      renamingAction: null,
      selectedAiModel: null,
      outputPanelExpanded: true,
      outputPanelHeight: 100,
      set,
    }),
    {
      name: 'editorState',
      onRehydrateStorage: (state) => {
        if (state.selectedAction) {
          chatActor.send({
            type: 'LOAD_MESSAGES',
            actionId: state.selectedAction,
          });
        }
      },
    }
  )
);
