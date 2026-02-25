export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="surface-1 h-20 animate-pulse border border-[var(--border)]" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="surface-1 h-28 animate-pulse border border-[var(--border)]" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="surface-1 h-72 animate-pulse border border-[var(--border)] lg:col-span-3" />
        <div className="surface-1 h-72 animate-pulse border border-[var(--border)] lg:col-span-2" />
      </div>
      <div className="surface-1 h-72 animate-pulse border border-[var(--border)]" />
    </div>
  );
}

