export default function BranchDetailLoading() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-3">
      <div className="surface-1 h-24 animate-pulse border border-[var(--border)]" />
      <div className="surface-1 h-12 animate-pulse border border-[var(--border)]" />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="surface-1 h-20 animate-pulse border border-[var(--border)]" />
        ))}
      </div>
      <div className="surface-1 h-72 animate-pulse border border-[var(--border)]" />
    </div>
  );
}
