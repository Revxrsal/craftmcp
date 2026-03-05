import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useSettings } from '@/app-state/app-settings.ts';

export function CodeLineHeightPicker() {
  const lineHeight = useSettings((state) => state.line_height);
  const set = useSettings((state) => state.set);
  return (
    <div className="space-y-3">
      <Label htmlFor="line-height" className="text-sm text-foreground">
        Line Height
      </Label>
      <Select
        value={lineHeight.toString()}
        onValueChange={(v) => set({ line_height: Number(v) })}
      >
        <SelectTrigger
          id="line-height"
          className="w-full bg-input border-border"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="1.4">1.4</SelectItem>
          <SelectItem value="1.5">1.5</SelectItem>
          <SelectItem value="1.6">1.6 (Default)</SelectItem>
          <SelectItem value="1.7">1.7</SelectItem>
          <SelectItem value="1.8">1.8</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
