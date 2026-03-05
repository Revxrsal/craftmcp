import { useSettings } from '@/app-state/app-settings.ts';

export interface ShortcutRowProps {
  label: string;
  shortcut: string;
  onClick: () => void;
}

export function ShortcutRow({ label, shortcut, onClick }: ShortcutRowProps) {
  const codeFont = useSettings((state) => state.code_font);
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-between px-6 py-4 hover:bg-accent/20 transition-colors cursor-pointer"
    >
      <span className="text-sm text-foreground">{label}</span>
      <code
        className="text-xs bg-muted px-3 py-1.5 rounded border border-border font-mono"
        style={{
          fontFamily: codeFont,
          fontSize: '13px',
        }}
      >
        {shortcut}
      </code>
    </button>
  );
}
