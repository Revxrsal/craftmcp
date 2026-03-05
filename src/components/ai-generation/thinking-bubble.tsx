export function ThinkingBubble() {
  return (
    <div className="bg-muted rounded-lg px-3.5 py-3 flex items-center gap-1.5">
      <span
        className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce"
        style={{ animationDelay: '0ms', animationDuration: '1s' }}
      />
      <span
        className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce"
        style={{ animationDelay: '160ms', animationDuration: '1s' }}
      />
      <span
        className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce"
        style={{ animationDelay: '320ms', animationDuration: '1s' }}
      />
    </div>
  );
}
