export function LoadingScreen({ label = 'Loading' }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-paper)] px-6">
      <div className="flex flex-col items-center gap-5">
        <div className="h-px w-24 overflow-hidden bg-[var(--border-hairline)]">
          <div className="h-full w-1/2 animate-[pulse_1.2s_ease-in-out_infinite] bg-[var(--accent)]" />
        </div>
        <p className="font-mono-meta text-[11px] uppercase tracking-[0.26em] text-[var(--text-muted)]">
          {label}
        </p>
      </div>
    </div>
  );
}

