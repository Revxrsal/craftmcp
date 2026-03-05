export function BotAvatar() {
  return (
    <div className="flex-shrink-0 w-8 h-8 rounded-md bg-accent border border-border flex items-center justify-center mt-0.5">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-muted-foreground"
      >
        <rect x="3" y="11" width="18" height="10" rx="2" />
        <path d="M12 11V7" />
        <circle cx="12" cy="5" r="2" />
        <path d="M8 15h.01M12 15h.01M16 15h.01" />
      </svg>
    </div>
  );
}
