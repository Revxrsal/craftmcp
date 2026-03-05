import type { AppSettings } from '@/gen/bindings.ts';
import { KeyCode, KeyMod } from 'monaco-editor';

export const KeybindLabels: Partial<{ [key in keyof AppSettings]: string }> = {
  kb_new_action: 'New Action',
  kb_run_action: 'Run Action',
  kb_format_code: 'Format Code',
  kb_expand_selection: 'Expand Selection',
  kb_shrink_selection: 'Shrink Selection',
  kb_delete_line: 'Delete Line',
};

export const KeyBindKeys = Object.keys(KeybindLabels) as Array<
  keyof AppSettings
>;

export function toMonacoKeyMods(shortcut: string): number {
  const parts = shortcut.replaceAll(/\s/g, '').split('+');

  let keybinding = 0;

  for (const part of parts) {
    switch (part.toLowerCase()) {
      case 'shift':
        keybinding |= KeyMod.Shift;
        break;
      case 'cmd':
      case 'meta':
      case 'ctrl':
      case 'control':
        keybinding |= KeyMod.CtrlCmd;
        break;
      case 'alt':
      case 'option':
        keybinding |= KeyMod.Alt;
        break;
      default:
        // assume it's the main key
        const keyCode =
          KeyCode[`Key${part.toUpperCase()}` as keyof typeof KeyCode] ??
          KeyCode[part as keyof typeof KeyCode];

        if (keyCode) {
          keybinding |= keyCode;
        }
        break;
    }
  }

  return keybinding;
}
