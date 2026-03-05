import { Label } from '@/components/ui/label.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select.tsx';
import { useMonospacedFonts } from '@/hooks/use-monospaced-fonts.ts';
import { useSettings } from '@/app-state/app-settings.ts';

export function CodeFontPicker() {
  const { data: monoFonts } = useMonospacedFonts();
  const codeFont = useSettings((state) => state.code_font);
  const set = useSettings((state) => state.set);
  return (
    <div className="space-y-3">
      <Label htmlFor="code-font" className="text-sm text-foreground">
        Code Font
      </Label>
      <Select
        value={codeFont}
        onValueChange={(value) => set({ code_font: value })}
      >
        <SelectTrigger
          id="code-font"
          className="w-full bg-input border-border"
          style={{ fontFamily: codeFont }}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {monoFonts?.map((font) => (
            <SelectItem key={font} value={font} style={{ fontFamily: font }}>
              {font}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
