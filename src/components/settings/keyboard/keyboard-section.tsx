import { ShortcutRow } from '@/components/settings/keyboard/shortcut-row.tsx';
import KeyboardShortcutRecorderPortal from '@/components/settings/keyboard/keyboard-shortcut-recorder.tsx';
import {
  KeyBindKeys,
  KeybindLabels,
} from '@/components/settings/keyboard/app-keybinds.ts';
import { KeyboardRecorder } from '@/components/settings/keyboard/keyboard-recorder-state.ts';
import { useSettings } from '@/app-state/app-settings.ts';

export function KeyboardSection() {
  const settings = useSettings();
  const onShortcutChange = async (
    key: keyof typeof KeybindLabels,
    shortcut: string
  ) => {
    const newKey = await KeyboardRecorder.edit({
      title: KeybindLabels[key as keyof typeof KeybindLabels]!,
      shortcut,
    });
    if (!newKey) {
      return;
    }
    settings.set({ [key]: newKey });
  };

  return (
    <section className="mb-10">
      <h2 className="text-lg font-semibold text-foreground mb-6">
        Keyboard Shortcuts
      </h2>
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="divide-y divide-border">
          {KeyBindKeys.map((key: keyof typeof KeybindLabels) => {
            const original = settings[key] as string;
            return (
              <ShortcutRow
                key={key}
                shortcut={original}
                label={KeybindLabels[key]!}
                onClick={() => onShortcutChange(key, original)}
              />
            );
          })}
        </div>
      </div>

      {/* Shortcut Recorder Dialog */}
      <KeyboardShortcutRecorderPortal />
    </section>
  );
}
