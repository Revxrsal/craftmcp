import { Button } from '@/components/ui/button.tsx';
import { ArrowLeft } from 'lucide-react';

export function SettingsTopBar() {
  return (
    <header className="h-12 bg-toolbar-bg border-b border-border flex items-center px-4">
      <a href="/">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 px-2 text-sm hover:bg-accent"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Editor
        </Button>
      </a>
      <div className="flex-1 flex items-center justify-center">
        <h1 className="text-sm font-medium text-foreground">Settings</h1>
      </div>
      <div className="w-24" />
    </header>
  );
}
