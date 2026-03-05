import { useEffect, useRef, useState } from 'react';

export function useRecordingState({
  enabled = true,
  onSave,
  onCancel,
}: {
  enabled?: boolean;
  onSave: (shortcut: string) => void;
  onCancel?: () => void;
}) {
  const [shortcut, setShortcut] = useState<string>('');
  const [isRecording, setIsRecording] = useState(false);

  const shortcutRef = useRef(shortcut);
  useEffect(() => {
    shortcutRef.current = shortcut;
  }, [shortcut]);

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const key = keyFromCode(e);
      // Escape cancels
      if (key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel?.();
        return;
      }

      // ignore pure modifiers
      if (['Meta', 'Control', 'Alt', 'Shift'].includes(key)) {
        // optional: show "Recording..." when they touch a modifier
        setIsRecording(true);
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // capture a real shortcut
      const formatted = formatKey(e);
      if (!formatted) return;

      e.preventDefault();
      e.stopPropagation();

      setIsRecording(true);
      setShortcut(formatted);
    };

    const onKeyUp = () => {
      // if we have a shortcut, stop "Recording..." shortly after release
      setTimeout(() => {
        if (shortcutRef.current) setIsRecording(false);
      }, 80);
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('keyup', onKeyUp, { capture: true });

    return () => {
      window.removeEventListener('keydown', onKeyDown, {
        capture: true,
      } as any);
      window.removeEventListener('keyup', onKeyUp, { capture: true } as any);
    };
  }, [enabled, onCancel]);

  const handleSave = () => {
    if (shortcut) onSave(shortcut);
  };

  const handleClear = () => {
    setShortcut('');
    setIsRecording(false);
  };

  return {
    keys: shortcut ? [shortcut] : [],
    isRecording,
    onSave: handleSave,
    onClear: handleClear,
  };
}

const formatKey = (e: KeyboardEvent): string | null => {
  const eKey = keyFromCode(e);
  const modifiers: string[] = [];

  if (e.metaKey) modifiers.push('⌘');
  else if (e.ctrlKey) modifiers.push('Ctrl');

  if (e.altKey) modifiers.push('Alt');
  if (e.shiftKey) modifiers.push('Shift');

  // non-modifier
  const key = eKey.length === 1 ? eKey.toUpperCase() : eKey;
  return [...modifiers, key.replace(/[^\x00-\x7F]/g, '')].join(' + ');
};

const keyFromCode = (e: KeyboardEvent) => {
  // e.g. "KeyL" → "L"
  if (e.code.startsWith('Key')) {
    return e.code.slice(3);
  }

  // Digits: "Digit1" → "1"
  if (e.code.startsWith('Digit')) {
    return e.code.slice(5);
  }

  // Numpad, arrows, etc
  return e.code;
};
