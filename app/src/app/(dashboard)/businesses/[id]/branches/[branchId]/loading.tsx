export default function BranchDetailLoading() {
  return (
    <div className="mx-auto flex h-[calc(100vh-6.5rem)] max-w-7xl flex-col gap-3 overflow-hidden lg:h-[calc(100vh-5rem)]">
      <div className="surface-1 h-24 animate-pulse border border-[var(--border)]" />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="surface-1 h-20 animate-pulse border border-[var(--border)]" />
        ))}
      </div>
      <div className="surface-1 flex-1 animate-pulse border border-[var(--border)]" />
    </div>
  );
}

