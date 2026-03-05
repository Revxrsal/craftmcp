import { AppearanceSection } from '@/components/settings/appearance/appearance-section.tsx';
import { McpServerSection } from '@/components/settings/mcp-server/mcp-server-section.tsx';
import { KeyboardSection } from '@/components/settings/keyboard/keyboard-section.tsx';
import { SettingsTopBar } from '@/components/settings/settings-top-bar.tsx';
import { PrettierSection } from '@/components/settings/prettier/prettier-section.tsx';

export default function SettingsPage() {
  return (
    <div className="h-screen flex flex-col bg-background text-foreground">
      <SettingsTopBar />
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto py-8 px-6">
          <AppearanceSection />
          <McpServerSection />
          <KeyboardSection />
          <PrettierSection />
        </div>
      </div>
    </div>
  );
}
