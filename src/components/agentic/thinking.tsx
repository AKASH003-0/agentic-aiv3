export function Thinking() {
  return (
    <div className="enter-up flex items-center gap-2">
      <span className="flex items-center gap-1">
        {[0, 1, 2].map((d) => (
          <span
            key={d}
            className="dot-breathe size-1.5 rounded-full bg-foreground/60"
            style={{ animationDelay: `${d * 180}ms` }}
          />
        ))}
      </span>
      <span className="text-xs text-muted-foreground">Thinking</span>
    </div>
  );
}
