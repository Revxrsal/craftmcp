import type { ReactNode } from 'react';
import { cn } from '@/lib/utils.ts';
import { Switch } from '@/components/ui/switch.tsx';

interface PermissionRowProps {
  icon: ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function PermissionRow({
  icon,
  label,
  description,
  checked,
  onCheckedChange,
}: PermissionRowProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 p-3 rounded border transition-colors',
        checked
          ? 'bg-warning/5 border-warning/20'
          : 'bg-transparent border-border'
      )}
    >
      <div
        className={cn(
          'mt-0.5',
          checked ? 'text-warning' : 'text-muted-foreground'
        )}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm text-foreground">{label}</span>
          <Switch checked={checked} onCheckedChange={onCheckedChange} />
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}
