import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        [
          'peer inline-flex h-[1.15rem] w-8 shrink-0 items-center rounded-full border shadow-xs transition-all outline-none',
          'focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:border-ring',
          'disabled:cursor-not-allowed disabled:opacity-50',

          // ✅ Track contrast
          'data-[state=checked]:bg-primary data-[state=checked]:border-primary/40',
          'data-[state=unchecked]:bg-muted data-[state=unchecked]:border-border',

          // ✅ Hover/active helps visibility too
          'hover:data-[state=unchecked]:bg-muted/80',
        ].join(' '),
        props.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          [
            'pointer-events-none block size-4 rounded-full transition-transform ring-0',
            'data-[state=checked]:translate-x-[calc(100%-2px)] data-[state=unchecked]:translate-x-0',

            // 🔹 Unchecked thumb (contrasty)
            'data-[state=unchecked]:bg-background dark:data-[state=unchecked]:bg-foreground',
            'data-[state=unchecked]:border data-[state=unchecked]:border-border dark:data-[state=unchecked]:border-input/50',

            // 🔹 Checked thumb = app background
            'data-[state=checked]:bg-background dark:data-[state=checked]:bg-background',
            'data-[state=checked]:border data-[state=checked]:border-border',

            'shadow-sm',
          ].join(' ')
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
