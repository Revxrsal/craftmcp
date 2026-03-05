import { Label } from '@/components/ui/label.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select.tsx';
import { useSettings } from '@/app-state/app-settings.ts';

export function CodeFontSizePicker() {
  const codeFontSize = useSettings((state) => state.code_font_size);
  const set = useSettings((state) => state.set);
  return (
    <div className="space-y-3">
      <Label htmlFor="font-size" className="text-sm text-foreground">
        Font Size
      </Label>
      <Select
        value={codeFontSize.toString()}
        onValueChange={(v) => set({ code_font_size: Number(v) })}
      >
        <SelectTrigger id="font-size" className="w-full bg-input border-border">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="9">9px</SelectItem>
          <SelectItem value="10">10px</SelectItem>
          <SelectItem value="11">11px</SelectItem>
          <SelectItem value="12">12px</SelectItem>
          <SelectItem value="13">13px (Default)</SelectItem>
          <SelectItem value="14">14px</SelectItem>
          <SelectItem value="15">15px</SelectItem>
          <SelectItem value="16">16px</SelectItem>
          <SelectItem value="17">17px</SelectItem>
          <SelectItem value="18">18px</SelectItem>
          <SelectItem value="19">19px</SelectItem>
          <SelectItem value="20">20px</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
