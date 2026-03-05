import { Monitor } from 'lucide-react';
import { ThemeSwitch } from '@/components/settings/appearance/theme-switch.tsx';
import { CodeFontPicker } from '@/components/settings/appearance/code-font-picker.tsx';
import { CodeFontSizePicker } from '@/components/settings/appearance/code-font-size-picker.tsx';
import { CodeLineHeightPicker } from '@/components/settings/appearance/code-line-height-picker.tsx';

export function AppearanceSection() {
  return (
    <section className="mb-10">
      <div className="flex items-center gap-3 mb-6">
        <Monitor className="w-5 h-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold text-foreground">Appearance</h2>
      </div>

      <div className="space-y-6 bg-card border border-border rounded-lg p-6">
        <ThemeSwitch />
        <div className="h-px bg-border" />
        <CodeFontPicker />
        <CodeFontSizePicker />
        <CodeLineHeightPicker />
      </div>
    </section>
  );
}
