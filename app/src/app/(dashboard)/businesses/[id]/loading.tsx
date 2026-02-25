export default function BusinessDetailLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="h-5 w-44 animate-pulse rounded bg-[var(--bg-elev-2)]" />
      <div className="surface-1 h-20 animate-pulse border border-[var(--border)]" />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="surface-1 h-28 animate-pulse border border-[var(--border)]" />
        ))}
      </div>
      <div className="surface-1 h-[420px] animate-pulse border border-[var(--border)]" />
    </div>
  );
}

