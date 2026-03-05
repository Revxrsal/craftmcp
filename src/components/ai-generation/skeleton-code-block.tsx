import { Skeleton } from '@/components/ui/skeleton';

export function SkeletonCodeBlock() {
  return (
    <div className="rounded-lg border border-border overflow-hidden my-2 text-xs">
      {/* header bar — mimics a code block language tab */}
      <div className="flex items-center justify-between px-4 py-2 bg-muted/50 border-b border-border">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-8" />
      </div>

      {/* code lines */}
      <div className="flex flex-col gap-2 p-4 bg-muted/20">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-8 shrink-0 opacity-40" />{' '}
          {/* line number */}
          <Skeleton className="h-3 w-[55%]" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-8 shrink-0 opacity-40" />
          <Skeleton className="h-3 w-[80%]" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-8 shrink-0 opacity-40" />
          <Skeleton className="h-3 w-[40%]" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-8 shrink-0 opacity-40" />
          <Skeleton className="h-3 w-[65%]" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-8 shrink-0 opacity-40" />
          <Skeleton className="h-3 w-[30%]" />
        </div>
      </div>
    </div>
  );
}
