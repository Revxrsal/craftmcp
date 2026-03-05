export function EmptyMessageArea() {
  return (
    <div className="flex flex-col select-none items-center justify-center h-full text-center my-auto">
      <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center mb-4">
        <span className="text-2xl">✨</span>
      </div>
      <h3 className="text-sm font-medium text-foreground/80 mb-1">
        Generate with AI
      </h3>
      <p className="text-xs text-muted-foreground max-w-xs">
        Describe what your action should do. AI will generate the code for you
        to review.
      </p>
    </div>
  );
}
