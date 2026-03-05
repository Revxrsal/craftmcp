import { Label } from '@/components/ui/label.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select.tsx';
import { type Theme, usePreferences } from '@/app-state/preferences-state.ts';

export function ThemeSwitch() {
  const theme = usePreferences((state) => state.theme);
  const setTheme = usePreferences((state) => state.setTheme);
  return (
    <div className="space-y-3">
      <Label htmlFor="theme" className="text-sm text-foreground">
        Theme
      </Label>
      <Select value={theme} onValueChange={(v) => setTheme(v as Theme)}>
        <SelectTrigger id="theme" className="w-full bg-input border-border">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="dark">Dark</SelectItem>
          <SelectItem value="light">Light</SelectItem>
          <SelectItem value="system">System</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
